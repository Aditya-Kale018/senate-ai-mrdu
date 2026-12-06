import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Cpu, Network, Zap, Shield, Wallet, ArrowRight, Sparkles, Gavel, Activity, ArrowUpRight, Briefcase } from "lucide-react";
import { SolidCard, StatusBadge, SectionTitle, FadeIn, LabelCaps } from "@/components/primitives";

export default function Landing() {
  return (
    <motion.main
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
      className="pt-[112px] pb-24"
    >
      {/* HERO */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 mb-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 flex flex-col gap-8">
            <FadeIn><StatusBadge variant="active" testId="hero-badge"><Sparkles className="w-3 h-3" strokeWidth={2.5} /> The World's First Autonomous Startup OS</StatusBadge></FadeIn>
            <FadeIn delay={0.05}>
              <h1 data-testid="hero-title" className="text-hero-mobile md:text-hero font-bold text-senate-text leading-[1.05] tracking-[-0.04em]">
                Every Founder<br />Deserves A Senate.
              </h1>
            </FadeIn>
            <FadeIn delay={0.12}>
              <p className="text-body-lg text-senate-secondary max-w-lg">
                An autonomous executive operating system. A CEO agent convenes Finance, Hiring, GTM, and Legal — they debate, converge, and hand you the memo.
              </p>
            </FadeIn>
            <FadeIn delay={0.2}>
              <div className="flex flex-wrap gap-4 mt-2">
                <Link to="/founder" data-testid="hero-cta-primary" className="btn-primary btn-lg">Deploy Senate <ArrowRight className="w-4 h-4" strokeWidth={2.5} /></Link>
                <Link to="/dashboard" data-testid="hero-cta-secondary" className="btn-outline btn-lg">Enter Dashboard</Link>
              </div>
            </FadeIn>
          </div>

          <div className="md:col-span-6 relative h-[520px] bg-senate-card border-[1.5px] border-senate-border rounded-card overflow-hidden grid-pattern shadow-solid">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-64 h-64 border-[1.5px] border-senate-border bg-senate-bg flex flex-col items-center justify-center relative shadow-solid gap-3">
                <div className="absolute -top-4 -left-4 w-8 h-8 border-[1.5px] border-senate-border bg-senate-primary shadow-solid-sm" />
                <div className="absolute -bottom-4 -right-4 w-8 h-8 border-[1.5px] border-senate-border bg-senate-dark shadow-solid-sm" />
                <div className="w-14 h-14 rounded-full border-[1.5px] border-senate-border bg-senate-primary flex items-center justify-center shadow-solid-sm">
                  <Briefcase className="w-6 h-6 text-senate-dark" strokeWidth={2.5} />
                </div>
                <LabelCaps className="text-senate-text">CORE SYSTEM</LabelCaps>
                <div className="flex items-center gap-1.5"><span className="pulse-dot" /><LabelCaps>Session · Online</LabelCaps></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 md:px-16 mb-24"><div className="border-t-[1.5px] border-senate-border w-full" /></div>

      {/* EXECUTION LAYERS */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 mb-24">
        <div className="mb-12">
          <FadeIn><SectionTitle subtitle="Operation Protocol" title="Execution Layers" /></FadeIn>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Network, title: "Ingest & Map", body: "Your founder brief is mapped into a semantic graph of your operational reality — one CEO + four specialists — in real time." },
            { icon: Cpu, title: "Simulate Scenarios", body: "Deterministic models run on strategic decisions before execution. Quantify risk and upside instantly." },
            { icon: Zap, title: "Autonomous Action", body: "Agents deliberate, converge on consensus, and issue a decision. You get the memo — not more meetings." },
          ].map((c, i) => (
            <FadeIn key={i} delay={i * 0.06}>
              <SolidCard hover>
                <div className="w-12 h-12 rounded bg-senate-primary border-[1.5px] border-senate-border flex items-center justify-center mb-8 shadow-solid-sm">
                  <c.icon className="text-senate-dark" strokeWidth={2.2} />
                </div>
                <h3 className="text-card-title font-bold mb-4 text-senate-text">{c.title}</h3>
                <p className="text-sm text-senate-secondary leading-relaxed">{c.body}</p>
              </SolidCard>
            </FadeIn>
          ))}
        </div>
      </section>

      {/* TWO CARDS */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 mb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <FadeIn>
            <SolidCard hover className="group">
              <div className="flex justify-between items-start mb-16">
                <StatusBadge>01</StatusBadge>
                <Shield className="text-senate-border group-hover:text-senate-primary transition-colors" size={32} strokeWidth={1.8} />
              </div>
              <h3 className="text-card-title font-bold mb-4 text-senate-text">Autonomous Governance</h3>
              <p className="text-sm text-senate-secondary leading-relaxed">Compliance flags, cap table sanity, and board-ready summaries. Your startup stays perpetually audit-ready.</p>
            </SolidCard>
          </FadeIn>
          <FadeIn delay={0.06}>
            <div className="senate-card bg-senate-primary group cursor-pointer">
              <div className="flex justify-between items-start mb-16">
                <StatusBadge className="bg-senate-bg">02</StatusBadge>
                <Wallet className="text-senate-dark" size={32} strokeWidth={1.8} />
              </div>
              <h3 className="text-card-title font-bold mb-4 text-senate-dark">Capital Allocation</h3>
              <p className="text-sm text-senate-dark/80 leading-relaxed">Runway modeling, burn analysis, and funding-target math. Allocate resources with the discipline of a CFO.</p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ARCHITECTURE */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 mb-24">
        <div className="mb-12"><FadeIn><SectionTitle subtitle="System Architecture" title="Six agents. One room." description="Every founder gets an orchestrator, four specialists, and a boardroom that debates on record." /></FadeIn></div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <FadeIn className="md:col-span-4">
            <div className="senate-card-dark h-full">
              <div className="flex items-center justify-between mb-8">
                <StatusBadge variant="active">Orchestrator</StatusBadge>
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">01</span>
              </div>
              <div className="w-12 h-12 bg-senate-primary border-[1.5px] border-senate-border flex items-center justify-center mb-6" style={{ borderRadius: 8 }}>
                <Briefcase className="text-senate-dark w-5 h-5" strokeWidth={2.2} />
              </div>
              <h3 className="text-card-title font-bold mb-2">CEO Agent</h3>
              <p className="text-sm text-white/70 leading-relaxed">Reads the brief, dispatches four discrete tasks, moderates the debate, and authors the final consensus.</p>
            </div>
          </FadeIn>
          <div className="md:col-span-8 grid grid-cols-2 gap-8">
            {[
              { n: "02", title: "Finance", body: "Burn, runway, unit economics.", icon: Wallet },
              { n: "03", title: "Hiring", body: "First-team and org shape.", icon: Briefcase },
              { n: "04", title: "GTM", body: "ICP, channels, distribution.", icon: Zap },
              { n: "05", title: "Legal", body: "Entity, IP, compliance.", icon: Shield },
              { n: "06", title: "Boardroom", body: "Debate, consensus, decision.", icon: Gavel },
              { n: "07", title: "Health", body: "Composite index + radar.", icon: Activity },
            ].map((a, i) => (
              <FadeIn key={a.n} delay={i * 0.04}>
                <SolidCard hover className="h-full">
                  <div className="flex items-center justify-between mb-6">
                    <StatusBadge>{a.n}</StatusBadge>
                    <a.icon className="w-4 h-4 text-senate-secondary" />
                  </div>
                  <h4 className="font-bold text-senate-text mb-1">{a.title}</h4>
                  <p className="text-sm text-senate-secondary">{a.body}</p>
                </SolidCard>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 md:px-16">
        <div className="border-[1.5px] border-senate-border rounded-card bg-senate-primary p-10 md:p-16 flex flex-col items-center text-center relative overflow-hidden shadow-solid-lg">
          <div className="relative z-10 max-w-2xl flex flex-col items-center">
            <StatusBadge className="mb-6 bg-senate-bg">Initialize</StatusBadge>
            <h2 className="text-section-mobile md:text-section font-bold text-senate-dark mb-6">Initialize Your Senate</h2>
            <p className="text-body-lg text-senate-dark/80 mb-10">Stop managing operations manually. Deploy the autonomous operating system for elite technical founders.</p>
            <Link to="/founder" data-testid="cta-final" className="btn-dark btn-lg">Request Early Access <ArrowUpRight className="w-4 h-4" strokeWidth={2.5} /></Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-24 border-t-[1.5px] border-senate-border pt-10">
        <div className="max-w-7xl mx-auto px-6 md:px-16 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-senate-primary border-[1.5px] border-senate-border shadow-solid-sm" />
            <span className="text-base font-bold tracking-tighter">SENATEAI</span>
          </div>
          <LabelCaps>© {new Date().getFullYear()} · The Autonomous Startup OS</LabelCaps>
          <div className="flex items-center gap-2"><span className="pulse-dot" /><LabelCaps>All systems operational</LabelCaps></div>
        </div>
      </footer>
    </motion.main>
  );
}
