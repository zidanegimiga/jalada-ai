"""Language model adapters. Importing this package registers every provider adapter, so
the registry can build any model in the catalogue."""

from jalada.modules.pipeline.adapters.models import bedrock, gemini, ollama, openai_compatible

__all__ = ["bedrock", "gemini", "ollama", "openai_compatible"]
