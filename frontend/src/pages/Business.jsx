import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Lock, Rocket } from "lucide-react";
import { LabelCaps, SectionTitle, StatusBadge } from "@/components/primitives";
import { useSenateSession } from "@/hooks/useSenateSession";

const businessTypes = ["Restaurant", "Retail", "Manufacturing", "Clinic", "Gym", "Salon", "Agency", "Other"];
const marketPositions = ["Market Leader", "Strong Presence", "Moderate Presence", "Small Presence"];
const biggestProblems = ["Low Sales", "Hiring", "Marketing", "Operations", "Finance", "Competition"];
const primaryGoals = ["Increase Revenue", "Expand Locations", "Reduce Costs", "Hire Employees", "Improve Operations"];

const steps = [
  { id: "profile", label: "Business Profile", n: "01" },
  { id: "financials", label: "Financial Health", n: "02" },
  { id: "intelligence", label: "Business Intelligence", n: "03" },
];

const empty = {
  user_type: "small_business",
  business_name: "", business_type: "", years_in_business: "", location: "", employees: 1,
  monthly_revenue: "", monthly_expenses: "", salary_expense: "", average_salary: "", cash_reserve: "",
  market_position: "Moderate Presence", biggest_problem: "", primary_goal: "", expansion_plan: "",
};

export default function Business() {
  const nav = useNavigate();
  const { start } = useSenateSession();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(empty);
  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  const validation = useMemo(() => {
    const err = {};
    if (step === 0) {
      if (!form.business_name.trim()) err.business_name = "Required";
      if (!form.business_type) err.business_type = "Select a type";
      if (!form.years_in_business.trim()) err.years_in_business = "Required";
      if (!form.location.trim()) err.location = "Required";
      if (!form.employees || form.employees < 1) err.employees = "At least 1";
    }
    if (step === 1) {
      if (!form.monthly_revenue.trim()) err.monthly_revenue = "Required";
      if (!form.monthly_expenses.trim()) err.monthly_expenses = "Required";
      if (!form.cash_reserve.trim()) err.cash_reserve = "Required";
    }
    if (step === 2) {
      if (!form.market_position) err.market_position = "Select market position";
      if (!form.biggest_problem) err.biggest_problem = "Select biggest problem";
      if (!form.primary_goal) err.primary_goal = "Select primary goal";
    }
    return err;
  }, [step, form]);

  const completion = useMemo(() => {
    const fields = ["business_name", "business_type", "years_in_business", "location", "employees", "monthly_revenue",
      "monthly_expenses", "salary_expense", "average_salary", "cash_reserve", "market_position", "biggest_problem",
      "primary_goal", "expansion_plan"];
    const filled = fields.reduce((count, key) => count + (form[key] ? 1 : 0), 0);
    return Math.min(100, Math.round((filled / fields.length) * 100));
  }, [form]);

  const canProceed = Object.keys(validation).length === 0;

  const submit = async () => {
    if (!canProceed) { toast.error("Complete required fields."); return; }
    setSubmitting(true);
    try {
      toast.success("Business brief accepted. Convening advisors...");
      start(form);
      nav("/dashboard");
    } catch (e) {
      console.error(e);
      toast.error("Failed to start business analysis.");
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
          <SectionTitle subtitle="Business Brief" title="Optimize Business" description="Give your advisory board the operating context it needs to diagnose the business." />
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

        <div className="mb-8 grid grid-cols-3 gap-3">
          {steps.map((s, i) => {
            const state = i < step ? "done" : i === step ? "active" : "pending";
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(i)}
                data-testid={`business-step-${s.id}`}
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

        <div className="senate-card">
          <div className="flex justify-between items-start mb-6 border-b-[1.5px] border-senate-border pb-6">
            <h3 className="text-2xl font-bold tracking-tight">{steps[step].label}</h3>
            <StatusBadge variant="active">Section {steps[step].n}</StatusBadge>
          </div>

          {step === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FieldText label="Business Name" testId="input-business-name" value={form.business_name} onChange={(v) => set("business_name", v)} placeholder="e.g. Oak Street Clinic" required error={validation.business_name} />
              <FieldSelect label="Business Type" testId="input-business-type" value={form.business_type} onChange={(v) => set("business_type", v)} options={businessTypes} required error={validation.business_type} />
              <FieldText label="Years in Business" testId="input-years-in-business" value={form.years_in_business} onChange={(v) => set("years_in_business", v)} placeholder="5 years" required error={validation.years_in_business} />
              <FieldText label="Location" testId="input-location" value={form.location} onChange={(v) => set("location", v)} placeholder="Austin, TX" required error={validation.location} />
              <FieldNumber label="Employees" testId="input-employees" value={form.employees} onChange={(v) => set("employees", v)} min={1} max={100000} required error={validation.employees} />
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FieldText label="Monthly Revenue" testId="input-monthly-revenue" value={form.monthly_revenue} onChange={(v) => set("monthly_revenue", v)} placeholder="$85,000" required error={validation.monthly_revenue} />
              <FieldText label="Monthly Expenses" testId="input-monthly-expenses" value={form.monthly_expenses} onChange={(v) => set("monthly_expenses", v)} placeholder="$62,000" required error={validation.monthly_expenses} />
              <FieldText label="Salary Expense" testId="input-salary-expense" value={form.salary_expense} onChange={(v) => set("salary_expense", v)} placeholder="$28,000" />
              <FieldText label="Average Salary" testId="input-average-salary" value={form.average_salary} onChange={(v) => set("average_salary", v)} placeholder="$4,500 / month" />
              <FieldText label="Cash Reserve" testId="input-cash-reserve" value={form.cash_reserve} onChange={(v) => set("cash_reserve", v)} placeholder="$120,000" required error={validation.cash_reserve} />
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ChoiceGroup label="Market Position" testId="market-position" value={form.market_position} onChange={(v) => set("market_position", v)} options={marketPositions} required error={validation.market_position} />
              <ChoiceGroup label="Biggest Problem" testId="biggest-problem" value={form.biggest_problem} onChange={(v) => set("biggest_problem", v)} options={biggestProblems} required error={validation.biggest_problem} />
              <div className="md:col-span-2">
                <ChoiceGroup label="Primary Goal" testId="primary-goal" value={form.primary_goal} onChange={(v) => set("primary_goal", v)} options={primaryGoals} required error={validation.primary_goal} />
              </div>
              <div className="md:col-span-2">
                <FieldTextarea label="Expansion Plan" testId="input-expansion-plan" value={form.expansion_plan} onChange={(v) => set("expansion_plan", v)} placeholder="Open a second location, add delivery, launch paid ads, or improve same-store margin." rows={2} max={600} />
              </div>
            </div>
          )}

          <div className="mt-10 pt-6 border-t-[1.5px] border-senate-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-senate-secondary text-sm">
              <Lock size={14} strokeWidth={2} />
              <span>Encrypted brief · nothing shared</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" data-testid="btn-business-back" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn-outline btn-sm">
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.5} /> Back
              </button>
              {step < steps.length - 1 ? (
                <button type="button" data-testid="btn-business-next" disabled={!canProceed} onClick={() => canProceed ? setStep((s) => s + 1) : toast.error("Complete required fields.")} className="btn-primary btn-sm">
                  Continue <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              ) : (
                <button type="button" data-testid="btn-business-submit" disabled={submitting || !canProceed} onClick={submit} className="btn-dark btn-sm">
                  <Rocket className="w-3.5 h-3.5" strokeWidth={2.5} /> {submitting ? "Deploying..." : "Optimize Business"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.main>
  );
}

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
        <option value="" disabled>Select...</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}

function ChoiceGroup({ label, testId, value, onChange, options, required, error }) {
  return (
    <div>
      <LabelCaps className="block mb-3">{label} {required && <span className="text-senate-dark">*</span>}</LabelCaps>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid={testId}>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            data-testid={`${testId}-${option.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            onClick={() => onChange(option)}
            className={`text-center py-3 px-4 border-[1.5px] border-senate-border rounded-xl text-sm font-bold transition-all ${
              value === option ? "bg-senate-primary shadow-solid-sm" : "bg-senate-bg text-senate-secondary hover:bg-white"
            }`}
          >
            {option}
          </button>
        ))}
      </div>
      {error && <p className="mt-1 text-[11px] font-semibold text-senate-danger">{error}</p>}
    </div>
  );
}
