import json
from pathlib import Path

from pydantic import ValidationError

from backend.schemas.request import StartupAnalysisRequest
from backend.schemas.response import StartupAnalysisResponse
from backend.services.gemini_service import GeminiService


class CEOAgentError(RuntimeError):
    pass


class CEOAgent:
    def __init__(
        self,
        gemini_service: GeminiService,
        prompt_path: Path | None = None,
    ) -> None:
        self.gemini_service = gemini_service
        self.prompt_path = prompt_path or (
            Path(__file__).resolve().parents[1] / "prompts" / "ceo_prompt.txt"
        )

    async def analyze(
        self,
        startup: StartupAnalysisRequest,
    ) -> StartupAnalysisResponse:
        prompt = self._build_prompt(startup)
        raw_response = await self.gemini_service.generate_json(prompt)
        return self._parse_response(raw_response)

    def _build_prompt(self, startup: StartupAnalysisRequest) -> str:
        try:
            base_prompt = self.prompt_path.read_text(encoding="utf-8")
        except OSError as exc:
            raise CEOAgentError("CEO prompt file could not be loaded.") from exc

        startup_payload = startup.model_dump_json(indent=2)
        return f"{base_prompt}\n\nSTARTUP INPUT:\n{startup_payload}"

    @staticmethod
    def _parse_response(raw_response: str) -> StartupAnalysisResponse:
        try:
            return StartupAnalysisResponse.model_validate_json(raw_response)
        except ValidationError:
            pass

        try:
            parsed = json.loads(CEOAgent._extract_json_object(raw_response))
            return StartupAnalysisResponse.model_validate(parsed)
        except (json.JSONDecodeError, ValidationError, ValueError) as exc:
            raise CEOAgentError(
                "CEO Agent returned invalid JSON or an unexpected response shape."
            ) from exc

    @staticmethod
    def _extract_json_object(value: str) -> str:
        start = value.find("{")
        end = value.rfind("}")

        if start == -1 or end == -1 or end <= start:
            raise ValueError("No JSON object found in model response.")

        return value[start : end + 1]
