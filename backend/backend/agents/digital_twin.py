from langchain_core.runnables import Runnable, RunnableLambda

from backend.schemas.digital_twin import DigitalTwinRequest, DigitalTwinResponse
from backend.services.gemini_service import GeminiService


class DigitalTwinAgent:
    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini_service = gemini_service

    async def run(self, request: DigitalTwinRequest) -> DigitalTwinResponse:
        template = self.gemini_service.build_prompt_template("digital_twin.txt")
        return await self.gemini_service.generate_model(
            (template, {"input_json": request.model_dump_json(indent=2)}),
            DigitalTwinResponse,
            agent_name="digital_twin",
            fallback_context=request.model_dump(),
        )

    def as_runnable(self) -> Runnable[DigitalTwinRequest, DigitalTwinResponse]:
        return RunnableLambda(self.run)
