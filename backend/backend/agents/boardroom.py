from pathlib import Path
from backend.schemas.boardroom import BoardroomRequest, BoardroomResponse
from backend.services.gemini_service import GeminiService


class BoardroomAgent:
    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini_service = gemini_service
        self.prompt_path = self.gemini_service.prompt_dir / "boardroom.txt"

    async def run(self, request: BoardroomRequest) -> BoardroomResponse:
        try:
            base_prompt = self.prompt_path.read_text(encoding="utf-8")
        except OSError as exc:
            # Fallback inline prompt if file loading fails for some reason
            base_prompt = "You are an Executive Senate.\nQuestion: {question}\nCEO: {ceo}\nFinance: {finance}\nHiring: {hiring}\nMarketing: {gtm}\nLegal: {legal}"

        formatted_prompt = (
            base_prompt
            .replace("{question}", request.question)
            .replace("{ceo}", request.ceo.model_dump_json(indent=2) if request.ceo else "{}")
            .replace("{finance}", request.finance.model_dump_json(indent=2))
            .replace("{hiring}", request.hiring.model_dump_json(indent=2))
            .replace("{gtm}", request.gtm.model_dump_json(indent=2))
            .replace("{legal}", request.legal.model_dump_json(indent=2))
        )

        return await self.gemini_service.generate_model(
            formatted_prompt,
            BoardroomResponse,
            agent_name="boardroom",
            fallback_context=request.model_dump(),
        )
