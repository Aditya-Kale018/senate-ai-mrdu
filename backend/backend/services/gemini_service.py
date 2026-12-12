import asyncio
import hashlib
import json
import logging
import os
import time
from pathlib import Path
from typing import Any, TypeVar

from fastapi import HTTPException, status
from langchain.chat_models import BaseChatModel, init_chat_model
from langchain_core.messages import BaseMessage
from langchain_core.output_parsers import JsonOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import Runnable, RunnableLambda
from pydantic import BaseModel, ValidationError

from backend.config import settings
from backend.services.fallback_service import FallbackHeuristicEngine


ModelT = TypeVar("ModelT", bound=BaseModel)
PromptInput = str | ChatPromptTemplate | tuple[ChatPromptTemplate, dict[str, Any]]
logger = logging.getLogger("nova.ai")


class AIProviderUnavailable(Exception):
    pass


class _KeyPool:
    """Rotates through multiple API keys and cools down keys that hit
    quota/rate limits. Configure via GEMINI_API_KEYS (comma-separated) or a
    fallback single GEMINI_API_KEY."""

    COOLDOWN_SECONDS = 65  # per-minute quotas typically reset ~60s

    def __init__(self) -> None:
        raw_pool = os.getenv("GEMINI_API_KEYS", "").strip()
        keys: list[str] = []
        if raw_pool:
            keys = [k.strip() for k in raw_pool.split(",") if k.strip()]
        for configured in settings.gemini_api_keys:
            if configured and configured not in keys:
                keys.append(configured)
        single = (settings.gemini_api_key or os.getenv("GEMINI_API_KEY") or "").strip()
        if single and single not in keys:
            keys.append(single)
        self.keys: list[str] = keys
        self.cooldown_until: dict[str, float] = {}
        self._idx = 0

    def has_any(self) -> bool:
        return bool(self.keys)

    def usable(self) -> list[str]:
        now = time.time()
        return [k for k in self.keys if self.cooldown_until.get(k, 0) <= now]

    def next(self) -> tuple[int, str] | None:
        usable = self.usable()
        if not usable:
            return None
        key = usable[self._idx % len(usable)]
        self._idx = (self._idx + 1) % max(1, len(usable))
        return self.keys.index(key), key

    def cooldown(self, key: str, seconds: float | None = None) -> None:
        self.cooldown_until[key] = time.time() + (seconds or self.COOLDOWN_SECONDS)

    def status(self) -> dict[str, Any]:
        now = time.time()
        return {
            "total_keys": len(self.keys),
            "usable_now": len(self.usable()),
            "cooling": [
                {"key_tail": k[-6:], "resets_in_s": max(0, int(self.cooldown_until[k] - now))}
                for k in self.keys
                if self.cooldown_until.get(k, 0) > now
            ],
        }


class GeminiService:
    """LangChain chat-model service using langchain.chat_models.init_chat_model
    with key rotation, model fallbacks, caching, and heuristic degradation."""

    MODEL_FALLBACKS = [
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        "gemini-1.5-pro",
    ]
    CACHE_TTL_SECONDS = 60 * 60
    _CACHE: dict[str, tuple[float, dict[str, Any]]] = {}

    def __init__(self) -> None:
        self.model_provider = settings.model_provider
        self.model_name = self._normalize_model_name(settings.model_name)
        self.prompt_dir = Path(__file__).resolve().parents[1] / "prompts"
        self.pool = _KeyPool()
        self.request_timeout = settings.request_timeout
        self.max_retries = max(1, min(settings.max_ai_retries, 4))
        self._json_parser = JsonOutputParser()

    def load_prompt_text(self, prompt_file: str) -> str:
        prompt_path = self.prompt_dir / prompt_file
        try:
            return prompt_path.read_text(encoding="utf-8")
        except OSError as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Prompt file not found: {prompt_file}",
            ) from exc

    def build_prompt_template(self, prompt_file: str) -> ChatPromptTemplate:
        """Build a LangChain ChatPromptTemplate from a prompt file, safely binding
        raw prompt instructions without interpolating literal JSON braces."""
        instructions = self.load_prompt_text(prompt_file)
        template = ChatPromptTemplate.from_messages(
            [
                ("system", "{system_instructions}"),
                ("human", "INPUT JSON:\n{input_json}"),
            ]
        )
        return template.partial(system_instructions=instructions)

    def build_prompt(self, prompt_file: str, payload: dict[str, Any]) -> str:
        template = self.build_prompt_template(prompt_file)
        formatted = template.format_messages(
            input_json=json.dumps(payload, ensure_ascii=False, indent=2)
        )
        return "\n\n".join(str(msg.content) for msg in formatted)

    def get_chat_model(
        self,
        api_key: str,
        model_name: str | None = None,
        *,
        temperature: float = 0.2,
        json_mode: bool = True,
    ) -> BaseChatModel:
        """Instantiate a LangChain BaseChatModel via init_chat_model."""
        provider = self.model_provider
        kwargs: dict[str, Any] = {
            "model": self._normalize_model_name(model_name or self.model_name),
            "model_provider": provider,
            "api_key": api_key,
            "temperature": temperature,
        }
        if provider == "google_genai":
            kwargs["request_timeout"] = self.request_timeout
            kwargs["retries"] = 0
            if json_mode:
                kwargs["response_mime_type"] = "application/json"
        else:
            kwargs["timeout"] = self.request_timeout
        return init_chat_model(**kwargs)

    def _parse_ai_message_json(self, message: Any) -> dict[str, Any]:
        if isinstance(message, dict):
            return message
        content = message.content if isinstance(message, BaseMessage) else str(message)
        if isinstance(content, list):
            text = "".join(
                part.get("text", "") if isinstance(part, dict) else str(part)
                for part in content
            )
        else:
            text = str(content)

        if not text.strip():
            raise ValueError("LLM returned an empty response.")

        try:
            parsed = self._json_parser.parse(text)
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
        return self._extract_json(text)

    def _build_json_chain(
        self,
        api_key: str,
        model_name: str,
        prompt_template: ChatPromptTemplate | None = None,
    ) -> Runnable[Any, dict[str, Any]]:
        llm = self.get_chat_model(api_key=api_key, model_name=model_name, json_mode=True)
        parser = RunnableLambda(self._parse_ai_message_json)
        if prompt_template is not None:
            return prompt_template | llm | parser
        fallback_template = ChatPromptTemplate.from_messages([("human", "{prompt}")])
        return fallback_template | llm | parser

    @staticmethod
    def _serialize_prompt_for_cache(prompt: PromptInput) -> tuple[str, ChatPromptTemplate | None, dict[str, Any]]:
        if isinstance(prompt, tuple):
            template, variables = prompt
            rendered = template.format_messages(**variables)
            cache_text = "\n\n".join(f"{m.type}:{m.content}" for m in rendered)
            return cache_text, template, variables
        if isinstance(prompt, ChatPromptTemplate):
            rendered = prompt.format_messages()
            cache_text = "\n\n".join(f"{m.type}:{m.content}" for m in rendered)
            return cache_text, prompt, {}
        return str(prompt), None, {"prompt": str(prompt)}

    async def generate_json(
        self,
        prompt: PromptInput,
        agent_name: str = "unknown",
    ) -> dict[str, Any]:
        cache_text, prompt_template, chain_input = self._serialize_prompt_for_cache(prompt)
        cache_key = self._cache_key(cache_text, agent_name)
        cached = self._read_cache(cache_key)
        if cached is not None:
            self._log(
                agent_name=agent_name,
                model="cache",
                key_index=-1,
                attempt=0,
                latency=0,
                status_text="cache_hit",
            )
            return cached

        last_error: Exception | None = None
        if not self.pool.has_any():
            raise AIProviderUnavailable("No API keys configured.")

        for model_name in self._model_order():
            for attempt in range(1, self.max_retries + 1):
                key_entry = self.pool.next()
                if key_entry is None:
                    last_error = AIProviderUnavailable("All API keys are cooling down.")
                    break
                key_index, key = key_entry
                started = time.perf_counter()
                try:
                    chain = self._build_json_chain(
                        api_key=key,
                        model_name=model_name,
                        prompt_template=prompt_template,
                    )
                    payload = await asyncio.wait_for(
                        chain.ainvoke(chain_input),
                        timeout=self.request_timeout,
                    )
                    self._write_cache(cache_key, payload)
                    self._log(
                        agent_name=agent_name,
                        model=model_name,
                        key_index=key_index,
                        attempt=attempt,
                        latency=time.perf_counter() - started,
                        status_text="success",
                    )
                    return payload
                except HTTPException:
                    raise
                except Exception as exc:
                    last_error = exc
                    self._log(
                        agent_name=agent_name,
                        model=model_name,
                        key_index=key_index,
                        attempt=attempt,
                        latency=time.perf_counter() - started,
                        status_text="error",
                        error=exc,
                    )
                    if self._is_quota_error(exc) or self._is_key_failure(exc):
                        self.pool.cooldown(key)
                    if self._should_switch_model(exc):
                        if attempt < self.max_retries:
                            await asyncio.sleep(2 ** (attempt - 1))
                        break
                    if not self._is_retryable_error(exc):
                        break
                    if attempt < self.max_retries:
                        await asyncio.sleep(2 ** (attempt - 1))

        detail = "LLM generation failed across all fallback models and keys."
        if last_error is not None:
            detail = (
                "LLM generation failed: "
                f"{last_error.__class__.__name__}: {str(last_error)[:200]}"
            )
        raise AIProviderUnavailable(detail)

    async def generate_model(
        self,
        prompt: PromptInput,
        model: type[ModelT],
        agent_name: str = "unknown",
        fallback_context: dict[str, Any] | None = None,
    ) -> ModelT:
        try:
            payload = await self.generate_json(prompt, agent_name=agent_name)
        except AIProviderUnavailable as exc:
            fallback = FallbackHeuristicEngine.for_model(agent_name, fallback_context)
            if isinstance(fallback, model):
                self._log(
                    agent_name=agent_name,
                    model="local-heuristic",
                    key_index=-1,
                    attempt=0,
                    latency=0,
                    status_text="degraded",
                    error=exc,
                )
                return fallback
            return model.model_validate(fallback.model_dump())
        try:
            return model.model_validate(payload)
        except ValidationError as exc:
            fallback = FallbackHeuristicEngine.for_model(agent_name, fallback_context)
            self._log(
                agent_name=agent_name,
                model="local-heuristic",
                key_index=-1,
                attempt=0,
                latency=0,
                status_text="schema_degraded",
                error=exc,
            )
            if isinstance(fallback, model):
                return fallback
            return model.model_validate(fallback.model_dump())

    @staticmethod
    def _extract_json(raw_text: str) -> dict[str, Any]:
        text = raw_text.strip()
        if text.startswith("```"):
            text = text.removeprefix("```json").removeprefix("```").strip()
            text = text.removesuffix("```").strip()
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError:
            start = text.find("{")
            end = text.rfind("}")
            if start == -1 or end == -1 or end <= start:
                raise
            parsed = json.loads(text[start : end + 1])
        if not isinstance(parsed, dict):
            raise ValueError("LLM response must be a JSON object.")
        return parsed

    @staticmethod
    def _is_quota_error(exc: Exception) -> bool:
        m = str(exc).lower()
        return any(k in m for k in ("429", "resource_exhausted", "quota", "rate limit", "rate_limit"))

    @staticmethod
    def _is_key_failure(exc: Exception) -> bool:
        m = str(exc).lower()
        return any(
            k in m
            for k in (
                "api key not valid",
                "invalid api key",
                "permission_denied",
                "unauthenticated",
                "unauthorized",
                "403",
            )
        )

    @staticmethod
    def _should_switch_model(exc: Exception) -> bool:
        m = str(exc).lower()
        markers = ("429", "500", "503", "resource_exhausted", "unavailable", "deadline_exceeded")
        return any(k in m for k in markers)

    @staticmethod
    def _is_retryable_error(exc: Exception) -> bool:
        m = str(exc).lower()
        markers = (
            "429",
            "500",
            "502",
            "503",
            "504",
            "connecterror",
            "connection",
            "deadline_exceeded",
            "forcibly closed",
            "resource_exhausted",
            "timeout",
            "temporarily unavailable",
            "unavailable",
        )
        return any(k in m for k in markers)

    @staticmethod
    def _normalize_model_name(model_name: str) -> str:
        return model_name.replace("models/", "")

    def _model_order(self) -> list[str]:
        configured = self._normalize_model_name(self.model_name)
        ordered = [configured] if configured in self.MODEL_FALLBACKS else []
        ordered.extend([model for model in self.MODEL_FALLBACKS if model not in ordered])
        return ordered

    @classmethod
    def _cache_key(cls, prompt: str, agent_name: str) -> str:
        material = f"{agent_name}\n{prompt}".encode("utf-8")
        return hashlib.sha256(material).hexdigest()

    @classmethod
    def _read_cache(cls, key: str) -> dict[str, Any] | None:
        cached = cls._CACHE.get(key)
        if not cached:
            return None
        timestamp, payload = cached
        if time.time() - timestamp > cls.CACHE_TTL_SECONDS:
            cls._CACHE.pop(key, None)
            return None
        return payload

    @classmethod
    def _write_cache(cls, key: str, payload: dict[str, Any]) -> None:
        cls._CACHE[key] = (time.time(), payload)

    @staticmethod
    def _log(
        agent_name: str,
        model: str,
        key_index: int,
        attempt: int,
        latency: float,
        status_text: str,
        error: Exception | None = None,
    ) -> None:
        error_text = f" error={error.__class__.__name__}:{str(error)[:180]}" if error else ""
        logger.info(
            "[%s] model=%s key=%s attempt=%s status=%s time=%.2fs%s",
            agent_name.upper(),
            model,
            key_index,
            attempt,
            status_text,
            latency,
            error_text,
        )
