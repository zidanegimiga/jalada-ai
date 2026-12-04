from typing import TYPE_CHECKING, Any

import boto3
from botocore.config import Config
from botocore.exceptions import (
    BotoCoreError,
    ClientError,
    ConnectTimeoutError,
    NoCredentialsError,
    ReadTimeoutError,
)

from jalada.core.resilience.failures import FailureKind, ProviderFailure
from jalada.modules.pipeline.adapters.models.http_failures import TOO_LARGE_HINTS
from jalada.modules.pipeline.adapters.models.pricing import Pricing
from jalada.modules.pipeline.adapters.models.profiles import ModelProfile, ProviderAccount
from jalada.modules.pipeline.adapters.models.registry import ModelSetupError, provider
from jalada.modules.pipeline.domain.model import ImageInput, ModelReply

if TYPE_CHECKING:
    from mypy_boto3_bedrock_runtime import BedrockRuntimeClient
    from mypy_boto3_bedrock_runtime.literals import ImageFormatType
    from mypy_boto3_bedrock_runtime.type_defs import ContentBlockTypeDef, ImageBlockTypeDef

# The answer comes back as the input to a tool the model is made to call, which is how the
# Converse API holds every model to one JSON schema.
ANSWER_TOOL = "answer"
IMAGE_FORMATS: dict[str, "ImageFormatType"] = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
}
FAILURES = {
    "ThrottlingException": FailureKind.RATE_LIMITED,
    "ServiceQuotaExceededException": FailureKind.RATE_LIMITED,
    "ServiceUnavailableException": FailureKind.UNAVAILABLE,
    "InternalServerException": FailureKind.UNAVAILABLE,
    "ModelNotReadyException": FailureKind.UNAVAILABLE,
    "ModelErrorException": FailureKind.UNAVAILABLE,
    "ModelTimeoutException": FailureKind.TIMEOUT,
    "AccessDeniedException": FailureKind.MISCONFIGURED,
    "ResourceNotFoundException": FailureKind.MISCONFIGURED,
    "UnrecognizedClientException": FailureKind.MISCONFIGURED,
    "ExpiredTokenException": FailureKind.MISCONFIGURED,
}


class BedrockModel:
    """A model on Amazon Bedrock through the Converse API, which speaks the same way to
    Anthropic, Amazon Nova, Meta, Mistral and the other models Bedrock hosts. The model needs
    to support tool use. Credentials come from the host: an AWS role, AWS_* variables or a
    profile, so no key is kept in Jalada's settings."""

    def __init__(
        self, name: str, model: str, pricing: Pricing, client: "BedrockRuntimeClient"
    ) -> None:
        self.name = name
        self._model = model
        self._pricing = pricing
        self._client = client

    def complete(
        self,
        instructions: str,
        content: str,
        schema: dict[str, Any],
        image: ImageInput | None = None,
    ) -> ModelReply:
        blocks: list[ContentBlockTypeDef] = [{"text": content}]
        if image:
            image_format = IMAGE_FORMATS.get(image.content_type)
            if image_format is None:
                # Bedrock cannot take this kind of image; another provider in the chain may.
                raise ProviderFailure(FailureKind.REFUSED)
            picture: ImageBlockTypeDef = {"format": image_format, "source": {"bytes": image.data}}
            blocks.append({"image": picture})
        try:
            payload = self._client.converse(
                modelId=self._model,
                system=[{"text": instructions}],
                messages=[{"role": "user", "content": blocks}],
                inferenceConfig={"temperature": 0},
                toolConfig={
                    "tools": [
                        {
                            "toolSpec": {
                                "name": ANSWER_TOOL,
                                "description": "Give the answer.",
                                "inputSchema": {"json": schema},
                            }
                        }
                    ],
                    "toolChoice": {"tool": {"name": ANSWER_TOOL}},
                },
            )
        except ClientError as error:
            raise failure_for(error) from error
        except (ReadTimeoutError, ConnectTimeoutError) as error:
            raise ProviderFailure(FailureKind.TIMEOUT) from error
        except NoCredentialsError as error:
            raise ProviderFailure(FailureKind.MISCONFIGURED) from error
        except BotoCoreError as error:
            raise ProviderFailure(FailureKind.UNAVAILABLE) from error
        return self._reply(dict(payload))

    def _reply(self, payload: dict[str, Any]) -> ModelReply:
        stop = payload.get("stopReason")
        if stop in ("content_filtered", "guardrail_intervened"):
            raise ProviderFailure(FailureKind.REFUSED)
        if stop == "max_tokens":
            raise ProviderFailure(FailureKind.BAD_OUTPUT)
        try:
            blocks = payload["output"]["message"]["content"]
            data = next(
                block["toolUse"]["input"]
                for block in blocks
                if block.get("toolUse", {}).get("name") == ANSWER_TOOL
            )
        except (KeyError, TypeError, StopIteration) as error:
            raise ProviderFailure(FailureKind.BAD_OUTPUT) from error
        if not isinstance(data, dict):
            raise ProviderFailure(FailureKind.BAD_OUTPUT)
        usage = payload.get("usage", {})
        tokens = (usage.get("inputTokens", 0), usage.get("outputTokens", 0))
        return ModelReply(data, self._pricing.usage(*tokens))


def failure_for(error: ClientError) -> ProviderFailure:
    details = error.response.get("Error", {})
    code = details.get("Code", "")
    if code in FAILURES:
        return ProviderFailure(FAILURES[code])
    # The message is read only to spot a too-long input; it is never logged or kept.
    message = details.get("Message", "").lower()
    if any(hint in message for hint in (*TOO_LARGE_HINTS, "too long")):
        return ProviderFailure(FailureKind.TOO_LARGE)
    return ProviderFailure(FailureKind.MISCONFIGURED)


@provider("bedrock")
def bedrock(profile: ModelProfile, account: ProviderAccount) -> BedrockModel:
    region = account.extra.get("region")
    if not isinstance(region, str) or not region:
        raise ModelSetupError(f"{profile.name}: the {profile.account!r} account needs a region")
    # One attempt per call: the chain decides when to wait, retry or move on.
    config = Config(
        read_timeout=profile.timeout_seconds,
        connect_timeout=5,
        retries={"max_attempts": 1, "mode": "standard"},
    )
    client = boto3.client("bedrock-runtime", region_name=region, config=config)
    pricing = Pricing(profile.input_price, profile.output_price)
    return BedrockModel(f"bedrock/{profile.model}", profile.model, pricing, client)
