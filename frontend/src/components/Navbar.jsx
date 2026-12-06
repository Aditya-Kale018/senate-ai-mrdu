import { useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { session } from "@/lib/api";

const navByRole = {
  startup: [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/founder", label: "Founder" },
    { to: "/analytics", label: "Analytics" },
    { to: "/reports", label: "Reports" },
  ],
  incubator: [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/incubator", label: "Incubator" },
    { to: "/portfolio", label: "Portfolio" },
    { to: "/reports", label: "Reports" },
  ],
  small_business: [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/business", label: "Business" },
    { to: "/finance", label: "Finance" },
    { to: "/growth", label: "Growth" },
    { to: "/reports", label: "Reports" },
  ],
};

function getPersistedRole() {
  const saved = session.load();
  return saved?.userType || saved?.richFounder?.user_type || saved?.founder?.user_type || "startup";
}

export default function Navbar() {
  const loc = useLocation();
  const [role, setRole] = useState(getPersistedRole);

  useEffect(() => {
    const syncRole = () => setRole(getPersistedRole());
    window.addEventListener("senate_session_change", syncRole);
    window.addEventListener("storage", syncRole);
    return () => {
      window.removeEventListener("senate_session_change", syncRole);
      window.removeEventListener("storage", syncRole);
    };
  }, []);

  const navItems = navByRole[role] || navByRole.startup;
  const ctaTarget = role === "small_business" ? "/business" : "/founder";
  const ctaLabel = role === "small_business" ? "Optimize Business" : "Deploy Senate";
  const statusLabel = loc.pathname === "/founder" || loc.pathname === "/business" ? "Onboarding" : loc.pathname === "/roles" ? "Roles" : loc.pathname === "/dashboard" ? "Live" : loc.pathname === "/report" || loc.pathname === "/reports" ? "Report" : "v2.0";

  return (
    <nav
      data-testid="app-navbar"
      className="fixed top-0 w-full z-50 flex justify-between items-center px-6 md:px-8 bg-senate-bg border-b-[1.5px] border-senate-border h-16"
    >
      <div className="flex items-center">
        <Link to="/" data-testid="nav-wordmark" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <div className="w-6 h-6 bg-senate-primary border-[1.5px] border-senate-border shadow-solid-sm" />
          <span className="text-lg font-bold text-senate-text tracking-tighter">SENATEAI</span>
        </Link>
      </div>

      <div className="hidden md:flex items-center gap-8 h-full">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            data-testid={`nav-link-${item.label.toLowerCase()}`}
            className={({ isActive }) =>
              `text-sm tracking-wide transition-colors duration-200 h-full flex items-center border-b-[1.5px] ${
                isActive
                  ? "text-senate-text font-bold border-senate-border"
                  : "text-senate-secondary border-transparent hover:text-senate-text"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:block px-3 py-1 border-[1.5px] border-senate-border text-[10px] font-bold uppercase tracking-widest bg-white rounded-full">
          {statusLabel}
        </div>
        <Link to={ctaTarget} data-testid="nav-cta" className="btn-dark btn-sm">{ctaLabel}</Link>
      </div>
    </nav>
  );
}
