"""Where the keys that encrypt evidence come from (decision 0033).

JALADA_EVIDENCE_KEYS holds one entry per key, newest first. What an entry is depends on
JALADA_EVIDENCE_KEY_SOURCE:

settings  the key itself, base64 encoded. For local work and small hosts.
aws-kms   the key wrapped by an AWS KMS key, as `aws kms generate-data-key` returns it.
          The wrapping key never leaves KMS. The app asks KMS to unwrap each entry once,
          at start-up, and holds the plain keys in memory only. Every unwrap is checked
          against IAM and recorded in CloudTrail.
"""

import re
from typing import TYPE_CHECKING, Protocol

from botocore.exceptions import BotoCoreError, ClientError

if TYPE_CHECKING:
    from mypy_boto3_kms import KMSClient

# Bound to every wrapped key. KMS refuses to unwrap a key made for anything else.
ENCRYPTION_CONTEXT = {"purpose": "jalada-evidence"}
KMS_KEY_ARN = re.compile(r"^arn:aws[a-z-]*:kms:(?P<region>[a-z0-9-]+):\d{12}:(key|alias)/.+$")


class EvidenceKeyError(RuntimeError):
    """The evidence keys cannot be loaded. Raised at start-up, so a bad deploy fails fast."""


class KeySource(Protocol):
    def unwrap(self, stored: bytes) -> bytes:
        """The plain key for one entry of JALADA_EVIDENCE_KEYS."""
        ...


class KeysAsGiven:
    """Each entry is the key itself."""

    def unwrap(self, stored: bytes) -> bytes:
        return stored


class KmsWrappedKeys:
    """Each entry is a data key wrapped by one AWS KMS key."""

    def __init__(self, client: "KMSClient", key_arn: str) -> None:
        self._client = client
        # Pinning the key stops a wrapped key made under any other KMS key from being used.
        self._key_arn = key_arn

    def unwrap(self, stored: bytes) -> bytes:
        try:
            answer = self._client.decrypt(
                CiphertextBlob=stored,
                KeyId=self._key_arn,
                EncryptionContext=ENCRYPTION_CONTEXT,
                EncryptionAlgorithm="SYMMETRIC_DEFAULT",
            )
        except ClientError as error:
            code = error.response.get("Error", {}).get("Code", "unknown")
            raise EvidenceKeyError(f"AWS KMS would not unwrap an evidence key ({code})") from None
        except BotoCoreError as error:
            raise EvidenceKeyError(
                f"AWS KMS could not be reached ({type(error).__name__})"
            ) from None
        return answer["Plaintext"]


def kms_region(key_arn: str) -> str:
    """The region is part of the key's ARN, so it needs no setting of its own."""
    match = KMS_KEY_ARN.match(key_arn)
    if match is None:
        raise EvidenceKeyError("JALADA_EVIDENCE_KMS_KEY must be a KMS key or alias ARN")
    return match["region"]
