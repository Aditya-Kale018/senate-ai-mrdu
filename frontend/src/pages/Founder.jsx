import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Lock, Rocket } from "lucide-react";
import { SectionTitle, StatusBadge, LabelCaps } from "@/components/primitives";
import { useSenateSession } from "@/hooks/useSenateSession";

const industries = [
  "Artificial Intelligence", "Financial Technology", "Healthcare & Biotech",
  "Enterprise SaaS", "Consumer Internet", "Deep Tech / Hardware",
  "Climate & Energy", "Marketplaces", "Developer Tools", "Other",
];

const stages = ["Idea Stage", "MVP", "Pre Revenue", "Revenue Generating", "Growth Stage", "Scale Up"];
const fundings = ["Bootstrapped", "Friends & Family", "Angel", "Seed", "Series A", "Series B+"];
const decisionModes = ["Alone", "Co-founder", "Advisors", "Investors", "Team"];
const areasOfHelpOptions = ["Revenue", "Fundraising", "Hiring", "Marketing", "Product", "Operations"];

const steps = [
  { id: "profile", label: "Startup Profile", n: "01" },
  { id: "snapshot", label: "Business Snapshot", n: "02" },
  { id: "priorities", label: "Strategic Priorities", n: "03" },
];

const empty = {
  // Profile
  startup_name: "", industry: "", company_stage: "MVP", country: "", founder_count: 1, startup_description: "",
  // Snapshot
  funding_type: "Bootstrapped", monthly_revenue: "", monthly_burn: "", runway: "", team_size: 1,
  // Priorities
  primary_goal: "", biggest_challenge: "", timeline: "", decision_style: "Alone", areas_of_help: [],
};

export default function Founder() {
  const nav = useNavigate();
  const { prepareFounderBrief } = useSenateSession();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(empty);
  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  const validation = useMemo(() => {
    const err = {};
    if (step === 0) {
      if (!form.startup_name.trim()) err.startup_name = "Required";
      if (!form.industry) err.industry = "Select an industry";
      if (!form.company_stage) err.company_stage = "Select a stage";
      if (!form.country.trim()) err.country = "Required";
      if (!form.founder_count || form.founder_count < 1) err.founder_count = "At least 1";
      if (!form.startup_description.trim() || form.startup_description.trim().length < 20) err.startup_description = "At least 20 characters";
    }
    if (step === 1) {
      if (!form.funding_type) err.funding_type = "Select funding type";
      if (!form.runway.trim()) err.runway = "Required";
      if (!form.team_size || form.team_size < 1) err.team_size = "At least 1";
    }
    if (step === 2) {
      if (!form.primary_goal.trim() || form.primary_goal.length < 10) err.primary_goal = "At least 10 characters";
      if (!form.biggest_challenge.trim()) err.biggest_challenge = "Required";
      if (!form.timeline.trim()) err.timeline = "Required";
      if (!form.areas_of_help.length) err.areas_of_help = "Select at least one area";
    }
    return err;
  }, [step, form]);

  const completion = useMemo(() => {
    const fields = [
      "startup_name", "industry", "company_stage", "country", "founder_count", "startup_description",
      "funding_type", "monthly_revenue", "monthly_burn", "runway", "team_size",
      "primary_goal", "biggest_challenge", "timeline", "decision_style"
    ];
    let filled = fields.reduce((count, key) => count + (form[key] ? 1 : 0), 0);
    if (form.areas_of_help.length) filled++;
    return Math.min(100, Math.round((filled / (fields.length + 1)) * 100));
  }, [form]);

  const canProceed = Object.keys(validation).length === 0;

  const submit = async () => {
    if (!canProceed) { toast.error("Complete required fields."); return; }
    setSubmitting(true);
    try {
      toast.success("Brief accepted. Choose your operating mode.");
      prepareFounderBrief(form);
      nav("/roles");
    } catch (e) {
      console.error(e);
      toast.error("Failed to start the senate.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      className="pt-[100px] pb-24 px-4 md:px-16 flex justify-center bg-senate-bg min-h-screen"
    >
      <div className="w-full max-w-5xl mt-6 md:mt-12">
        <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <SectionTitle subtitle="Founder Brief" title="Initialize Senate" description="Configure the parameters for your autonomous advisory board. Precision in input yields clarity in strategy." />
          </div>
          <div className="senate-card-dark p-4 min-w-[240px]">
            <LabelCaps className="text-white/60">Completion</LabelCaps>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums">{completion}%</span>
              <span className="text-xs text-white/60">of key fields</span>
            </div>
            <div className="mt-3 w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-senate-primary border-r-[1.5px] border-senate-border transition-all" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-8 grid grid-cols-3 gap-3">
          {steps.map((s, i) => {
            const state = i < step ? "done" : i === step ? "active" : "pending";
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(i)}
                data-testid={`step-${s.id}`}
                className={`text-left border-[1.5px] border-senate-border rounded-xl p-3 transition-all ${
                  state === "active" ? "bg-senate-primary shadow-solid-sm" : state === "done" ? "bg-senate-card" : "bg-senate-bg opacity-60"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-md border-[1.5px] border-senate-border flex items-center justify-center text-[11px] font-bold ${state === "done" ? "bg-senate-primary" : state === "active" ? "bg-white" : "bg-senate-bg"}`}>
                    {state === "done" ? <Check className="w-3 h-3" /> : s.n}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-widest">{s.label}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Card */}
        <div className="senate-card">
          <div className="flex justify-between items-start mb-6 border-b-[1.5px] border-senate-border pb-6">
            <h3 className="text-2xl font-bold tracking-tight">{steps[step].label}</h3>
            <StatusBadge variant="active">Section {steps[step].n}</StatusBadge>
          </div>

          {/* STEP 1 — Startup Profile */}
          {step === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FieldText label="Startup Name" testId="input-startup-name" value={form.startup_name} onChange={(v) => set("startup_name", v)} placeholder="e.g. Sequel Ledger" required error={validation.startup_name} />
              <FieldText label="Country" testId="input-country" value={form.country} onChange={(v) => set("country", v)} placeholder="e.g. United States" required error={validation.country} />
              <div className="md:col-span-2">
                <FieldTextarea label="Startup Description" testId="input-idea" value={form.startup_description} onChange={(v) => set("startup_description", v)} placeholder="Describe the company stage, product focus, customer problem, and solution..." rows={3} required error={validation.startup_description} max={1200} />
              </div>
              <FieldSelect label="Industry" testId="input-industry" value={form.industry} onChange={(v) => set("industry", v)} options={industries} required error={validation.industry} />
              <FieldNumber label="Founder Count" testId="input-founder-count" value={form.founder_count} onChange={(v) => set("founder_count", v)} min={1} required error={validation.founder_count} />
              <div>
                <LabelCaps className="block mb-2">Company Stage *</LabelCaps>
                <div className="grid grid-cols-2 gap-3" data-testid="stage-picker">
                  {stages.map((s) => (
                    <RadioPill key={s} testId={`stage-${s.toLowerCase().replace(/\s+/g, "-")}`} label={s} active={form.company_stage === s} onClick={() => set("company_stage", s)} />
                  ))}
                </div>
                {validation.company_stage && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{validation.company_stage}</p>}
              </div>
            </div>
          )}

          {/* STEP 2 — Business Snapshot */}
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <LabelCaps className="block mb-3">Capitalization Phase *</LabelCaps>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3" data-testid="funding-picker">
                  {fundings.map((f) => (
                    <RadioPill key={f} testId={`funding-${f.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} label={f} active={form.funding_type === f} onClick={() => set("funding_type", f)} />
                  ))}
                </div>
                {validation.funding_type && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{validation.funding_type}</p>}
              </div>
              <FieldText label="Monthly Revenue" testId="input-monthly-revenue" value={form.monthly_revenue} onChange={(v) => set("monthly_revenue", v)} placeholder="$25,000 or pre-revenue" />
              <FieldText label="Monthly Burn" testId="input-monthly-burn" value={form.monthly_burn} onChange={(v) => set("monthly_burn", v)} placeholder="$95,000 or $0" />
              <FieldText label="Runway" testId="input-runway" value={form.runway} onChange={(v) => set("runway", v)} placeholder="9 months" required error={validation.runway} />
              <FieldNumber label="Team Size" testId="input-team-size" value={form.team_size} onChange={(v) => set("team_size", v)} min={1} max={500} required error={validation.team_size} />
            </div>
          )}

          {/* STEP 3 — Strategic Priorities */}
          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2"><FieldTextarea label="Primary Goal" testId="input-primary-goal" value={form.primary_goal} onChange={(v) => set("primary_goal", v)} placeholder="Reach $1M ARR by Q4 2026 with 250 paying firms." rows={2} required error={validation.primary_goal} /></div>
              <div className="md:col-span-2"><FieldTextarea label="Biggest Bottleneck" testId="input-biggest-challenge" value={form.biggest_challenge} onChange={(v) => set("biggest_challenge", v)} placeholder="Be specific: pipeline quality, retention, burn, hiring speed, sales cycle, product reliability, or focus." rows={3} required error={validation.biggest_challenge} /></div>
              <FieldText label="Timeline" testId="input-timeline" value={form.timeline} onChange={(v) => set("timeline", v)} placeholder="12 months" required error={validation.timeline} />
              <div className="md:col-span-2">
                <FieldMultiSelect label="Areas of Help" testId="strategic-focus" value={form.areas_of_help} onChange={(v) => set("areas_of_help", v)} options={areasOfHelpOptions} required error={validation.areas_of_help} />
              </div>

              <div className="md:col-span-2">
                <LabelCaps className="block mb-3">How do you currently make strategic decisions?</LabelCaps>
                <div className="flex flex-wrap gap-3" data-testid="decision-picker">
                  {decisionModes.map((d) => (
                    <RadioPill key={d} testId={`decision-${d.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} label={d} active={form.decision_style === d} onClick={() => set("decision_style", d)} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-10 pt-6 border-t-[1.5px] border-senate-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-senate-secondary text-sm">
              <Lock size={14} strokeWidth={2} />
              <span>Encrypted brief · nothing shared</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" data-testid="btn-back" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn-outline btn-sm">
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} /> Back
              </button>
              {step < steps.length - 1 ? (
                <button type="button" data-testid="btn-next" disabled={!canProceed} onClick={() => canProceed ? setStep((s) => s + 1) : toast.error("Complete required fields.")} className="btn-primary btn-sm">
                  Continue <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              ) : (
                <button type="button" data-testid="btn-submit" disabled={submitting || !canProceed} onClick={submit} className="btn-dark btn-sm">
                  <Rocket className="w-3.5 h-3.5" strokeWidth={2.5} /> {submitting ? "Deploying…" : "Deploy Senate"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.main>
  );
}

// ---------- Field primitives ----------
function FieldText({ label, testId, value, onChange, placeholder, required, error, ...rest }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase text-senate-secondary tracking-widest mb-2">{label} {required && <span className="text-senate-dark">*</span>}</label>
      <input data-testid={testId} type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`input-senate ${error ? "border-senate-danger" : ""}`} {...rest} />
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}
function FieldNumber({ label, testId, value, onChange, min, max, required, error }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase text-senate-secondary tracking-widest mb-2">{label} {required && <span className="text-senate-dark">*</span>}</label>
      <input data-testid={testId} type="number" value={value ?? 0} onChange={(e) => onChange(parseInt(e.target.value || "0"))} min={min} max={max} className={`input-senate no-spinner ${error ? "border-senate-danger" : ""}`} />
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}
function FieldTextarea({ label, testId, value, onChange, placeholder, rows = 3, required, error, max }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase text-senate-secondary tracking-widest mb-2">{label} {required && <span className="text-senate-dark">*</span>}</label>
      <textarea data-testid={testId} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className={`input-senate resize-none ${error ? "border-senate-danger" : ""}`} />
      <div className="flex justify-between mt-1">
        {error ? <p className="text-[11px] font-semibold text-senate-danger">{error}</p> : <span />}
        {max && <span className="text-[10px] text-senate-secondary">{(value || "").length} / {max}</span>}
      </div>
    </div>
  );
}
function FieldSelect({ label, testId, value, onChange, options, required, error }) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase text-senate-secondary tracking-widest mb-2">{label} {required && <span className="text-senate-dark">*</span>}</label>
      <select data-testid={testId} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`input-senate appearance-none ${error ? "border-senate-danger" : ""}`}>
        <option value="" disabled>Select…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}
function FieldMultiSelect({ label, testId, value = [], onChange, options, required, error }) {
  const toggle = (option) => {
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  };

  return (
    <div>
      <LabelCaps className="block mb-3">{label} {required && <span className="text-senate-dark">*</span>}</LabelCaps>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3" data-testid={testId}>
        {options.map((option) => {
          const active = value.includes(option);
          return (
            <button
              key={option}
              type="button"
              data-testid={`${testId}-${option.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              onClick={() => toggle(option)}
              className={`text-center py-3 px-4 border-[1.5px] border-senate-border rounded-xl text-sm font-bold transition-all ${
                active ? "bg-senate-primary shadow-solid-sm" : "bg-senate-bg text-senate-secondary hover:bg-white"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}
function RadioPill({ label, active, onClick, testId }) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      className={`text-center py-3 px-4 border-[1.5px] border-senate-border rounded-xl text-sm font-bold transition-all ${
        active ? "bg-senate-primary shadow-solid-sm" : "bg-senate-bg text-senate-secondary hover:bg-white"
      }`}
    >
      {label}
    </button>
  );
}
