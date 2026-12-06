import React from "react";
import SourcesDrawer from "./SourcesDrawer";

const VERDICT_BADGE = {
  support: "bg-emerald-100 text-emerald-900 border-emerald-300",
  conditional: "bg-amber-100 text-amber-900 border-amber-300",
  oppose: "bg-rose-100 text-rose-900 border-rose-300",
};

export default function AssessorPanelSection({ panel, loading = false, error = null, onRetry }) {
  if (loading) {
    return (
      <section id="panel" className="py-10 border-t border-senate-border">
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-widest text-senate-secondary">
            09 / Assessor Panel
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-senate-dark">
            Assessor Panel
          </h2>
        </div>
        <div className="senate-card animate-pulse space-y-3">
          <div className="h-4 w-48 bg-black/10 rounded" />
          <div className="h-3 w-full bg-black/10 rounded" />
          <div className="h-3 w-2/3 bg-black/10 rounded" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section id="panel" className="py-10 border-t border-senate-border">
        <div className="senate-card flex items-center justify-between gap-4">
          <span className="text-sm text-senate-secondary">
            Assessor Panel unavailable right now.
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg border border-senate-border text-xs font-semibold text-senate-dark hover:bg-black/5"
            >
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!panel || !Array.isArray(panel.assessments) || panel.assessments.length === 0) {
    return null;
  }

  const dist = panel.verdict_distribution || {};
  const total = panel.assessments.length;

  return (
    <section id="panel" className="py-10 border-t border-senate-border">
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-widest text-senate-secondary">
          09 / Assessor Panel
        </span>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-senate-dark">
          Assessor Panel ({total} Assessors)
        </h2>
      </div>

      {/* Top metrics & verdict split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
        <div className="md:col-span-4 senate-card">
          <div className="text-xs font-bold uppercase tracking-wider text-senate-secondary">
            Overall Panel Score
          </div>
          <div className="mt-2 text-5xl font-bold tracking-tighter text-senate-dark">
            {panel.overall_score ?? 0}
            <span className="text-lg text-senate-secondary"> / 10</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-full border bg-emerald-100 text-emerald-900 border-emerald-300">
              Support: {dist.support ?? 0}
            </span>
            <span className="px-2.5 py-1 rounded-full border bg-amber-100 text-amber-900 border-amber-300">
              Conditional: {dist.conditional ?? 0}
            </span>
            <span className="px-2.5 py-1 rounded-full border bg-rose-100 text-rose-900 border-rose-300">
              Oppose: {dist.oppose ?? 0}
            </span>
          </div>
        </div>

        <div className="md:col-span-8 senate-card">
          <div className="text-xs font-bold uppercase tracking-wider text-senate-secondary mb-2">
            Where the Panel Agrees & Disagrees
          </div>
          <p className="text-sm text-senate-text leading-relaxed">
            {panel.disagreement_summary || "No summary available."}
          </p>
        </div>
      </div>

      {/* Persona cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {panel.assessments.map((a) => (
          <div key={a.persona_id} className="senate-card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold text-senate-dark">{a.name}</div>
                  <div className="text-xs text-senate-secondary">
                    {a.role} · <span className="uppercase">{a.group}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-senate-dark">{a.score}/10</span>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-xs font-semibold capitalize ${
                      VERDICT_BADGE[a.verdict] || "bg-gray-100 text-gray-800 border-gray-300"
                    }`}
                  >
                    {a.verdict}
                  </span>
                </div>
              </div>

              {a.signature_question && (
                <div className="mt-3 rounded-lg bg-black/5 p-2.5 text-xs">
                  <div className="font-semibold text-senate-dark">"{a.signature_question}"</div>
                  <p className="mt-1 text-senate-text">{a.signature_question_answer}</p>
                </div>
              )}

              {Array.isArray(a.top_reasons) && a.top_reasons.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-senate-secondary">
                    Reasons
                  </div>
                  <ul className="mt-1 list-disc list-inside text-xs text-senate-text space-y-1">
                    {a.top_reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(a.top_risks) && a.top_risks.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-senate-secondary">
                    Risks
                  </div>
                  <ul className="mt-1 list-disc list-inside text-xs text-rose-800 space-y-1">
                    {a.top_risks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <SourcesDrawer citations={a.citations} />
          </div>
        ))}
      </div>
    </section>
  );
}
