from decimal import Decimal
from typing import Literal, Self

from pydantic import AliasChoices, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "test", "production"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR"]


class Settings(BaseSettings):
    """Runtime settings, read from JALADA_* environment variables.

    Values are checked when the object is built, so a missing or invalid
    setting stops the app at startup instead of failing later.
    """

    # populate_by_name: the version has its own environment names but is still `version` in code.
    model_config = SettingsConfigDict(env_prefix="JALADA_", frozen=True, populate_by_name=True)

    environment: Environment
    database_url: str = Field(pattern=r"^postgresql\+psycopg://")
    log_level: LogLevel = "INFO"
    session_days: int = Field(default=30, ge=1, le=365)
    # Browsers only send Secure cookies over HTTPS. Turn off for plain-HTTP local setups.
    cookie_secure: bool = True
    # The address users open in their browser. Google sends them back here after sign-in.
    public_url: str = Field(default="http://localhost:3000", pattern=r"^https?://[^/]+$")
    # Google sign-in is switched off unless both are set.
    google_client_id: str | None = None
    google_client_secret: SecretStr | None = None
    # Evidence storage in any S3-compatible bucket. Leave the endpoint empty for Amazon S3.
    storage_endpoint_url: str | None = None
    storage_bucket: str = "jalada-evidence"
    storage_region: str = "us-east-1"
    # Leave both empty to use the host's own AWS credentials, such as an ECS task role.
    storage_access_key: str | None = None
    storage_secret_key: SecretStr | None = None
    # Base64 encoded 32-byte keys, comma separated. The first encrypts new evidence.
    # Keep older keys after the first so evidence encrypted with them can still be read.
    evidence_keys: SecretStr
    # settings: the keys above are the keys themselves. aws-kms: each is wrapped by the KMS
    # key below and unwrapped once at start-up (decision 0033).
    evidence_key_source: Literal["settings", "aws-kms"] = "settings"
    # The ARN of the KMS key that wraps the evidence keys. Only used with aws-kms.
    evidence_kms_key: str | None = None
    # Language models for evidence the rules and OCR cannot read (decision 0021).
    # Catalogue names, comma separated, in the order to try them. Empty: no model is used.
    model_chain: str = ""
    # JSON: how to reach each provider, such as {"gemini": {"api_key": "..."}}.
    model_providers: SecretStr | None = None
    # JSON list of extra catalogue entries, for models not in catalogue.toml.
    extra_models: str = ""
    # Set to true only for a provider whose terms exclude training on the data sent to it.
    model_allowed_for_real_data: bool = False
    # Who reads people's records, where, and on what terms, as each person is asked to agree
    # to it (decision 0026). Changing it asks everyone again. Required in production with a model.
    model_provider_notice: str = Field(default="", max_length=500)
    # The assistant that answers questions about a person's records (decision 0025).
    agent_enabled: bool = False
    # Catalogue names, like JALADA_MODEL_CHAIN, for the assistant's single lookups (fast) and
    # for comparisons and harder questions (deep). Empty: fast uses JALADA_MODEL_CHAIN, and
    # deep uses fast.
    agent_chain_fast: str = ""
    agent_chain_deep: str = ""
    # Limits for one question to the assistant.
    agent_max_steps: int = Field(default=6, ge=1, le=12)
    agent_max_tokens: int = Field(default=16000, ge=0)
    agent_max_cost_usd: Decimal = Field(default=Decimal("0.01"), ge=0)
    # How many questions one person may ask in an hour.
    agent_questions_per_hour: int = Field(default=30, ge=1, le=1000)
    # Where the assistant's traces go, over OTLP/HTTP, such as Langfuse's or Grafana Cloud's
    # traces address. Off when empty. Traces hold names, outcomes, tokens and times only.
    agent_traces_url: str | None = None
    # JSON of headers the endpoint needs, such as {"Authorization": "Basic ..."}.
    agent_traces_headers: SecretStr | None = None
    # Telegram bot. Switched off unless the token and the bot's username are both set.
    telegram_bot_token: SecretStr | None = None
    telegram_bot_username: str | None = None
    # Telegram sends this back on every webhook call, so the API can tell the call is real.
    telegram_webhook_secret: SecretStr | None = None
    # Run the job loop inside the API process, for hosts with no separate background workers.
    run_worker_in_api: bool = False
    # Apply migrations and check the evidence bucket when the API starts, for hosts with no
    # separate release step.
    migrate_on_start: bool = False
    # Limits for one piece of evidence.
    pipeline_max_attempts: int = Field(default=3, ge=1, le=5)
    pipeline_max_tokens: int = Field(default=8000, ge=0)
    pipeline_max_cost_usd: Decimal = Field(default=Decimal("0.02"), ge=0)
    # Errors go to Sentry when this is set. Off otherwise.
    sentry_dsn: SecretStr | None = None
    # The running version, shown in /health. Render sets RENDER_GIT_COMMIT on every deploy.
    version: str = Field(
        default="development", validation_alias=AliasChoices("JALADA_VERSION", "RENDER_GIT_COMMIT")
    )

    @field_validator("storage_access_key", "storage_secret_key", mode="before")
    @classmethod
    def empty_storage_key_is_none(cls, value: object) -> object:
        return None if value == "" else value

    @field_validator("version")
    @classmethod
    def default_empty_version(cls, value: str) -> str:
        return value.strip() or "development"

    @model_validator(mode="after")
    def check_storage_settings(self) -> Self:
        if (self.storage_access_key is None) != (self.storage_secret_key is None):
            raise ValueError(
                "Set both JALADA_STORAGE_ACCESS_KEY and JALADA_STORAGE_SECRET_KEY, or neither "
                "to use the host's AWS credentials."
            )
        return self

    @model_validator(mode="after")
    def check_evidence_key_settings(self) -> Self:
        if self.evidence_key_source == "aws-kms" and not self.evidence_kms_key:
            raise ValueError("JALADA_EVIDENCE_KEY_SOURCE=aws-kms needs JALADA_EVIDENCE_KMS_KEY.")
        return self

    @model_validator(mode="after")
    def check_model_settings(self) -> Self:
        uses_model = bool(self.model_chain_names or self.agent_fast_names or self.agent_deep_names)
        if self.environment == "production" and uses_model and not self.model_allowed_for_real_data:
            raise ValueError(
                "Real users' evidence may only go to a provider whose terms exclude training on "
                "it (decision 0012). Set JALADA_MODEL_ALLOWED_FOR_REAL_DATA=true once that is so."
            )
        if self.environment == "production" and uses_model and not self.model_provider_notice:
            raise ValueError(
                "People are asked before a model reads their records, and the question has to "
                "name the provider (decision 0026). Set JALADA_MODEL_PROVIDER_NOTICE."
            )
        return self

    @model_validator(mode="after")
    def check_agent_settings(self) -> Self:
        # It runs on the model chain, so in production the rule above applies to it too.
        if self.agent_enabled and not self.agent_fast_names:
            raise ValueError(
                "The assistant needs a model (decision 0025): set JALADA_MODEL_CHAIN or "
                "JALADA_AGENT_CHAIN_FAST."
            )
        return self

    @property
    def json_logs(self) -> bool:
        """One JSON object per line, for the host's log search. Readable lines locally."""
        return self.environment == "production"

    @property
    def model_chain_names(self) -> list[str]:
        return _names(self.model_chain)

    @property
    def agent_fast_names(self) -> list[str]:
        return _names(self.agent_chain_fast) or self.model_chain_names

    @property
    def agent_deep_names(self) -> list[str]:
        return _names(self.agent_chain_deep) or self.agent_fast_names


def _names(chain: str) -> list[str]:
    return [name.strip() for name in chain.split(",") if name.strip()]


def load_settings() -> Settings:
    """Build settings from the current environment. Call once, in the composition root."""
    return Settings()
