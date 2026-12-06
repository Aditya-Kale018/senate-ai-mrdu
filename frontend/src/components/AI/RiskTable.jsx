import { useState } from "react";
import { LabelCaps, StatusBadge } from "@/components/primitives";
import { getRiskColor, normalizeText, truncateAIText } from "@/utils/aiContent";

export default function RiskTable({ items = [], riskLevel = "Low", prefix = "R" }) {
  const [expanded, setExpanded] = useState(null);
  const rows = (items || []).filter(Boolean);

  if (!rows.length) {
    return <p className="text-sm text-senate-secondary">No risks reported.</p>;
  }

  return (
    <div className="border-[1.5px] border-senate-border rounded-xl overflow-hidden bg-senate-bg">
      {rows.map((risk, index) => {
        const text = normalizeText(risk);
        const isOpen = expanded === index;
        return (
          <button
            key={`${text}-${index}`}
            type="button"
            title={text}
            onClick={() => setExpanded(isOpen ? null : index)}
            className="w-full grid grid-cols-[54px_1fr_86px] gap-3 items-start text-left px-4 py-3 border-t-[1.5px] first:border-t-0 border-senate-border/20 hover:bg-senate-card transition-colors"
          >
            <LabelCaps>{prefix}.0{index + 1}</LabelCaps>
            <span className={`text-sm leading-relaxed break-words ${isOpen ? "" : "truncate"}`}>
              {isOpen ? text : truncateAIText(text, 80)}
            </span>
            <StatusBadge variant={getRiskColor(riskLevel)} className="justify-center">{riskLevel}</StatusBadge>
          </button>
        );
      })}
    </div>
  );
}
