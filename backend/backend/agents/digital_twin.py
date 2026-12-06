from backend.schemas.digital_twin import DigitalTwinRequest, DigitalTwinResponse
from backend.services.gemini_service import GeminiService


class DigitalTwinAgent:
    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini_service = gemini_service

    async def run(self, request: DigitalTwinRequest) -> DigitalTwinResponse:
        prompt = self.gemini_service.build_prompt("digital_twin.txt", request.model_dump())
        return await self.gemini_service.generate_model(
            prompt,
            DigitalTwinResponse,
            agent_name="digital_twin",
            fallback_context=request.model_dump(),
        )
