import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight, Check } from "lucide-react";
import { LabelCaps, SectionTitle, StatusBadge } from "@/components/primitives";
import { useSenateSession } from "@/hooks/useSenateSession";

const roles = [
  {
    id: "startup",
    icon: "🚀",
    title: "Startup Founder",
    description: "For founders building startups, raising capital, scaling products, and managing teams.",
    features: ["CEO Agent", "Finance Agent", "Marketing Agent", "Hiring Agent", "Analytics"],
    button: "Continue",
  },
  {
    id: "incubator",
    icon: "🏢",
    title: "Incubator / Accelerator",
    description: "Analyze startup applications, track portfolio companies, and generate AI investment reports.",
    features: ["Startup Evaluation", "Portfolio Dashboard", "AI Due Diligence", "Growth Tracking", "Risk Analysis"],
    button: "Analyze Startup",
  },
  {
    id: "small_business",
    icon: "🏪",
    title: "Small Business Owner",
    description: "Get AI business consulting for local businesses and SMEs.",
    features: ["Business Health Analysis", "Financial Insights", "Growth Recommendations", "Operations Analysis", "Marketing Strategy"],
    button: "Optimize Business",
  },
];

export default function RoleSelection() {
  const nav = useNavigate();
  const { richFounder, start, setUserType } = useSenateSession();

  const chooseRole = (role) => {
    setUserType(role.id);

    if (role.id === "small_business") {
      nav("/business");
      return;
    }

    if (!richFounder) {
      toast.error("Submit a founder brief first.");
      nav("/founder");
      return;
    }

    toast.success("Role selected. Convening the senate...");
    start({ ...richFounder, user_type: role.id });
    nav("/dashboard");
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      className="pt-[100px] pb-24 px-4 md:px-16 bg-senate-bg min-h-screen"
    >
      <div className="max-w-6xl mx-auto mt-6 md:mt-12">
        <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <SectionTitle
            subtitle="Operating Mode"
            title="Choose Your Strategic Role"
            description="Select how you want your AI advisory board to operate."
          />
          <div className="senate-card-dark p-4 min-w-[240px]">
            <LabelCaps className="text-white/60">Routing</LabelCaps>
            <div className="mt-2 text-2xl font-bold">Role Matrix</div>
            <p className="mt-1 text-xs text-white/60">One operating system, tuned by context.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((role, index) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.06 }}
              className="senate-card flex flex-col"
            >
              <div className="flex items-start justify-between gap-4 mb-8">
                <div className="w-14 h-14 rounded-xl border-[1.5px] border-senate-border bg-senate-primary flex items-center justify-center text-2xl shadow-solid-sm">
                  {role.icon}
                </div>
                <StatusBadge>{String(index + 1).padStart(2, "0")}</StatusBadge>
              </div>

              <h2 className="text-2xl font-bold tracking-tight">{role.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-senate-secondary">{role.description}</p>

              <div className="mt-8 pt-6 border-t-[1.5px] border-senate-border flex-1">
                <LabelCaps className="block mb-4">Included Agents</LabelCaps>
                <div className="space-y-3">
                  {role.features.map((feature) => (
                    <div key={feature} className="flex items-center gap-3 text-sm font-semibold">
                      <span className="w-5 h-5 rounded-md border-[1.5px] border-senate-border bg-senate-bg flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={2.5} />
                      </span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                data-testid={`role-${role.id}`}
                onClick={() => chooseRole(role)}
                className={role.id === "startup" ? "btn-primary btn-sm mt-8" : role.id === "small_business" ? "btn-dark btn-sm mt-8" : "btn-outline btn-sm mt-8"}
              >
                {role.button} <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.main>
  );
}
