import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Briefcase, Coins, Users, Megaphone, Scale, RefreshCw, FileText, AlertTriangle } from "lucide-react";
import Sidebar, { MobileSidebarTabs } from "@/components/Sidebar";
import HealthRadar from "@/components/HealthRadar";
import { SolidCard, StatusBadge, MetricCard, ThinkingDots, PagePath, LabelCaps, FadeIn } from "@/components/primitives";
import { useSenateSession } from "@/hooks/useSenateSession";
import AISummary from "@/components/AI/AISummary";
import AIExpandable from "@/components/AI/AIExpandable";
import RiskTable from "@/components/AI/RiskTable";
import { formatAIOutput } from "@/utils/aiContent";
import CurrencyDisplay from "@/components/finance/CurrencyDisplay";
import CurrencyBadge from "@/components/finance/CurrencyBadge";
import ExchangeRateChip from "@/components/finance/ExchangeRateChip";

const AGENT_META = {
  startup: {
    ceo: { icon: Briefcase, name: "CEO Agent" },
    finance: { icon: Coins, name: "Finance" },
    hiring: { icon: Users, name: "Hiring" },
    gtm: { icon: Megaphone, name: "GTM / Sales" },
    legal: { icon: Scale, name: "Legal" },
  },
  incubator: {
    ceo: { icon: Briefcase, name: "Startup Evaluation" },
    finance: { icon: Coins, name: "Due Diligence" },
    hiring: { icon: Users, name: "Team Review" },
    gtm: { icon: Megaphone, name: "Market Review" },
    legal: { icon: Scale, name: "Risk Analysis" },
  },
  small_business: {
    ceo: { icon: Briefcase, name: "Business Advisor Agent" },
    finance: { icon: Coins, name: "Financial Advisor Agent" },
    hiring: { icon: Users, name: "Operations Agent" },
    gtm: { icon: Megaphone, name: "Marketing Advisor Agent" },
    legal: { icon: Scale, name: "Growth Advisor Agent" },
  },
};

export default function Dashboard() {
  const { founder, richFounder, outputs, status, phase, error, userType, start, runBoardroom, runHealth, runDigitalTwin } = useSenateSession();
  const [active, setActive] = useState("ceo");
  const role = userType || richFounder?.user_type || founder?.user_type || "startup";
  const agentMeta = AGENT_META[role] || AGENT_META.startup;

  useEffect(() => {
    const order = ["ceo", "finance", "hiring", "gtm", "legal", "boardroom", "health", "twin"];
    const latest = order.filter((k) => status[k] === "done").pop();
    if (latest) setActive(latest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.ceo, status.finance, status.hiring, status.gtm, status.legal, status.boardroom, status.health, status.twin]);

  if (!founder) {
    return (
      <EmptyGate
        title="No brief on record."
        body={role === "small_business" ? "Submit a business brief to convene your advisors." : "Submit a founder brief to convene the senate."}
        cta={role === "small_business" ? { to: "/business", label: "Start Business Brief" } : { to: "/founder", label: "Start Founder Brief" }}
      />
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <Sidebar active={active} onSelect={setActive} status={status} companyName={founder.startup_name} userType={role} />
      <MobileSidebarTabs active={active} onSelect={setActive} userType={role} />

      <main className="md:ml-64 pt-[130px] md:pt-[96px] px-4 md:px-8 pb-16 min-h-screen">
        <div className="max-w-6xl mx-auto w-full">
          {/* Header */}
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <PagePath>/dashboard/{active}</PagePath>
              <h1 className="text-section-mobile md:text-[56px] leading-none font-bold tracking-tighter mt-1">
                {agentMeta[active]?.name || active.charAt(0).toUpperCase() + active.slice(1)}
              </h1>
              <p className="mt-3 text-body-lg text-senate-secondary max-w-2xl">
                {richFounder?.tagline || founder.startup_name} · {richFounder?.industry || richFounder?.business_type || (role === "small_business" ? "Small business" : "Startup")} · {richFounder?.company_stage || richFounder?.market_position || "Operating"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => start(richFounder || founder)} disabled={phase === "running"} data-testid="btn-regenerate" className="btn-outline btn-sm">
                <RefreshCw className={`w-3.5 h-3.5 ${phase === "running" ? "animate-spin" : ""}`} strokeWidth={2} /> Reconvene
              </button>
              <Link to="/report" data-testid="btn-view-report" className={`btn-dark btn-sm ${phase !== "ready" ? "opacity-50 pointer-events-none" : ""}`}>
                <FileText className="w-3.5 h-3.5" strokeWidth={2} /> View Report
              </Link>
            </div>
          </div>

          {error && (
            <FadeIn>
              <div className="mb-6 border-[1.5px] border-senate-danger rounded-card bg-white p-5 shadow-solid flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 mt-0.5 text-senate-danger" strokeWidth={2} />
                <div className="text-sm">
                  <div className="font-bold mb-1 text-senate-text">Pipeline error</div>
                  <div className="text-senate-secondary">{typeof error === "string" ? error : JSON.stringify(error)}</div>
                  <button onClick={() => start(richFounder || founder)} className="mt-2 font-bold underline">Retry</button>
                </div>
              </div>
            </FadeIn>
          )}

          {active === "ceo" && <CEOSection ceo={outputs.ceo} status={status.ceo} founder={founder} />}
          {active === "finance" && <FinanceSection data={outputs.finance} status={status.finance} founder={founder} />}
          {active === "hiring" && <HiringSection data={outputs.hiring} status={status.hiring} />}
          {active === "gtm" && <GTMSection data={outputs.gtm} status={status.gtm} />}
          {active === "legal" && <LegalSection data={outputs.legal} status={status.legal} />}
          {active === "boardroom" && <BoardroomSection data={outputs.boardroom} status={status.boardroom} onConvene={runBoardroom} />}
          {active === "health" && <HealthSection data={outputs.health} status={status.health} onAnalyze={runHealth} />}
          {active === "twin" && <TwinSection founder={founder} outputs={outputs} status={status} onSimulate={runDigitalTwin} />}
        </div>
      </main>
    </motion.div>
  );
}

// ---------- Waiting / status ----------
function WaitingCard({ label, status }) {
  if (status === "done") return null;
  const state = status === "thinking" ? "thinking" : status === "failed" ? "failed" : "queued";
  return (
    <SolidCard testId={`waiting-${label.toLowerCase()}`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <span className="pulse-dot" />
          <LabelCaps>{label} agent · {state}</LabelCaps>
        </div>
        {state === "thinking" && <ThinkingDots />}
      </div>
      <div className="space-y-3">
        <div className="shimmer h-6 w-2/3" />
        <div className="shimmer h-4 w-full" />
        <div className="shimmer h-4 w-4/5" />
        <div className="shimmer h-4 w-3/5" />
        <div className="grid grid-cols-3 gap-4 pt-3">
          {[...Array(3)].map((_, i) => <div key={i} className="shimmer h-24" />)}
        </div>
      </div>
    </SolidCard>
  );
}

function ScoreBig({ score }) {
  return (
    <div className="border-[1.5px] border-senate-border rounded-card p-6 bg-senate-primary shadow-solid inline-flex flex-col items-center min-w-[160px]">
      <LabelCaps className="text-senate-dark">Agent Score</LabelCaps>
      <div className="text-[64px] font-bold tracking-tighter leading-none mt-1 text-senate-dark">{score ?? "—"}</div>
      <span className="text-[11px] font-bold text-senate-dark/70">/ 100</span>
    </div>
  );
}

// ---------- Sections ----------
function CEOSection({ ceo, status, founder }) {
  if (status !== "done") return <WaitingCard label="CEO" status={status} />;
  const ai = formatAIOutput(ceo, { full_analysis: ceo?.startup_summary });
  return (
    <FadeIn>
      <SolidCard testId="section-ceo">
        <div className="flex items-start justify-between mb-6">
          <div>
            <StatusBadge variant="active">Orchestrator</StatusBadge>
            <h2 className="text-3xl font-bold tracking-tight mt-3">Executive Summary</h2>
          </div>
          <StatusBadge>Ready</StatusBadge>
        </div>
        <AISummary title="Executive Summary" summary={ai.medium_summary || ceo?.startup_summary} fullAnalysis={ceo?.full_analysis || ceo?.startup_summary} />
        <div className="mt-8 pt-8 border-t-[1.5px] border-senate-border">
          {(ceo?.ceo_questions || []).length > 0 && (
            <div className="mb-8">
              <LabelCaps className="block mb-4">Questions CEO Wants Answered</LabelCaps>
              <BulletList items={ceo.ceo_questions} prefix="Q" />
            </div>
          )}
          <LabelCaps className="block mb-4">Delegated Tasks</LabelCaps>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { k: "Finance", v: ceo?.finance_task, icon: Coins },
              { k: "Hiring", v: ceo?.hiring_task, icon: Users },
              { k: "GTM", v: ceo?.gtm_task, icon: Megaphone },
              { k: "Legal", v: ceo?.legal_task, icon: Scale },
            ].map((t) => (
              <div key={t.k} className="border-[1.5px] border-senate-border rounded-xl p-4 bg-senate-bg">
                <div className="flex items-center gap-2 mb-2">
                  <t.icon className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <StatusBadge>{t.k}</StatusBadge>
                </div>
                <AIExpandable value={t.v} limit={120} className="text-sm leading-relaxed text-senate-text" />
              </div>
            ))}
          </div>
        </div>
      </SolidCard>
    </FadeIn>
  );
}

function FinanceSection({ data, status, founder }) {
  if (status !== "done") return <WaitingCard label="Finance" status={status} />;
  const ai = formatAIOutput(data, { full_analysis: data?.recommendation, risks: data?.risks });
  const country = founder?.country;
  return (
    <FadeIn>
      <SolidCard testId="section-finance">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <StatusBadge>Specialist</StatusBadge>
            <h2 className="text-3xl font-bold tracking-tight mt-3">Finance Directive</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CurrencyBadge country={country} />
              <ExchangeRateChip country={country} />
            </div>
          </div>
          <ScoreBig score={data?.score} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <FinancialMetricCard label="Burn Rate" value={data?.burn_rate} localValue={data?.monthly_burn_local || data?.burn_rate_local} usdValue={data?.monthly_burn_usd || data?.burn_rate_usd} country={country} dark />
          <MetricCard label="Runway" value={data?.runway} />
          <FinancialMetricCard label="Revenue Projection" value={data?.revenue_projection} localValue={data?.revenue_projection_local} usdValue={data?.revenue_projection_usd} country={country} />
        </div>
        {(data?.recommended_raise_local || data?.recommended_raise_usd) && (
          <div className="mb-8">
            <FinancialMetricCard label="Recommended Raise" localValue={data?.recommended_raise_local} usdValue={data?.recommended_raise_usd} country={country} />
          </div>
        )}
        <LabelCaps className="block mb-3">Recommendation</LabelCaps>
        <AISummary title="Finance Analysis" summary={data?.medium_summary || data?.recommendation} fullAnalysis={data?.full_analysis || data?.recommendation} className="mb-6" />
        <LabelCaps className="block mb-3">Risks</LabelCaps>
        <RiskTable items={ai.risks} riskLevel={ai.risk_level} prefix="R" />
      </SolidCard>
    </FadeIn>
  );
}

function FinancialMetricCard({ label, value, localValue, usdValue, country, dark = false }) {
  const hasDualValue = localValue || usdValue;
  if (!hasDualValue) return <MetricCard label={label} value={value} dark={dark} />;
  return (
    <div className={`border-[1.5px] border-senate-border rounded-card p-6 flex flex-col justify-between h-48 min-h-48 max-h-48 overflow-hidden shadow-solid ${dark ? "bg-senate-dark text-white" : "bg-senate-card text-senate-text"}`}>
      <div className="min-w-0">
        <span className={`text-[10px] font-bold uppercase tracking-widest ${dark ? "text-white/60" : "text-senate-secondary"}`}>{label}</span>
        <CurrencyDisplay localValue={localValue} usdValue={usdValue} value={value} country={country} dark={dark} className="mt-2 text-3xl" />
      </div>
    </div>
  );
}

function HiringSection({ data, status }) {
  if (status !== "done") return <WaitingCard label="Hiring" status={status} />;
  const ai = formatAIOutput(data, { full_analysis: data?.recommendation });
  return (
    <FadeIn>
      <SolidCard testId="section-hiring">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <StatusBadge>Specialist</StatusBadge>
            <h2 className="text-3xl font-bold tracking-tight mt-3">Hiring Directive</h2>
          </div>
          <ScoreBig score={data?.score} />
        </div>
        <LabelCaps className="block mb-3">Priority Roles</LabelCaps>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {(data?.roles || []).map((h, i) => (
            <div key={i} className="border-[1.5px] border-senate-border rounded-xl p-5 bg-senate-bg shadow-solid-sm">
              <div className="flex items-center justify-between mb-3">
                <StatusBadge variant={h.priority?.toLowerCase().includes("high") ? "active" : "default"}>{h.priority}</StatusBadge>
                <LabelCaps>H.0{i + 1}</LabelCaps>
              </div>
              <AIExpandable value={h.title} limit={70} className="text-xl font-bold tracking-tight" />
              <AIExpandable value={`Est. ${h.salary}`} limit={70} className="mt-2 text-sm text-senate-secondary" />
            </div>
          ))}
        </div>
        <LabelCaps className="block mb-3">Recommendation</LabelCaps>
        <AISummary title="Hiring Analysis" summary={data?.medium_summary || data?.recommendation || ai.medium_summary} fullAnalysis={data?.full_analysis || data?.recommendation} />
      </SolidCard>
    </FadeIn>
  );
}

function GTMSection({ data, status }) {
  if (status !== "done") return <WaitingCard label="GTM" status={status} />;
  const ai = formatAIOutput(data, { full_analysis: data?.strategy });
  return (
    <FadeIn>
      <SolidCard testId="section-gtm">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <StatusBadge>Specialist</StatusBadge>
            <h2 className="text-3xl font-bold tracking-tight mt-3">GTM Directive</h2>
          </div>
          <ScoreBig score={data?.score} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <MetricCard label="Target Market" value={data?.target_market} />
          <MetricCard label="Budget" value={data?.budget} dark />
        </div>
        <LabelCaps className="block mb-3">Channels</LabelCaps>
        <div className="flex flex-wrap gap-2 mb-6">
          {(data?.channels || []).map((c, i) => (
            <span key={i} title={c} className="text-sm px-3 py-2 border-[1.5px] border-senate-border rounded-xl bg-senate-bg font-semibold max-w-full truncate">{c}</span>
          ))}
        </div>
        <LabelCaps className="block mb-3">Strategy</LabelCaps>
        <AISummary title="GTM Analysis" summary={data?.medium_summary || data?.strategy || ai.medium_summary} fullAnalysis={data?.full_analysis || data?.strategy} />
      </SolidCard>
    </FadeIn>
  );
}

function LegalSection({ data, status }) {
  if (status !== "done") return <WaitingCard label="Legal" status={status} />;
  const ai = formatAIOutput(data, { risks: data?.risks, full_analysis: data?.risks?.join(" ") });
  return (
    <FadeIn>
      <SolidCard testId="section-legal">
        <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
          <div>
            <StatusBadge>Specialist</StatusBadge>
            <h2 className="text-3xl font-bold tracking-tight mt-3">Legal Directive</h2>
          </div>
          <ScoreBig score={data?.score} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <LabelCaps className="block mb-3">Documents</LabelCaps>
            <BulletList items={data?.documents} prefix="D" />
          </div>
          <div>
            <LabelCaps className="block mb-3">Compliance</LabelCaps>
            <BulletList items={data?.compliance} prefix="C" />
          </div>
        </div>
        <LabelCaps className="block mb-3">Risks</LabelCaps>
        <RiskTable items={ai.risks} riskLevel={ai.risk_level} prefix="R" />
      </SolidCard>
    </FadeIn>
  );
}

function BoardroomSection({ data, status, onConvene }) {
  const [question, setQuestion] = useState(data?.question || "");
  if (status === "thinking") return <WaitingCard label="Boardroom" status={status} />;

  if (status !== "done") {
    const examples = [
      "Should we raise a seed round now?",
      "Should we hire 5 engineers?",
      "Should we pivot to enterprise?",
      "Should we expand internationally?",
      "Should we reduce burn?",
      "Should we launch in the US market?",
    ];
    return (
      <FadeIn>
        <SolidCard testId="section-boardroom-prompt">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
            <div>
              <PagePath>/dashboard/boardroom</PagePath>
              <h1 className="text-section-mobile md:text-[56px] leading-none font-bold tracking-tighter mt-1">Executive Boardroom</h1>
              <p className="mt-3 text-body-lg text-senate-secondary">Ask the Senate a strategic question.</p>
            </div>
            <StatusBadge variant={status === "failed" ? "danger" : "ghost"}>{status === "failed" ? "Retry Required" : "Awaiting Question"}</StatusBadge>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <LabelCaps className="block mb-3">Question Input</LabelCaps>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="input-senate resize-none min-h-[140px]"
                placeholder="Should we raise a seed round now?"
                maxLength={500}
              />
              <button type="button" disabled={!question.trim()} onClick={() => onConvene(question.trim())} className="btn-dark mt-4">
                Convene Senate
              </button>
            </div>
            <div className="lg:col-span-5">
              <div className="border-[1.5px] border-senate-border rounded-xl p-5 bg-senate-bg">
                <LabelCaps className="block mb-4">Examples</LabelCaps>
                <div className="space-y-2">
                  {examples.map((example) => (
                    <button key={example} type="button" onClick={() => setQuestion(example)} className="block w-full text-left text-sm font-semibold border-t-[1.5px] first:border-t-0 border-senate-border/20 py-2 hover:underline">
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </SolidCard>
      </FadeIn>
    );
  }

  const patternFor = (i) => i % 3 === 0 ? "ml-0" : i % 3 === 1 ? "md:ml-8" : "md:ml-16";
  const isDark = (i) => i % 3 === 1;

  return (
    <FadeIn>
      <div className="flex justify-between items-end mb-8">
        <div>
          <PagePath>/dashboard/boardroom</PagePath>
          <h1 className="text-section-mobile md:text-[56px] leading-none font-bold tracking-tighter mt-1">Executive Senate</h1>
          <p className="mt-3 text-body-lg text-senate-secondary">{data?.question}</p>
        </div>
        <StatusBadge variant="active">Live Debate</StatusBadge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="section-boardroom">
        <div className="col-span-1 lg:col-span-8 space-y-6">
          {(data?.debate || []).map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05, duration: 0.35 }}
              className={patternFor(i)}
              data-testid={`debate-msg-${i}`}
            >
              <div className={isDark(i) ? "senate-card-dark" : "senate-card"}>
                <div className="flex justify-between items-center mb-4">
                  <LabelCaps className={isDark(i) ? "text-white/60" : ""}>{m.agent}</LabelCaps>
                  <StatusBadge variant={isDark(i) ? "dark" : (i % 4 === 0 ? "active" : "default")}>
                    {i === 0 ? "Opens" : i === (data.debate.length - 1) ? "Resolves" : (i % 2 === 0 ? "Supports" : "Challenges")}
                  </StatusBadge>
                </div>
                <AIExpandable value={m.message} limit={220} className={`text-body-lg leading-relaxed ${isDark(i) ? "text-white/90" : "text-senate-text"}`} />
              </div>
            </motion.div>
          ))}
        </div>

        <div className="col-span-1 lg:col-span-4">
          <div className="senate-card sticky top-28" style={{ boxShadow: "4px 4px 0px 0px var(--color-primary)" }}>
            <LabelCaps className="block mb-6">Consensus Directive</LabelCaps>
            <AISummary title="Consensus Directive" summary={data?.consensus} fullAnalysis={data?.consensus} className="mb-6" />
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="border-[1.5px] border-senate-border rounded-xl p-3 bg-senate-bg">
                <LabelCaps>Confidence</LabelCaps>
                <div className="mt-1 text-2xl font-bold">{data?.confidence ?? 0}</div>
              </div>
              <div className="border-[1.5px] border-senate-border rounded-xl p-3 bg-senate-bg">
                <LabelCaps>Risk Score</LabelCaps>
                <div className="mt-1 text-2xl font-bold">{data?.risk_score ?? 0}</div>
              </div>
            </div>
            <div className="p-4 bg-senate-primary border-[1.5px] border-senate-border rounded-xl mb-4">
              <LabelCaps className="block mb-2">Recommended Action</LabelCaps>
              <AIExpandable value={`"${data?.recommended_action || data?.decision}"`} limit={120} className="text-lg font-bold text-senate-dark leading-tight" />
            </div>
            <Link to="/report" className="btn-dark w-full">Authorize & View Memo</Link>
          </div>
        </div>
      </div>
    </FadeIn>
  );
}

function HealthSection({ data, status, onAnalyze }) {
  if (status === "thinking") return <WaitingCard label="Health" status={status} />;
  if (status !== "done") {
    return (
      <FadeIn>
        <SolidCard testId="section-health-prompt">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <StatusBadge variant={status === "failed" ? "danger" : "ghost"}>{status === "failed" ? "Retry Required" : "Lazy Module"}</StatusBadge>
              <h2 className="text-3xl font-bold tracking-tight mt-3">Company Health</h2>
              <p className="mt-3 text-body-lg text-senate-secondary max-w-2xl">Run the executive health diagnostic when you need the board to recalculate burn, market, team, product, and growth health.</p>
            </div>
            <button type="button" onClick={onAnalyze} className="btn-dark">Analyze Company Health</button>
          </div>
        </SolidCard>
      </FadeIn>
    );
  }
  const overall = data?.overall ?? 0;
  const grade = overall >= 85 ? "A" : overall >= 70 ? "B" : overall >= 55 ? "C" : overall >= 40 ? "D" : "F";
  const dimensions = [
    ["burn_health", "Burn"],
    ["market_health", "Market"],
    ["team_health", "Team"],
    ["product_health", "Product"],
    ["growth_health", "Growth"],
  ];
  return (
    <FadeIn>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="section-health">
        <div className="col-span-1 lg:col-span-5">
          <SolidCard>
            <StatusBadge>Diagnostic</StatusBadge>
            <div className="mt-6 flex items-end gap-3">
              <span className="font-bold tracking-tighter text-[96px] leading-none" data-testid="health-score-count">{overall}</span>
              <span className="text-2xl text-senate-secondary pb-2 font-bold">/ 100</span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <StatusBadge variant="active">Grade {grade}</StatusBadge>
              <LabelCaps>Composite Index</LabelCaps>
            </div>
            <div className="mt-8 pt-6 border-t-[1.5px] border-senate-border grid grid-cols-2 gap-4">
              {dimensions.map(([k, label]) => (
                <div key={k} className="border-[1.5px] border-senate-border rounded-xl p-3">
                  <LabelCaps>{label}</LabelCaps>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-bold tracking-tight">{data?.[k]}</span>
                    <span className="text-xs text-senate-secondary">/100</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-senate-border/10 rounded-full overflow-hidden">
                    <div className="h-full bg-senate-primary" style={{ width: `${data?.[k]}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </SolidCard>
        </div>
        <div className="col-span-1 lg:col-span-7">
          <SolidCard>
            <div className="flex items-center justify-between mb-2">
              <LabelCaps>Four-Dimension Diagnostic</LabelCaps>
              <LabelCaps>0 — 100</LabelCaps>
            </div>
            <HealthRadar finance={data?.finance} hiring={data?.hiring} market={data?.market} legal={data?.legal} />
          </SolidCard>
        </div>
      </div>
    </FadeIn>
  );
}

function TwinSection({ founder, outputs, status, onSimulate }) {
  if (!outputs?.boardroom) {
    return (
      <FadeIn>
        <SolidCard>
          <StatusBadge variant="ghost">Awaiting Senate Verdict</StatusBadge>
          <h2 className="text-3xl font-bold tracking-tight mt-3">Digital Twin Simulator</h2>
          <p className="mt-3 text-body-lg text-senate-secondary max-w-2xl">Convene the Executive Boardroom first. The Digital Twin simulates the Senate recommendation after a verdict exists.</p>
        </SolidCard>
      </FadeIn>
    );
  }

  if (status.twin === "thinking") return <WaitingCard label="Digital Twin" status={status.twin} />;

  if (status.twin !== "done") {
    return (
      <FadeIn>
        <SolidCard testId="section-twin-prompt">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <StatusBadge variant={status.twin === "failed" ? "danger" : "ghost"}>{status.twin === "failed" ? "Retry Required" : "Simulation Ready"}</StatusBadge>
              <h2 className="text-3xl font-bold tracking-tight mt-3">Digital Twin Simulator</h2>
              <p className="mt-3 text-body-lg text-senate-secondary max-w-2xl">Simulate the Senate recommendation across 6, 12, and 24 months before committing the company to the decision.</p>
            </div>
            <button type="button" onClick={onSimulate} className="btn-dark">Simulate Decision</button>
          </div>
          <div className="mt-6 p-4 bg-senate-primary border-[1.5px] border-senate-border rounded-xl">
            <LabelCaps className="block mb-2">Senate Recommendation</LabelCaps>
            <AIExpandable value={outputs.boardroom?.recommended_action || outputs.boardroom?.decision} limit={160} className="text-lg font-bold text-senate-dark leading-tight" />
          </div>
        </SolidCard>
      </FadeIn>
    );
  }

  const twin = outputs.twin;
  const verdictLabel = {
    GOOD_DECISION: "YES",
    STRONG_DECISION: "YES",
    HIGH_RISK: "NO",
    BAD_DECISION: "NO",
  }[twin?.verdict] || "NO";

  return (
    <FadeIn>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <LabelCaps>AI Decision Simulation Engine</LabelCaps>
          <h2 className="text-2xl font-bold tracking-tight mt-1">Digital Twin</h2>
          <p className="text-sm text-senate-secondary mt-1">{twin?.decision}</p>
        </div>
        <StatusBadge variant="active">{twin?.verdict?.replaceAll("_", " ")}</StatusBadge>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <div className="senate-card">
            <LabelCaps className="block mb-6">Simulation Timeline</LabelCaps>
            <div className="space-y-4">
              {(twin?.simulation || []).map((step) => (
                <div key={`${step.month}-${step.event}`} className="grid grid-cols-[92px_1fr] gap-4 border-t-[1.5px] first:border-t-0 border-senate-border/20 pt-4 first:pt-0">
                  <StatusBadge>Month {step.month}</StatusBadge>
                  <AIExpandable value={step.event} limit={180} className="text-sm leading-relaxed text-senate-text" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="senate-card bg-senate-primary">
            <LabelCaps className="text-senate-dark">Would SENATE make this decision?</LabelCaps>
            <div className="mt-3 text-[64px] font-bold leading-none text-senate-dark">{verdictLabel}</div>
            <div className="mt-2 text-sm font-bold text-senate-dark/70">Confidence: {twin?.success_probability ?? 0}/100</div>
          </div>
          <div className="senate-card">
            <LabelCaps className="block mb-3">Outcome Forecast</LabelCaps>
            <div className="space-y-3 text-sm">
              <RowLine label="Success" value={`${twin?.success_probability ?? 0}%`} />
              <RowLine label="Risk" value={`${twin?.risk_probability ?? 0}%`} />
              <RowLine label="Revenue" value={twin?.expected_revenue} />
              <RowLine label="Runway" value={twin?.expected_runway} />
            </div>
          </div>
          <div className="senate-card-dark">
            <LabelCaps className="block mb-3 text-white/60">Explanation</LabelCaps>
            <AIExpandable value={twin?.explanation} limit={220} className="text-white/90 text-sm leading-relaxed" />
          </div>
        </div>
      </div>
    </FadeIn>
  );
}

function RowLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t-[1.5px] first:border-t-0 border-senate-border/20 pt-3 first:pt-0">
      <LabelCaps>{label}</LabelCaps>
      <span className="font-bold text-right truncate">{value || "—"}</span>
    </div>
  );
}

// ---------- Helpers ----------
function BulletList({ items = [], prefix = "N" }) {
  return (
    <ul className="space-y-2">
      {items.map((r, i) => (
        <li key={i} className="grid grid-cols-[46px_1fr] gap-4 border-t-[1.5px] border-senate-border/20 pt-3">
          <LabelCaps className="pt-0.5">{prefix}.0{i + 1}</LabelCaps>
          <AIExpandable value={r} limit={120} className="text-sm leading-relaxed text-senate-text" />
        </li>
      ))}
    </ul>
  );
}

function EmptyGate({ title, body, cta }) {
  return (
    <div className="max-w-md mx-auto pt-[140px] px-6 pb-16 text-center">
      <SolidCard>
        <StatusBadge className="mx-auto">Empty State</StatusBadge>
        <h2 className="text-3xl font-bold tracking-tight mt-4">{title}</h2>
        <p className="mt-3 text-senate-secondary">{body}</p>
        <div className="mt-8"><Link to={cta.to} data-testid="empty-cta" className="btn-primary">{cta.label}</Link></div>
      </SolidCard>
    </div>
  );
}
