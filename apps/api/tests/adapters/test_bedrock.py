from collections.abc import Iterator
from decimal import Decimal
from typing import Any

import boto3
import pytest
from botocore.stub import ANY, Stubber

from jalada.core.resilience.failures import FailureKind, ProviderFailure
from jalada.modules.pipeline.adapters.models.bedrock import BedrockModel, bedrock
from jalada.modules.pipeline.adapters.models.pricing import Pricing
from jalada.modules.pipeline.adapters.models.profiles import ModelProfile, ProviderAccount
from jalada.modules.pipeline.adapters.models.registry import ModelSetupError
from jalada.modules.pipeline.domain.model import ImageInput

SCHEMA = {"type": "object", "properties": {"amount_ksh": {"type": "string"}}}
MODEL_ID = "vendor.some-model-v1:0"


@pytest.fixture
def stubbed() -> Iterator[tuple[BedrockModel, Stubber]]:
    client = boto3.client(
        "bedrock-runtime",
        region_name="eu-west-1",
        aws_access_key_id="a",
        aws_secret_access_key="b",
    )
    pricing = Pricing(Decimal("1.00"), Decimal("2.00"))
    with Stubber(client) as stubber:
        yield BedrockModel(f"bedrock/{MODEL_ID}", MODEL_ID, pricing, client), stubber


def answer(data: Any, stop: str = "tool_use") -> dict[str, Any]:
    return {
        "output": {
            "message": {
                "role": "assistant",
                "content": [{"toolUse": {"toolUseId": "t1", "name": "answer", "input": data}}],
            }
        },
        "stopReason": stop,
        "usage": {"inputTokens": 1000, "outputTokens": 100, "totalTokens": 1100},
        "metrics": {"latencyMs": 10},
    }


def test_the_answer_is_forced_through_a_tool_with_the_schema_and_the_photo(
    stubbed: tuple[BedrockModel, Stubber],
) -> None:
    model, stubber = stubbed
    stubber.add_response(
        "converse",
        answer({"amount_ksh": "1.00"}),
        {
            "modelId": MODEL_ID,
            "system": [{"text": "rules"}],
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"text": "text"},
                        {"image": {"format": "jpeg", "source": {"bytes": b"\xff\xd8"}}},
                    ],
                }
            ],
            "inferenceConfig": {"temperature": 0},
            "toolConfig": {
                "tools": [
                    {
                        "toolSpec": {
                            "name": "answer",
                            "description": ANY,
                            "inputSchema": {"json": SCHEMA},
                        }
                    }
                ],
                "toolChoice": {"tool": {"name": "answer"}},
            },
        },
    )

    reply = model.complete("rules", "text", SCHEMA, ImageInput(b"\xff\xd8", "image/jpeg"))

    assert reply.data == {"amount_ksh": "1.00"}
    # 1000 x 1.00 + 100 x 2.00, per million tokens
    assert reply.usage.cost_usd == Decimal("0.0012")


@pytest.mark.parametrize(
    ("code", "message", "kind"),
    [
        ("ThrottlingException", "slow down", FailureKind.RATE_LIMITED),
        ("ServiceUnavailableException", "busy", FailureKind.UNAVAILABLE),
        ("ModelTimeoutException", "took too long", FailureKind.TIMEOUT),
        ("AccessDeniedException", "no access to this model", FailureKind.MISCONFIGURED),
        ("ValidationException", "Input is too long for requested model.", FailureKind.TOO_LARGE),
        ("ValidationException", "unknown field", FailureKind.MISCONFIGURED),
    ],
)
def test_each_error_has_a_kind(
    stubbed: tuple[BedrockModel, Stubber], code: str, message: str, kind: FailureKind
) -> None:
    model, stubber = stubbed
    stubber.add_client_error("converse", code, message)

    with pytest.raises(ProviderFailure) as failure:
        model.complete("i", "c", SCHEMA)

    assert failure.value.kind == kind


@pytest.mark.parametrize(
    ("response", "kind"),
    [
        (answer({}, "content_filtered"), FailureKind.REFUSED),
        (answer({}, "guardrail_intervened"), FailureKind.REFUSED),
        (answer({"amount_ksh": "1"}, "max_tokens"), FailureKind.BAD_OUTPUT),
        (
            {
                **answer({}),
                "output": {"message": {"role": "assistant", "content": [{"text": "hi"}]}},
            },
            FailureKind.BAD_OUTPUT,
        ),
    ],
)
def test_unusable_answers_have_a_kind(
    stubbed: tuple[BedrockModel, Stubber], response: dict[str, Any], kind: FailureKind
) -> None:
    model, stubber = stubbed
    stubber.add_response("converse", response)

    with pytest.raises(ProviderFailure) as failure:
        model.complete("i", "c", SCHEMA)

    assert failure.value.kind == kind


def test_an_image_bedrock_cannot_take_is_left_to_the_next_model(
    stubbed: tuple[BedrockModel, Stubber],
) -> None:
    model, _ = stubbed

    with pytest.raises(ProviderFailure) as failure:
        model.complete("i", "c", SCHEMA, ImageInput(b"....", "image/heic"))

    assert failure.value.kind == FailureKind.REFUSED


def test_the_account_needs_a_region() -> None:
    profile = ModelProfile(name="bedrock-m", provider="bedrock", model=MODEL_ID)

    with pytest.raises(ModelSetupError, match="region"):
        bedrock(profile, ProviderAccount())


def test_the_model_is_built_from_the_catalogue_entry() -> None:
    profile = ModelProfile(name="bedrock-m", provider="bedrock", model=MODEL_ID)

    model = bedrock(profile, ProviderAccount(extra={"region": "eu-west-1"}))

    assert model.name == f"bedrock/{MODEL_ID}"
