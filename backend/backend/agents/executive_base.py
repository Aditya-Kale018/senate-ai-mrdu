from typing import Any, Generic, TypeVar

from langchain_core.runnables import Runnable, RunnableLambda
from pydantic import BaseModel

from backend.schemas.founder import FounderInput
from backend.services.gemini_service import GeminiService
from backend.services.persona_service import ExecutiveAgentName


RequestT = TypeVar("RequestT")
ModelT = TypeVar("ModelT", bound=BaseModel)


def founder_to_text(founder: FounderInput) -> str:
    return (
        f"Startup: {founder.startup_name}. "
        f"Idea: {founder.idea}. "
        f"Funding: {founder.funding}. "
        f"Goal: {founder.goal}. "
        f"User type: {founder.user_type}."
    )


class ExecutiveAgent(Generic[RequestT, ModelT]):
    """Base LangChain-backed executive agent."""

    agent_name: ExecutiveAgentName
    prompt_file: str
    response_model: type[ModelT]

    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini_service = gemini_service

    async def run(self, request: RequestT) -> ModelT:
        payload: dict[str, Any] = (
            request.model_dump() if isinstance(request, BaseModel) else dict(request)
        )
        prompt = self.gemini_service.build_prompt(self.prompt_file, payload)
        return await self.gemini_service.generate_model(
            prompt,
            self.response_model,
            agent_name=self.agent_name.lower(),
            fallback_context=payload,
        )

    def as_runnable(self) -> Runnable[RequestT, ModelT]:
        return RunnableLambda(self.run)
