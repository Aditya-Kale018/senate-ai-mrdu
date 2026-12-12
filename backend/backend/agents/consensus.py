import json

from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import Runnable, RunnableLambda

from backend.schemas.boardroom import BoardroomResponse
from backend.schemas.report import ConsensusResponse
from backend.services.gemini_service import GeminiService


_CONSENSUS_TEMPLATE = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You are the Consensus Engine of SenateAI. Analyze the following courtroom/boardroom debate "
            "and final decision among the Finance, Hiring, Marketing, and Legal agents.\n"
            "Generate the ultimate, unified 'Final Strategic Recommendation' for the startup founder.\n"
            "The recommendation should be highly actionable, strategic, concrete, and concise.\n"
            "You must return a JSON object with this exact structure:\n"
            '{{\n  "recommendation": "string"\n}}',
        ),
        (
            "human",
            "DEBATE:\n{debate_json}\n\n"
            "BOARDROOM CONSENSUS:\n{consensus}\n\n"
            "BOARDROOM DECISION:\n{decision}",
        ),
    ]
)


class ConsensusEngine:
    def __init__(self, gemini_service: GeminiService | None = None) -> None:
        self.gemini_service = gemini_service or GeminiService()

    async def run(self, boardroom: BoardroomResponse) -> ConsensusResponse:
        debate_json = json.dumps(
            [d.model_dump() for d in boardroom.debate],
            ensure_ascii=False,
            indent=2,
        )
        variables = {
            "debate_json": debate_json,
            "consensus": boardroom.consensus,
            "decision": boardroom.decision,
        }
        return await self.gemini_service.generate_model(
            (_CONSENSUS_TEMPLATE, variables),
            ConsensusResponse,
            agent_name="consensus",
        )

    def as_runnable(self) -> Runnable[BoardroomResponse, ConsensusResponse]:
        return RunnableLambda(self.run)
