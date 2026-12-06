"""SenateAI backend API tests.

Tests all 7 endpoints:
 - /api/ceo, /api/finance, /api/hiring, /api/gtm, /api/legal (Founder Agents)
 - /api/boardroom, /api/health (Senate Operations)
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://senate-boardroom.preview.emergentagent.com").rstrip("/")

# ~2 min per LLM call ceiling
TIMEOUT = 180

FOUNDER = {
    "startup_name": "TEST_Nimbus",
    "industry": "Artificial Intelligence",
    "company_stage": "MVP",
    "country": "United States",
    "founder_count": 2,
    "startup_description": "AI-powered scheduling assistant for SMBs that automates meeting coordination.",
    "funding_type": "Pre-seed",
    "monthly_revenue": "$2,000",
    "monthly_burn": "$10,000",
    "runway": "12 months",
    "team_size": 3,
    "primary_goal": "Reach 100 paying customers in 6 months and validate PMF.",
    "biggest_challenge": "Customer acquisition cost and conversion rate.",
    "timeline": "6 months",
    "decision_style": "Co-founder",
    "areas_of_help": ["Marketing", "Hiring"],
    "user_type": "startup",
}



@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="session")
def ceo_out(s):
    r = s.post(f"{BASE_URL}/api/ceo", json=FOUNDER, timeout=TIMEOUT)
    assert r.status_code == 200, f"CEO failed: {r.status_code} {r.text[:400]}"
    data = r.json()
    for k in ("startup_summary", "finance_task", "hiring_task", "gtm_task", "legal_task"):
        assert k in data and isinstance(data[k], str) and len(data[k]) > 0
    return data


# --- CEO Agent ---
class TestCEO:
    def test_ceo_valid(self, ceo_out):
        assert "startup_summary" in ceo_out

    def test_ceo_invalid_missing_field(self, s):
        r = s.post(f"{BASE_URL}/api/ceo", json={"startup_name": "X"}, timeout=30)
        assert r.status_code == 422


# --- Specialist agents (parallel-friendly) ---
class TestSpecialists:
    def test_finance(self, s, ceo_out):
        r = s.post(f"{BASE_URL}/api/finance",
                   json={"founder": FOUNDER, "task": ceo_out["finance_task"]},
                   timeout=TIMEOUT)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        for k in ("burn_rate", "runway", "revenue_projection", "recommendation"):
            assert isinstance(d[k], str) and d[k]
        assert isinstance(d["risks"], list) and len(d["risks"]) >= 1
        assert isinstance(d["score"], int) and 0 <= d["score"] <= 100
        pytest.finance_out = d

    def test_hiring(self, s, ceo_out):
        r = s.post(f"{BASE_URL}/api/hiring",
                   json={"founder": FOUNDER, "task": ceo_out["hiring_task"]},
                   timeout=TIMEOUT)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        assert isinstance(d["roles"], list) and len(d["roles"]) >= 1
        role = d["roles"][0]
        for k in ("title", "priority", "salary"):
            assert isinstance(role[k], str) and role[k]
        assert isinstance(d["recommendation"], str) and d["recommendation"]
        assert 0 <= d["score"] <= 100
        pytest.hiring_out = d

    def test_gtm(self, s, ceo_out):
        r = s.post(f"{BASE_URL}/api/gtm",
                   json={"founder": FOUNDER, "task": ceo_out["gtm_task"]},
                   timeout=TIMEOUT)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        for k in ("target_market", "budget", "strategy"):
            assert isinstance(d[k], str) and d[k]
        assert isinstance(d["channels"], list) and len(d["channels"]) >= 1
        assert 0 <= d["score"] <= 100
        pytest.gtm_out = d

    def test_legal(self, s, ceo_out):
        r = s.post(f"{BASE_URL}/api/legal",
                   json={"founder": FOUNDER, "task": ceo_out["legal_task"]},
                   timeout=TIMEOUT)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        for k in ("documents", "compliance", "risks"):
            assert isinstance(d[k], list) and len(d[k]) >= 1
        assert 0 <= d["score"] <= 100
        pytest.legal_out = d


# --- Senate ops ---
class TestSenate:
    def test_boardroom(self, s):
        payload = {
            "finance": pytest.finance_out,
            "hiring": pytest.hiring_out,
            "gtm": pytest.gtm_out,
            "legal": pytest.legal_out,
        }
        r = s.post(f"{BASE_URL}/api/boardroom", json=payload, timeout=TIMEOUT)
        assert r.status_code == 200, r.text[:400]
        d = r.json()
        assert isinstance(d["debate"], list) and len(d["debate"]) >= 1
        assert isinstance(d["debate"][0]["agent"], str)
        assert isinstance(d["debate"][0]["message"], str)
        assert isinstance(d["consensus"], str) and d["consensus"]
        assert isinstance(d["decision"], str) and d["decision"]

    def test_health(self, s):
        r = s.post(f"{BASE_URL}/api/health",
                   json={"finance": 70, "hiring": 60, "market": 80, "legal": 90},
                   timeout=30)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("overall", "finance", "hiring", "market", "legal"):
            assert isinstance(d[k], int) and 0 <= d[k] <= 100
        # returned dim scores should equal input
        assert d["finance"] == 70 and d["hiring"] == 60 and d["market"] == 80 and d["legal"] == 90

    def test_health_invalid(self, s):
        r = s.post(f"{BASE_URL}/api/health",
                   json={"finance": 200, "hiring": 60, "market": 80, "legal": 90},
                   timeout=30)
        assert r.status_code == 422
