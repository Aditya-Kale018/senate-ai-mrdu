import { useState } from "react";
import AnalysisModal from "./AnalysisModal";
import { normalizeText } from "@/utils/aiContent";

export default function AISummary({ title = "Analysis", summary, fullAnalysis, className = "" }) {
  const [open, setOpen] = useState(false);
  const content = normalizeText(fullAnalysis || summary);

  return (
    <div className={className}>
      <p
        className="text-body-lg text-senate-text overflow-hidden"
        style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", textOverflow: "ellipsis" }}
      >
        {normalizeText(summary) || "—"}
      </p>
      {content && (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 btn-outline btn-sm">
          View Full Analysis
        </button>
      )}
      <AnalysisModal open={open} title={title} content={content} onClose={() => setOpen(false)} />
    </div>
  );
}
