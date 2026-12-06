import DynamicText from "./DynamicText";

export default function KPIValue({ label, value, dark = false, progress, trend, className = "" }) {
  return (
    <div className={`border-[1.5px] border-senate-border rounded-card p-6 flex flex-col justify-between h-48 min-h-48 max-h-48 overflow-hidden shadow-solid ${dark ? "bg-senate-dark text-white" : "bg-senate-card text-senate-text"} ${className}`}>
      <div className="min-w-0">
        <span className={`text-[10px] font-bold uppercase tracking-widest ${dark ? "text-white/60" : "text-senate-secondary"}`}>{label}</span>
        <DynamicText value={value} dark={dark} className="mt-2 max-h-[92px] overflow-hidden" />
      </div>
      <div className="mt-4 shrink-0">
        {trend && (
          <span className={`text-sm font-bold flex items-center gap-2 truncate ${dark ? "text-senate-primary" : "text-senate-dark"}`}>{trend}</span>
        )}
        {typeof progress === "number" && (
          <div className={`w-full h-2 rounded-full overflow-hidden mt-2 ${dark ? "bg-white/10" : "bg-senate-border/10"}`}>
            <div className="h-full bg-senate-primary border-r-[1.5px] border-senate-border" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
