import { getDynamicFontSize, normalizeText, truncateAIText } from "@/utils/aiContent";

export default function DynamicText({ value, className = "", dark = false }) {
  const text = normalizeText(value) || "—";
  const display = text.length > 80 ? truncateAIText(text, 80) : text;
  return (
    <div
      title={text}
      className={`${getDynamicFontSize(text)} font-bold tracking-tighter leading-none break-words ${dark ? "text-white" : "text-senate-text"} ${className}`}
    >
      {display}
    </div>
  );
}
