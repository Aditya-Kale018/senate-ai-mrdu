from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import Runnable, RunnableLambda

from backend.schemas.boardroom import BoardroomRequest, BoardroomResponse
from backend.services.gemini_service import GeminiService


_FALLBACK_BOARDROOM_TEMPLATE = (
    "You are an Executive Senate.\n"
    "Question: {question}\n"
    "CEO: {ceo}\n"
    "Finance: {finance}\n"
    "Hiring: {hiring}\n"
    "Marketing: {gtm}\n"
    "Legal: {legal}"
)
_BOARDROOM_VARS = ("question", "ceo", "finance", "hiring", "gtm", "legal")


class BoardroomAgent:
    def __init__(self, gemini_service: GeminiService) -> None:
        self.gemini_service = gemini_service
        self.prompt_path = self.gemini_service.prompt_dir / "boardroom.txt"

    def _build_template(self) -> ChatPromptTemplate:
        try:
            raw = self.prompt_path.read_text(encoding="utf-8")
            escaped = raw.replace("{", "{{").replace("}", "}}")
            for var in _BOARDROOM_VARS:
                escaped = escaped.replace(f"{{{{{var}}}}}", f"{{{var}}}")
        except OSError:
            escaped = _FALLBACK_BOARDROOM_TEMPLATE
        return ChatPromptTemplate.from_messages([("human", escaped)])

    async def run(self, request: BoardroomRequest) -> BoardroomResponse:
        template = self._build_template()
        variables = {
            "question": request.question,
            "ceo": request.ceo.model_dump_json(indent=2) if request.ceo else "{}",
            "finance": request.finance.model_dump_json(indent=2),
            "hiring": request.hiring.model_dump_json(indent=2),
            "gtm": request.gtm.model_dump_json(indent=2),
            "legal": request.legal.model_dump_json(indent=2),
        }
        return await self.gemini_service.generate_model(
            (template, variables),
            BoardroomResponse,
            agent_name="boardroom",
            fallback_context=request.model_dump(),
        )

    def as_runnable(self) -> Runnable[BoardroomRequest, BoardroomResponse]:
        return RunnableLambda(self.run)
