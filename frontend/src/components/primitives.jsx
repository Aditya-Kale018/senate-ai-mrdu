import { motion } from "framer-motion";
import KPIValue from "@/components/AI/KPIValue";

export const LabelCaps = ({ children, className = "", ...rest }) => (
  <span className={`font-mono-caps ${className}`} {...rest}>{children}</span>
);

export const SolidCard = ({ children, className = "", hover = false, dark = false, testId, ...rest }) => (
  <div
    data-testid={testId}
    className={`${dark ? "senate-card-dark" : "senate-card"} ${hover ? "senate-card-hover cursor-pointer" : ""} ${className}`}
    {...rest}
  >
    {children}
  </div>
);

export const StatusBadge = ({ variant = "default", children, testId, className = "" }) => {
  const map = {
    default: "bg-senate-card text-senate-text border-senate-border",
    active: "bg-senate-primary text-senate-text border-senate-border",
    dark: "bg-senate-dark text-white border-senate-dark",
    warning: "bg-yellow-100 text-yellow-800 border-yellow-500",
    danger: "bg-red-50 text-red-700 border-red-300",
    ghost: "bg-transparent text-senate-secondary border-senate-border border-dashed",
  };
  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center gap-1.5 px-3 py-1 border-[1.5px] rounded-full text-[10px] font-bold uppercase tracking-widest ${map[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const SectionTitle = ({ subtitle, title, description, align = "left", className = "" }) => (
  <div className={`flex flex-col gap-4 ${align === "center" ? "items-center text-center" : "items-start text-left"} ${className}`}>
    {subtitle && <LabelCaps>{subtitle}</LabelCaps>}
    <h2 className="text-section-mobile md:text-section font-bold tracking-tight text-senate-text">{title}</h2>
    {description && <p className="text-body-lg text-senate-secondary max-w-2xl">{description}</p>}
  </div>
);

export const FadeIn = ({ children, delay = 0, y = 12, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-40px" }}
    transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const MetricCard = (props) => <KPIValue {...props} />;

export const ThinkingDots = () => (
  <span className="inline-flex items-center gap-1">
    <span className="w-1.5 h-1.5 rounded-full bg-senate-dark animate-pulse" />
    <span className="w-1.5 h-1.5 rounded-full bg-senate-dark animate-pulse" style={{ animationDelay: "0.15s" }} />
    <span className="w-1.5 h-1.5 rounded-full bg-senate-dark animate-pulse" style={{ animationDelay: "0.3s" }} />
  </span>
);

export const PagePath = ({ children }) => (
  <div className="text-sm text-senate-secondary font-mono mb-1">{children}</div>
);
