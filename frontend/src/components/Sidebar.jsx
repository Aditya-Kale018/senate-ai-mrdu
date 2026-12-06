import { motion } from "framer-motion";
import { Briefcase, Coins, Users, Megaphone, Scale, Gavel, Activity, Network } from "lucide-react";

const agents = [
  { key: "ceo", label: "CEO Agent", icon: Briefcase },
  { key: "finance", label: "Finance", icon: Coins },
  { key: "hiring", label: "Hiring", icon: Users },
  { key: "gtm", label: "GTM / Sales", icon: Megaphone },
  { key: "legal", label: "Legal", icon: Scale },
];

const labelsByRole = {
  incubator: {
    ceo: "Startup Evaluation",
    finance: "Due Diligence",
    hiring: "Team Review",
    gtm: "Market Review",
    legal: "Risk Analysis",
    boardroom: "Investment Committee",
    health: "Portfolio Health",
    twin: "Portfolio Twin",
  },
  small_business: {
    ceo: "Business Advisor",
    finance: "Financial Advisor",
    hiring: "Operations Agent",
    gtm: "Marketing Advisor",
    legal: "Growth Advisor",
    boardroom: "Advisor Council",
    health: "Business Health",
    twin: "Business Twin",
  },
};

const boardroom = [
  { key: "boardroom", label: "Executive Senate", icon: Gavel },
  { key: "health", label: "Company Health", icon: Activity },
  { key: "twin", label: "Digital Twin", icon: Network },
];

function statusDotClass(status, isActive) {
  if (isActive) return "bg-senate-dark animate-pulse";
  if (status === "thinking") return "bg-senate-primary animate-pulse border-[1.5px] border-senate-border";
  if (status === "done") return "bg-senate-primary border-[1.5px] border-senate-border";
  if (status === "failed") return "bg-senate-danger border-[1.5px] border-senate-border";
  return "border-[1.5px] border-senate-border bg-transparent";
}

export default function Sidebar({ active, onSelect, status = {}, companyName, userType = "startup" }) {
  const roleLabels = labelsByRole[userType] || {};
  return (
    <aside
      data-testid="dashboard-sidebar"
      className="hidden md:flex flex-col h-[calc(100vh-64px)] w-64 fixed left-0 top-16 bg-senate-card border-r-[1.5px] border-senate-border p-6 z-40 overflow-y-auto"
    >
      {companyName && (
        <div className="mb-6 pb-6 border-b-[1.5px] border-senate-border">
          <div className="text-[10px] font-bold uppercase tracking-widest text-senate-secondary">Company</div>
          <div className="mt-1 text-lg font-bold tracking-tight truncate">{companyName}</div>
        </div>
      )}

      <div className="text-[10px] font-bold uppercase tracking-widest text-senate-secondary mb-4">Autonomous Agents</div>
      <nav className="flex flex-col gap-2">
        {agents.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              data-testid={`sidebar-item-${item.key}`}
              onClick={() => onSelect(item.key)}
              className={`relative flex items-center gap-3 p-3 rounded-xl transition-all text-left ${
                isActive
                  ? "bg-senate-primary border-[1.5px] border-senate-border shadow-solid-sm"
                  : "hover:bg-senate-hover border-[1.5px] border-transparent"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${statusDotClass(status[item.key], isActive)}`} />
              <item.icon className={`w-4 h-4 ${isActive ? "text-senate-text" : "text-senate-secondary"}`} strokeWidth={2} />
              <span className={`text-sm flex-1 ${isActive ? "font-bold text-senate-text" : "font-semibold text-senate-secondary"}`}>{roleLabels[item.key] || item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-10 text-[10px] font-bold uppercase tracking-widest text-senate-secondary mb-4">Boardroom</div>
      <nav className="flex flex-col gap-2">
        {boardroom.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              data-testid={`sidebar-item-${item.key}`}
              onClick={() => onSelect(item.key)}
              className={`relative flex items-center gap-3 p-3 rounded-xl transition-all text-left ${
                isActive
                  ? "bg-senate-primary border-[1.5px] border-senate-border shadow-solid-sm"
                  : "hover:bg-senate-hover border-[1.5px] border-transparent"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${statusDotClass(status[item.key], isActive)}`} />
              <item.icon className={`w-4 h-4 ${isActive ? "text-senate-text" : "text-senate-secondary"}`} strokeWidth={2} />
              <span className={`text-sm flex-1 ${isActive ? "font-bold text-senate-text" : "font-semibold text-senate-secondary"}`}>{roleLabels[item.key] || item.label}</span>
              {item.key === "boardroom" && status.boardroom === "done" && (
                <span className="text-[10px] bg-senate-dark text-white px-2 py-0.5 font-bold rounded-md">•</span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export function MobileSidebarTabs({ active, onSelect, userType = "startup" }) {
  const all = [...agents, ...boardroom];
  const roleLabels = labelsByRole[userType] || {};
  return (
    <div className="md:hidden fixed top-16 left-0 w-full z-30 bg-senate-card border-b-[1.5px] border-senate-border px-4 py-3 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-2 w-max">
        {all.map((s) => (
          <button
            key={s.key}
            onClick={() => onSelect(s.key)}
            data-testid={`mobile-tab-${s.key}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
              active === s.key
                ? "bg-senate-primary border-[1.5px] border-senate-border shadow-solid-sm"
                : "bg-senate-bg border-[1.5px] border-senate-border text-senate-secondary"
            }`}
          >
            {roleLabels[s.key] || s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
