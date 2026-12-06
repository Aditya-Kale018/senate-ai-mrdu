import json
from backend.schemas.boardroom import BoardroomResponse
from backend.schemas.report import ConsensusResponse
from backend.services.gemini_service import GeminiService


class ConsensusEngine:
    def __init__(self, gemini_service: GeminiService | None = None) -> None:
        self.gemini_service = gemini_service or GeminiService()

    async def run(self, boardroom: BoardroomResponse) -> ConsensusResponse:
        debate_json = json.dumps(
            [d.model_dump() for d in boardroom.debate],
            ensure_ascii=False,
            indent=2
        )
        
        prompt = (
            "You are the Consensus Engine of SenateAI. Analyze the following courtroom/boardroom debate "
            "and final decision among the Finance, Hiring, Marketing, and Legal agents.\n"
            "Generate the ultimate, unified 'Final Strategic Recommendation' for the startup founder.\n"
            "The recommendation should be highly actionable, strategic, concrete, and concise.\n\n"
            f"DEBATE:\n{debate_json}\n\n"
            f"BOARDROOM CONSENSUS:\n{boardroom.consensus}\n\n"
            f"BOARDROOM DECISION:\n{boardroom.decision}\n\n"
            "You must return a JSON object with this exact structure:\n"
            "{\n"
            '  "recommendation": "string"\n'
            "}"
        )
        
        return await self.gemini_service.generate_model(prompt, ConsensusResponse)
