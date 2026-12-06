import { useCallback, useEffect, useRef, useState } from "react";
import { api, session } from "@/lib/api";
import { buildCurrencyContext } from "@/utils/countryCurrencyMap";

/**
 * useSenateSession orchestrates the pipeline in TWO LLM calls:
 *   Phase 1 → POST /api/analyze (CEO + 4 specialists in one Gemini call)
 *   Boardroom, health, and digital twin are lazy modules. They execute only
 *   after the user opens the module and submits the explicit action.
 *
 * The frontend collects a rich founder brief (many fields) but the backend
 * FounderInput schema accepts compact strings plus user_type.
 * We compose the rich brief into those 4 fields on submit; the full brief is
 * persisted locally for display purposes only.
 */
export const AGENT_KEYS = ["ceo", "finance", "hiring", "gtm", "legal", "boardroom", "health", "twin"];
const emptyStatus = () => AGENT_KEYS.reduce((a, k) => ({ ...a, [k]: "pending" }), {});
const REVEAL_STEP_MS = 450;

function composeCompact(rich) {
  const currency_context = buildCurrencyContext(rich.country || rich.location || "USA");
  if (rich.user_type === "small_business") {
    const lines = [];
    if (rich.business_type) lines.push(`Business type: ${rich.business_type}`);
    if (rich.years_in_business) lines.push(`Years in business: ${rich.years_in_business}`);
    if (rich.location) lines.push(`Location: ${rich.location}`);
    if (rich.employees) lines.push(`Employees: ${rich.employees}`);
    if (rich.monthly_revenue) lines.push(`Monthly revenue: ${rich.monthly_revenue}`);
    if (rich.monthly_expenses) lines.push(`Monthly expenses: ${rich.monthly_expenses}`);
    if (rich.salary_expense) lines.push(`Salary expense: ${rich.salary_expense}`);
    if (rich.average_salary) lines.push(`Average salary: ${rich.average_salary}`);
    if (rich.cash_reserve) lines.push(`Cash reserve: ${rich.cash_reserve}`);
    if (rich.market_position) lines.push(`Market position: ${rich.market_position}`);
    if (rich.biggest_problem) lines.push(`Biggest problem: ${rich.biggest_problem}`);
    if (rich.expansion_plan) lines.push(`Expansion plan: ${rich.expansion_plan}`);

    return {
      startup_name: rich.business_name?.trim() || "Untitled Business",
      industry: rich.business_type || "Other",
      company_stage: rich.market_position || "Operating",
      country: rich.location || "US",
      founder_count: 1,
      startup_description: lines.join(". ").slice(0, 1900) || "Small business seeking operational intelligence.",
      funding_type: "Small Business",
      monthly_revenue: rich.monthly_revenue || "0",
      monthly_burn: rich.monthly_expenses || "0",
      runway: `Cash reserve: ${rich.cash_reserve || "Not specified"}`,
      team_size: parseInt(rich.employees || "1", 10),
      primary_goal: rich.primary_goal || "Improve business health.",
      biggest_challenge: rich.biggest_problem || "Unknown",
      timeline: "Ongoing",
      decision_style: "Alone",
      areas_of_help: ["Operations"],
      user_type: "small_business",
      currency_context,
    };
  }

  return {
    startup_name: rich.startup_name?.trim() || "Untitled",
    industry: rich.industry || "Other",
    company_stage: rich.company_stage || "MVP",
    country: rich.country || "United States",
    founder_count: parseInt(rich.founder_count || "1", 10),
    startup_description: rich.startup_description?.trim() || "No description provided.",
    funding_type: rich.funding_type || "Bootstrapped",
    monthly_revenue: rich.monthly_revenue || "0",
    monthly_burn: rich.monthly_burn || "0",
    runway: rich.runway || "Unknown",
    team_size: parseInt(rich.team_size || "1", 10),
    primary_goal: rich.primary_goal || "Achieve strategic clarity.",
    biggest_challenge: rich.biggest_challenge || "Unknown",
    timeline: rich.timeline || "12 months",
    decision_style: rich.decision_style || "Alone",
    areas_of_help: rich.areas_of_help || [],
    user_type: rich.user_type || "startup",
    currency_context,
  };
}

export function useSenateSession() {
  const [founder, setFounder] = useState(null); // compact — sent to backend
  const [richFounder, setRichFounder] = useState(null); // full form (frontend display)
  const [outputs, setOutputs] = useState({});
  const [status, setStatus] = useState(emptyStatus());
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState(null);
  const [userType, setUserTypeState] = useState("startup");
  const runningRef = useRef(false);

  useEffect(() => {
    const s = session.load();
    if (s) {
      setFounder(s.founder || null);
      setRichFounder(s.richFounder || null);
      setOutputs(s.outputs || {});
      setStatus(s.status || emptyStatus());
      setPhase(s.phase || "idle");
      setUserTypeState(s.userType || s.richFounder?.user_type || s.founder?.user_type || "startup");
    }
  }, []);

  const persist = useCallback((state) => session.save(state), []);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const prepareFounderBrief = useCallback((rich) => {
    const nextRich = { ...rich, user_type: rich.user_type || "startup" };
    setRichFounder(nextRich);
    setFounder(null);
    setOutputs({});
    setStatus(emptyStatus());
    setPhase("selecting_role");
    setError(null);
    setUserTypeState(nextRich.user_type);
    persist({ founder: null, richFounder: nextRich, outputs: {}, status: emptyStatus(), phase: "selecting_role", userType: nextRich.user_type });
  }, [persist]);

  const setUserType = useCallback((nextUserType) => {
    setUserTypeState(nextUserType);
    const current = session.load() || {};
    const nextRich = current.richFounder ? { ...current.richFounder, user_type: nextUserType } : current.richFounder;
    const nextFounder = current.founder ? { ...current.founder, user_type: nextUserType } : current.founder;
    setRichFounder(nextRich || null);
    setFounder(nextFounder || null);
    persist({ ...current, founder: nextFounder || current.founder || null, richFounder: nextRich || current.richFounder || null, userType: nextUserType });
  }, [persist]);

  const start = useCallback(async (rich) => {
    if (runningRef.current) return;
    runningRef.current = true;
    const nextRich = { ...rich, user_type: rich.user_type || userType || "startup" };
    const compact = composeCompact(nextRich);
    const nextUserType = compact.user_type || nextRich.user_type || "startup";
    const st = emptyStatus();
    const outs = {};
    setUserTypeState(nextUserType);
    setFounder(compact);
    setRichFounder(nextRich);
    setOutputs({});
    setStatus({ ...st });
    setPhase("running");
    setError(null);
    persist({ founder: compact, richFounder: nextRich, outputs: {}, status: st, phase: "running", userType: nextUserType });

    const commit = (nextOuts, nextSt) => {
      setOutputs({ ...nextOuts });
      setStatus({ ...nextSt });
      persist({ founder: compact, richFounder: nextRich, outputs: nextOuts, status: nextSt, phase: "running", userType: nextUserType });
    };

    try {
      st.ceo = "thinking"; commit(outs, st);
      const combined = await api.analyze(compact);

      outs.ceo = combined.ceo; st.ceo = "done";
      st.finance = "thinking"; st.hiring = "thinking"; st.gtm = "thinking"; st.legal = "thinking";
      commit(outs, st);

      await wait(REVEAL_STEP_MS);
      outs.finance = combined.finance; st.finance = "done"; commit(outs, st);
      await wait(REVEAL_STEP_MS);
      outs.hiring = combined.hiring; st.hiring = "done"; commit(outs, st);
      await wait(REVEAL_STEP_MS);
      outs.gtm = combined.gtm; st.gtm = "done"; commit(outs, st);
      await wait(REVEAL_STEP_MS);
      outs.legal = combined.legal; st.legal = "done"; commit(outs, st);

      setPhase("ready");
      persist({ founder: compact, richFounder: nextRich, outputs: outs, status: st, phase: "ready", userType: nextUserType });
    } catch (e) {
      console.error("Senate pipeline failed:", e);
      const failedAgent = Object.keys(st).find((k) => st[k] === "thinking");
      if (failedAgent) st[failedAgent] = "failed";
      const detail = e?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : detail?.message || e.message || "Pipeline failed";
      setStatus({ ...st });
      setError(msg);
      setPhase("failed");
      persist({ founder: compact, richFounder: nextRich, outputs: outs, status: st, phase: "failed", userType: nextUserType });
    } finally {
      runningRef.current = false;
    }
  }, [persist, userType]);

  const runBoardroom = useCallback(async (question) => {
    if (!founder || runningRef.current) return;
    runningRef.current = true;
    const current = session.load() || {};
    const nextOuts = { ...(current.outputs || outputs) };
    const nextStatus = { ...(current.status || status), boardroom: "thinking", twin: "pending" };
    setStatus(nextStatus);
    setError(null);
    persist({ ...current, founder, richFounder, outputs: nextOuts, status: nextStatus, phase, userType });
    try {
      const boardroom = await api.boardroom({
        question,
        ceo: nextOuts.ceo,
        finance: nextOuts.finance,
        hiring: nextOuts.hiring,
        gtm: nextOuts.gtm,
        legal: nextOuts.legal,
      });
      const doneOuts = { ...nextOuts, boardroom };
      const doneStatus = { ...nextStatus, boardroom: "done" };
      setOutputs(doneOuts);
      setStatus(doneStatus);
      persist({ ...current, founder, richFounder, outputs: doneOuts, status: doneStatus, phase: "ready", userType });
    } catch (e) {
      const detail = e?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : detail?.message || e.message || "Boardroom failed";
      const failedStatus = { ...nextStatus, boardroom: "failed" };
      setStatus(failedStatus);
      setError(msg);
      persist({ ...current, founder, richFounder, outputs: nextOuts, status: failedStatus, phase: "ready", userType });
    } finally {
      runningRef.current = false;
    }
  }, [founder, richFounder, outputs, status, phase, userType, persist]);

  const runHealth = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    const current = session.load() || {};
    const nextOuts = { ...(current.outputs || outputs) };
    const nextStatus = { ...(current.status || status), health: "thinking" };
    setStatus(nextStatus);
    setError(null);
    persist({ ...current, founder, richFounder, outputs: nextOuts, status: nextStatus, phase, userType });
    try {
      const health = await api.health({
        finance: nextOuts.finance?.score ?? 0,
        hiring: nextOuts.hiring?.score ?? 0,
        market: nextOuts.gtm?.score ?? 0,
        legal: nextOuts.legal?.score ?? 0,
      });
      const doneOuts = { ...nextOuts, health };
      const doneStatus = { ...nextStatus, health: "done" };
      setOutputs(doneOuts);
      setStatus(doneStatus);
      persist({ ...current, founder, richFounder, outputs: doneOuts, status: doneStatus, phase: "ready", userType });
    } catch (e) {
      const detail = e?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : detail?.message || e.message || "Health analysis failed";
      const failedStatus = { ...nextStatus, health: "failed" };
      setStatus(failedStatus);
      setError(msg);
      persist({ ...current, founder, richFounder, outputs: nextOuts, status: failedStatus, phase: "ready", userType });
    } finally {
      runningRef.current = false;
    }
  }, [founder, richFounder, outputs, status, phase, userType, persist]);

  const runDigitalTwin = useCallback(async () => {
    if (!founder || !outputs?.boardroom || runningRef.current) return;
    runningRef.current = true;
    const current = session.load() || {};
    const nextOuts = { ...(current.outputs || outputs) };
    const nextStatus = { ...(current.status || status), twin: "thinking" };
    setStatus(nextStatus);
    setError(null);
    persist({ ...current, founder, richFounder, outputs: nextOuts, status: nextStatus, phase, userType });
    try {
      const twin = await api.digitalTwin({ founder, boardroom: nextOuts.boardroom });
      const doneOuts = { ...nextOuts, twin };
      const doneStatus = { ...nextStatus, twin: "done" };
      setOutputs(doneOuts);
      setStatus(doneStatus);
      persist({ ...current, founder, richFounder, outputs: doneOuts, status: doneStatus, phase: "ready", userType });
    } catch (e) {
      const detail = e?.response?.data?.detail;
      const msg = typeof detail === "string" ? detail : detail?.message || e.message || "Digital Twin simulation failed";
      const failedStatus = { ...nextStatus, twin: "failed" };
      setStatus(failedStatus);
      setError(msg);
      persist({ ...current, founder, richFounder, outputs: nextOuts, status: failedStatus, phase: "ready", userType });
    } finally {
      runningRef.current = false;
    }
  }, [founder, richFounder, outputs, status, phase, userType, persist]);

  const reset = useCallback(() => {
    session.clear();
    setFounder(null);
    setRichFounder(null);
    setOutputs({});
    setStatus(emptyStatus());
    setPhase("idle");
    setError(null);
    setUserTypeState("startup");
  }, []);

  return { founder, richFounder, outputs, status, phase, error, userType, prepareFounderBrief, setUserType, start, runBoardroom, runHealth, runDigitalTwin, reset };
}
