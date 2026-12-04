import base64
from collections.abc import Iterator

import boto3
import pytest
from botocore.stub import Stubber
from conftest import make_settings
from pydantic import SecretStr

from jalada.builders import build_evidence_store, build_key_source
from jalada.core.settings import Settings
from jalada.modules.evidence.adapters.key_sources import (
    ENCRYPTION_CONTEXT,
    EvidenceKeyError,
    KeysAsGiven,
    KmsWrappedKeys,
    kms_region,
)

KEY_ARN = "arn:aws:kms:af-south-1:111122223333:key/0b1c2d3e-0000-4000-8000-000000000000"
PLAIN_KEY = b"k" * 32
WRAPPED_KEY = b"wrapped by kms"


@pytest.fixture
def kms() -> Iterator[tuple[KmsWrappedKeys, Stubber]]:
    client = boto3.client(
        "kms", region_name="af-south-1", aws_access_key_id="a", aws_secret_access_key="b"
    )
    with Stubber(client) as stubber:
        yield KmsWrappedKeys(client, KEY_ARN), stubber


def test_kms_unwraps_with_the_pinned_key_and_the_evidence_context(
    kms: tuple[KmsWrappedKeys, Stubber],
) -> None:
    keys, stubber = kms
    stubber.add_response(
        "decrypt",
        {"Plaintext": PLAIN_KEY, "KeyId": KEY_ARN},
        {
            "CiphertextBlob": WRAPPED_KEY,
            "KeyId": KEY_ARN,
            "EncryptionContext": ENCRYPTION_CONTEXT,
            "EncryptionAlgorithm": "SYMMETRIC_DEFAULT",
        },
    )

    assert keys.unwrap(WRAPPED_KEY) == PLAIN_KEY
    stubber.assert_no_pending_responses()


def test_a_refused_unwrap_stops_start_up_without_the_key_in_the_message(
    kms: tuple[KmsWrappedKeys, Stubber],
) -> None:
    keys, stubber = kms
    stubber.add_client_error("decrypt", "AccessDeniedException", "not allowed")

    with pytest.raises(EvidenceKeyError, match="AccessDeniedException") as error:
        keys.unwrap(WRAPPED_KEY)

    assert "wrapped" not in str(error.value)


def test_keys_as_given_are_used_as_they_are() -> None:
    assert KeysAsGiven().unwrap(PLAIN_KEY) == PLAIN_KEY


@pytest.mark.parametrize(
    ("arn", "region"),
    [
        (KEY_ARN, "af-south-1"),
        ("arn:aws:kms:eu-west-1:111122223333:alias/jalada-evidence", "eu-west-1"),
    ],
)
def test_the_region_comes_from_the_arn(arn: str, region: str) -> None:
    assert kms_region(arn) == region


def test_anything_but_an_arn_is_refused() -> None:
    with pytest.raises(EvidenceKeyError):
        kms_region("alias/jalada-evidence")


def test_kms_needs_a_key_arn() -> None:
    fields = make_settings().model_dump()

    with pytest.raises(ValueError, match="JALADA_EVIDENCE_KMS_KEY"):
        Settings(**{**fields, "evidence_key_source": "aws-kms"})


def test_the_source_follows_the_settings() -> None:
    settings = make_settings()
    kms_settings = settings.model_copy(
        update={"evidence_key_source": "aws-kms", "evidence_kms_key": KEY_ARN}
    )

    assert isinstance(build_key_source(settings), KeysAsGiven)
    assert isinstance(build_key_source(kms_settings), KmsWrappedKeys)


def test_an_entry_that_is_not_base64_stops_start_up() -> None:
    settings = make_settings()
    broken = settings.model_copy(update={"evidence_keys": SecretStr("not base64!")})

    with pytest.raises(EvidenceKeyError, match="not base64"):
        build_evidence_store(broken)


def test_plain_keys_still_build_the_store() -> None:
    settings = make_settings()
    key = base64.b64encode(PLAIN_KEY).decode()
    store = build_evidence_store(settings.model_copy(update={"evidence_keys": SecretStr(key)}))

    assert store is not None
