import pandas as pd

from backend.schemas.health import HealthRequest, HealthResponse


class HealthService:
    def calculate(self, request: HealthRequest) -> HealthResponse:
        scores = {
            "finance": request.finance,
            "hiring": request.hiring,
            "market": request.market,
            "legal": request.legal,
        }
        frame = pd.DataFrame([scores])
        overall = round(float(frame.mean(axis=1).iloc[0]))
        product_health = round((request.market + request.hiring) / 2)
        growth_health = round((request.market + request.finance) / 2)
        return HealthResponse(
            overall=overall,
            health_score=overall,
            finance=request.finance,
            hiring=request.hiring,
            market=request.market,
            legal=request.legal,
            burn_health=request.finance,
            market_health=request.market,
            team_health=request.hiring,
            product_health=product_health,
            growth_health=growth_health,
        )
