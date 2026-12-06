import { useState } from "react";
import { normalizeText, shouldCollapse, truncateAIText } from "@/utils/aiContent";

export default function AIExpandable({ value, limit = 120, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  const text = normalizeText(value);
  const collapsible = shouldCollapse(text, limit);

  return (
    <button
      type="button"
      title={text}
      onClick={() => collapsible && setExpanded((state) => !state)}
      className={`text-left ${className} ${collapsible ? "cursor-pointer" : "cursor-default"}`}
    >
      {expanded || !collapsible ? text : truncateAIText(text, limit)}
    </button>
  );
}
