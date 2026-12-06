const WORD_RE = /\S+/g;

export function truncateAIText(value, max = 80) {
  const text = normalizeText(value);
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function getDynamicFontSize(value) {
  const length = normalizeText(value).length;
  if (length < 20) return "text-5xl";
  if (length < 40) return "text-4xl";
  if (length < 80) return "text-3xl";
  return "text-3xl";
}

export function getRiskColor(riskLevel = "") {
  const level = normalizeText(riskLevel).toLowerCase();
  if (level.includes("high") || level.includes("critical")) return "danger";
  if (level.includes("medium") || level.includes("moderate")) return "warning";
  return "active";
}

export function getCardVariant(riskLevel = "") {
  const level = normalizeText(riskLevel).toLowerCase();
  if (level.includes("high") || level.includes("critical")) return "border-senate-danger";
  if (level.includes("medium") || level.includes("moderate")) return "border-yellow-500";
  return "border-senate-border";
}

export function shouldCollapse(value, limit = 150) {
  return normalizeText(value).length > limit;
}

export function formatAIOutput(data = {}, fallback = {}) {
  const source = data || {};
  const recommendation = source.recommendation || source.strategy || source.decision || fallback.recommendation || "";
  const fullAnalysis = source.full_analysis || source.startup_summary || source.consensus || recommendation || fallback.full_analysis || "";
  const risks = asArray(source.risks || fallback.risks).map((risk) => truncateSentence(risk, 240));
  const recommendations = asArray(source.recommendations || recommendation || fallback.recommendations).filter(Boolean);

  return {
    score: numberOr(source.score, fallback.score, 0),
    risk_level: source.risk_level || fallback.risk_level || inferRiskLevel(source.score, risks),
    short_summary: enforceWords(source.short_summary || fallback.short_summary || fullAnalysis || recommendation, 8),
    medium_summary: enforceWords(source.medium_summary || fallback.medium_summary || fullAnalysis || recommendation, 25),
    full_analysis: enforceWords(fullAnalysis, 150),
    recommendations,
    risks,
  };
}

export function splitMarkdownBlocks(markdown) {
  return normalizeText(markdown)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function normalizeText(value) {
  if (value == null) return "";
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).replace(/\s+/g, " ").trim();
}

function truncateSentence(value, max) {
  return truncateAIText(value, max).replace(/\s+([,.!?;:])/g, "$1");
}

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function numberOr(...values) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
}

function inferRiskLevel(score, risks) {
  if (typeof score === "number" && score < 55) return "High";
  if (typeof score === "number" && score < 75) return "Medium";
  return risks.length > 2 ? "Medium" : "Low";
}

function enforceWords(value, maxWords) {
  const text = normalizeText(value);
  const words = text.match(WORD_RE) || [];
  if (words.length <= maxWords) return text;
  return `${words.slice(0, maxWords).join(" ")}…`;
}
