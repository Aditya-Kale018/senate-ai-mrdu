import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Printer, FileDown, ArrowUpRight, Rocket } from "lucide-react";
import { SolidCard, StatusBadge, LabelCaps, FadeIn, MetricCard, PagePath } from "@/components/primitives";
import HealthRadar from "@/components/HealthRadar";
import { useSenateSession } from "@/hooks/useSenateSession";
import SourcesDrawer from "@/components/SourcesDrawer";
import AssessorPanelSection from "@/components/AssessorPanelSection";
import AISummary from "@/components/AI/AISummary";
import AIExpandable from "@/components/AI/AIExpandable";
import RiskTable from "@/components/AI/RiskTable";
import { formatAIOutput } from "@/utils/aiContent";
import CurrencyDisplay from "@/components/finance/CurrencyDisplay";
import CurrencyBadge from "@/components/finance/CurrencyBadge";
import ExchangeRateChip from "@/components/finance/ExchangeRateChip";

const sectionMap = [
  { id: "summary", label: "Executive Summary" },
  { id: "finance", label: "Finance" },
  { id: "hiring", label: "Hiring" },
  { id: "gtm", label: "GTM" },
  { id: "legal", label: "Legal" },
  { id: "boardroom", label: "Boardroom" },
  { id: "health", label: "Health" },
  { id: "action", label: "Action Plan" },
  { id: "panel", label: "Assessor Panel" },
];

export default function Report() {
  const { founder, richFounder, outputs, phase } = useSenateSession();
  const { ceo, finance, hiring, gtm, legal, boardroom, health, panel } = outputs || {};
  const [asyncPanel, setAsyncPanel] = useState(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelError, setPanelError] = useState(null);
  const panelFetchedRef = useRef(false);

  const fetchPanel = useCallback(async () => {
    if (!founder || panel) return;
    setPanelLoading(true);
    setPanelError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    try {
      const baseUrl = process.env.REACT_APP_BACKEND_URL || "";
      const res = await fetch(`${baseUrl}/api/panel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ founder }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Panel request failed (${res.status})`);
      const data = await res.json();
      setAsyncPanel(data);
    } catch (err) {
      setPanelError(err?.message || "Panel unavailable");
    } finally {
      clearTimeout(timer);
      setPanelLoading(false);
    }
  }, [founder, panel]);

  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => {
    if (phase !== "ready" || panel || panelFetchedRef.current) return;
    panelFetchedRef.current = true;
    fetchPanel();
  }, [phase, panel, fetchPanel]);

  if (!founder) {
    return <EmptyGate title="No report on record." body="Convene the senate to generate one." cta={{ to: "/founder", label: "Deploy Senate" }} />;
  }
  if (phase !== "ready") {
    return <EmptyGate title="Report not ready." body="The senate is still in session. Return to the dashboard to watch." cta={{ to: "/dashboard", label: "Open Dashboard" }} />;
  }

  const financeAI = formatAIOutput(finance, { full_analysis: finance?.recommendation, risks: finance?.risks });
  const legalAI = formatAIOutput(legal, { risks: legal?.risks });

  const actionPlan = [
    finance?.recommendation, hiring?.recommendation, gtm?.strategy, legal?.risks?.[0], boardroom?.decision,
  ].filter(Boolean);

  return (
    <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="pt-[100px] pb-24 px-4 md:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Cover */}
        <div className="border-[1.5px] border-senate-border rounded-card overflow-hidden shadow-solid-lg">
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="col-span-12 md:col-span-8 p-8 md:p-12 bg-senate-card border-b md:border-b-0 md:border-r-[1.5px] border-senate-border">
              <StatusBadge>Executive Report · Confidential</StatusBadge>
              <h1 className="text-hero-mobile md:text-hero font-bold text-senate-text mt-6 leading-[1.05] tracking-[-0.04em]">
                {founder.startup_name}
              </h1>
              <p className="mt-4 text-body-lg text-senate-secondary max-w-xl overflow-hidden" style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>{richFounder?.tagline || founder.idea?.slice(0, 200)}</p>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <StatusBadge variant="dark">{founder.funding}</StatusBadge>
                {richFounder?.industry && <StatusBadge>{richFounder.industry}</StatusBadge>}
                {richFounder?.company_stage && <StatusBadge>{richFounder.company_stage}</StatusBadge>}
                <StatusBadge variant="active">Health {health?.overall} / 100</StatusBadge>
              </div>
            </div>
            <div className="col-span-12 md:col-span-4 p-8 bg-senate-dark text-white">
              <LabelCaps className="text-white/60">Prepared By</LabelCaps>
              <div className="flex items-center gap-2 mt-2 mb-6">
                <div className="w-5 h-5 bg-senate-primary border-[1.5px] border-senate-border" />
                <span className="text-lg font-bold tracking-tighter">SENATEAI</span>
              </div>
              <div className="space-y-3 text-[13px]">
                <Row k="Report ID" v={(founder.startup_name || "SNT").toUpperCase().slice(0, 3) + "-" + Date.now().toString(36).toUpperCase().slice(-6)} />
                <Row k="Session Date" v={new Date().toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })} />
                <Row k="Session Type" v="Executive Boardroom" />
                <Row k="Reasoning" v="Gemini 2.5" />
              </div>
              <div className="mt-8 flex gap-2 no-print">
                <button onClick={() => window.print()} data-testid="btn-print-report" className="btn-primary btn-sm">
                  <Printer className="w-3.5 h-3.5" strokeWidth={2.5} /> Print
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob([JSON.stringify({ founder, richFounder, outputs }, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url; a.download = `${founder.startup_name}-senate-report.json`; a.click();
                    URL.revokeObjectURL(url);
                  }}
                  data-testid="btn-export-json"
                  className="btn-outline btn-sm text-white border-white/20 hover:bg-white/10"
                >
                  <FileDown className="w-3.5 h-3.5" strokeWidth={2.5} /> Export
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* TOC */}
        <FadeIn>
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3">
            {sectionMap.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} data-testid={`toc-${s.id}`}
                className="border-[1.5px] border-senate-border rounded-xl p-4 bg-senate-card hover:bg-senate-bg transition-colors shadow-solid-sm">
                <div className="flex items-center justify-between">
                  <LabelCaps>{String(i + 1).padStart(2, "0")}</LabelCaps>
                  <ArrowUpRight className="w-3.5 h-3.5 text-senate-secondary" />
                </div>
                <div className="mt-2 font-bold text-sm">{s.label}</div>
              </a>
            ))}
          </div>
        </FadeIn>

        <ReportSection id="summary" n="01" title="Executive Summary">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-8">
              <AISummary title="Executive Summary" summary={ceo?.medium_summary || ceo?.startup_summary} fullAnalysis={ceo?.full_analysis || ceo?.startup_summary} />
            </div>
            <div className="md:col-span-4">
              <div className="senate-card shadow-solid-primary" style={{ padding: 20 }}>
                <LabelCaps>Executive Decision</LabelCaps>
                <AIExpandable value={`"${boardroom?.decision}"`} limit={120} className="mt-3 text-xl font-bold leading-snug" />
              </div>
            </div>
          </div>
        </ReportSection>

        <ReportSection id="finance" n="02" title="Finance" score={finance?.score}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <CurrencyBadge country={founder?.country} />
            <ExchangeRateChip country={founder?.country} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <FinancialMetricCard label="Burn Rate" value={finance?.burn_rate} localValue={finance?.monthly_burn_local || finance?.burn_rate_local} usdValue={finance?.monthly_burn_usd || finance?.burn_rate_usd} country={founder?.country} dark />
            <MetricCard label="Runway" value={finance?.runway} />
            <FinancialMetricCard label="Revenue Projection" value={finance?.revenue_projection} localValue={finance?.revenue_projection_local} usdValue={finance?.revenue_projection_usd} country={founder?.country} />
          </div>
          {(finance?.recommended_raise_local || finance?.recommended_raise_usd) && (
            <div className="mb-6 max-w-sm">
              <FinancialMetricCard label="Recommended Raise" localValue={finance?.recommended_raise_local} usdValue={finance?.recommended_raise_usd} country={founder?.country} />
            </div>
          )}
          <LabelCaps className="block mb-3">Recommendation</LabelCaps>
          <AISummary title="Finance Analysis" summary={finance?.medium_summary || finance?.recommendation} fullAnalysis={finance?.full_analysis || finance?.recommendation} className="mb-6" />
          <LabelCaps className="block mb-3">Risks</LabelCaps>
          <RiskTable items={financeAI.risks} riskLevel={financeAI.risk_level} prefix="R" />
        </ReportSection>

        <ReportSection id="hiring" n="03" title="Hiring" score={hiring?.score}>
          <LabelCaps className="block mb-3">Priority Roles</LabelCaps>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(hiring?.roles || []).map((h, i) => (
              <div key={i} className="senate-card">
                <StatusBadge variant={h.priority?.toLowerCase().includes("high") ? "active" : "default"}>{h.priority}</StatusBadge>
                <AIExpandable value={h.title} limit={70} className="mt-3 text-xl font-bold tracking-tight" />
                <AIExpandable value={`Est. ${h.salary}`} limit={70} className="mt-1 text-sm text-senate-secondary" />
              </div>
            ))}
          </div>
          <LabelCaps className="block mt-8 mb-3">Recommendation</LabelCaps>
          <AISummary title="Hiring Analysis" summary={hiring?.medium_summary || hiring?.recommendation} fullAnalysis={hiring?.full_analysis || hiring?.recommendation} />
        </ReportSection>

        <ReportSection id="gtm" n="04" title="Go-to-Market" score={gtm?.score}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <MetricCard label="Target Market" value={gtm?.target_market} />
            <MetricCard label="Budget" value={gtm?.budget} dark />
          </div>
          <LabelCaps className="block mb-3">Channels</LabelCaps>
          <div className="flex flex-wrap gap-2 mb-6">
            {(gtm?.channels || []).map((c, i) => (
              <span key={i} title={c} className="text-sm px-3 py-2 border-[1.5px] border-senate-border rounded-xl bg-senate-card font-semibold max-w-full truncate">{c}</span>
            ))}
          </div>
          <LabelCaps className="block mb-3">Strategy</LabelCaps>
          <AISummary title="GTM Analysis" summary={gtm?.medium_summary || gtm?.strategy} fullAnalysis={gtm?.full_analysis || gtm?.strategy} />
        </ReportSection>

        <ReportSection id="legal" n="05" title="Legal" score={legal?.score}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div><LabelCaps className="block mb-3">Documents</LabelCaps><ReportList items={legal?.documents} prefix="D" /></div>
            <div><LabelCaps className="block mb-3">Compliance</LabelCaps><ReportList items={legal?.compliance} prefix="C" /></div>
          </div>
          <LabelCaps className="block mb-3">Risks</LabelCaps>
          <RiskTable items={legalAI.risks} riskLevel={legalAI.risk_level} prefix="R" />
          <SourcesDrawer citations={legal?.citations} />
        </ReportSection>

        <ReportSection id="boardroom" n="06" title="Boardroom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              {(boardroom?.debate || []).map((m, i) => (
                <div key={i} className={i % 2 === 1 ? "senate-card-dark" : "senate-card"}>
                  <div className="flex justify-between items-center mb-3">
                    <LabelCaps className={i % 2 === 1 ? "text-white/60" : ""}>{m.agent}</LabelCaps>
                    <StatusBadge variant={i % 2 === 1 ? "dark" : "default"}>{i === 0 ? "Opens" : i === (boardroom.debate.length - 1) ? "Resolves" : (i % 2 === 0 ? "Supports" : "Challenges")}</StatusBadge>
                  </div>
                  <AIExpandable value={m.message} limit={220} className={i % 2 === 1 ? "text-white/90" : "text-senate-text"} />
                </div>
              ))}
            </div>
            <div className="lg:col-span-5 space-y-4">
              <div className="senate-card">
                <LabelCaps className="block mb-3">Consensus</LabelCaps>
                <AISummary title="Consensus" summary={boardroom?.consensus} fullAnalysis={boardroom?.consensus} />
              </div>
              <div className="senate-card shadow-solid-primary bg-senate-primary">
                <LabelCaps className="text-senate-dark">Executive Decision</LabelCaps>
                <AIExpandable value={`"${boardroom?.decision}"`} limit={120} className="mt-3 text-xl font-bold text-senate-dark leading-snug" />
              </div>
            </div>
          </div>
        </ReportSection>

        <ReportSection id="health" n="07" title="Health Diagnostic">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <div className="senate-card">
                <LabelCaps>Overall Score</LabelCaps>
                <div className="text-[80px] font-bold tracking-tighter leading-none mt-2">
                  {health?.overall}<span className="text-2xl text-senate-secondary"> / 100</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {["finance", "hiring", "market", "legal"].map((k) => (
                    <div key={k} className="border-[1.5px] border-senate-border rounded-xl p-3">
                      <LabelCaps>{k}</LabelCaps>
                      <div className="mt-1 text-2xl font-bold">{health?.[k]}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="senate-card">
                <HealthRadar finance={health?.finance} hiring={health?.hiring} market={health?.market} legal={health?.legal} />
              </div>
            </div>
          </div>
        </ReportSection>

        <ReportSection id="action" n="08" title="Action Plan">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {actionPlan.map((a, i) => (
              <div key={i} className="senate-card">
                <div className="flex items-center justify-between mb-3">
                  <LabelCaps>Action {String(i + 1).padStart(2, "0")}</LabelCaps>
                  <span className="w-2 h-2 rounded-full bg-senate-primary border-[1.5px] border-senate-border" />
                </div>
                <AIExpandable value={a} limit={160} className="text-body-lg leading-relaxed" />
              </div>
            ))}
          </div>
        </ReportSection>

        <AssessorPanelSection
          panel={panel || asyncPanel}
          loading={panelLoading}
          error={panelError}
          onRetry={fetchPanel}
        />

        <div className="mt-16 border-[1.5px] border-senate-border rounded-card bg-senate-primary p-10 md:p-14 text-center shadow-solid-lg">
          <LabelCaps>End of Report</LabelCaps>
          <h3 className="mt-4 text-section-mobile md:text-4xl font-bold tracking-tight text-senate-dark leading-tight overflow-hidden" style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>"{boardroom?.decision}"</h3>
          <p className="mt-3 text-senate-dark/80 text-sm font-semibold">— The senate is adjourned.</p>
          <div className="mt-8 no-print">
            <Link to="/founder" className="btn-dark"><Rocket className="w-4 h-4" strokeWidth={2.5} /> Convene Another Session</Link>
          </div>
        </div>
      </div>
    </motion.main>
  );
}

function ReportSection({ id, n, title, score, children }) {
  return (
    <FadeIn>
      <section id={id} className="mt-16 border-t-[1.5px] border-senate-border pt-12">
        <div className="flex items-baseline justify-between mb-8">
          <div className="flex items-baseline gap-4">
            <PagePath>§ {n}</PagePath>
            <h2 className="text-section-mobile md:text-4xl font-bold tracking-tight">{title}</h2>
          </div>
          {typeof score === "number" && <StatusBadge variant="active">Score {score}</StatusBadge>}
        </div>
        {children}
      </section>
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
function ReportList({ items = [], prefix = "N" }) {
  return (
    <ul className="space-y-2">
      {items.map((r, i) => (
        <li key={i} className="grid grid-cols-[50px_1fr] gap-4 border-t-[1.5px] border-senate-border/20 pt-3">
          <LabelCaps className="pt-0.5">{prefix}.0{i + 1}</LabelCaps>
          <AIExpandable value={r} limit={120} className="text-sm leading-relaxed" />
        </li>
      ))}
    </ul>
  );
}
function Row({ k, v }) {
  return (
    <div className="flex items-center justify-between">
      <LabelCaps className="text-white/60">{k}</LabelCaps>
      <span className="text-white text-[12px] font-mono">{v}</span>
    </div>
  );
}
function EmptyGate({ title, body, cta }) {
  return (
    <div className="max-w-md mx-auto pt-[140px] px-6 pb-16 text-center">
      <SolidCard>
        <StatusBadge className="mx-auto">Report</StatusBadge>
        <h2 className="text-3xl font-bold tracking-tight mt-4">{title}</h2>
        <p className="mt-3 text-senate-secondary">{body}</p>
        <div className="mt-8"><Link to={cta.to} data-testid="report-empty-cta" className="btn-primary">{cta.label}</Link></div>
      </SolidCard>
    </div>
  );
}
