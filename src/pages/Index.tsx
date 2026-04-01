import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Shield,
  Lock,
  Brain,
  BellRing,
  Wallet,
  Menu,
  X,
  Star,
  Github,
  Twitter,
  Linkedin,
  ArrowRight,
} from "lucide-react";
import AnimatedCounter from "@/components/AnimatedCounter";
import heroImg from "@/assets/hero-illustration.png";

const features = [
  {
    icon: Lock,
    title: "End-to-End Encryption",
    desc: "256-bit AES encryption protects every transaction from start to finish.",
  },
  {
    icon: Shield,
    title: "Multi-Factor Authentication",
    desc: "Layered security with biometrics, OTP, and device verification.",
  },
  {
    icon: Brain,
    title: "AI Fraud Detection",
    desc: "Machine learning models analyze patterns to block suspicious activity instantly.",
  },
  {
    icon: BellRing,
    title: "Real-Time Alerts",
    desc: "Instant notifications for every transaction and security event.",
  },
];

const stats = [
  { value: 2500000, suffix: "+", label: "Transactions Secured" },
  { value: 99, suffix: ".9%", label: "Uptime Guarantee" },
  { value: 150, suffix: "K+", label: "Active Users" },
  { value: 0, suffix: "", prefix: "$", label: "Fraud Loss", displayValue: "0" },
];

const testimonials = [
  {
    name: "Priya Sharma",
    role: "Business Owner",
    text: "SecurePay transformed how we handle payments. The AI fraud detection caught suspicious activity we would have missed.",
    rating: 5,
  },
  {
    name: "Rahul Patel",
    role: "Freelancer",
    text: "Fast, secure, and incredibly easy to use. I trust SecurePay with all my client payments.",
    rating: 5,
  },
  {
    name: "Anita Desai",
    role: "E-Commerce Manager",
    text: "The real-time alerts and transaction monitoring give me complete peace of mind.",
    rating: 5,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

const Index = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background bg-grid overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 border-b border-border/50 backdrop-blur-xl bg-background/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl text-foreground">SecurePay</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#stats" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Stats</a>
            <a href="#testimonials" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Testimonials</a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className="btn-outline-glow text-sm px-5 py-2">Login</Link>
            <Link to="/register" className="btn-gradient text-sm px-5 py-2">Get Started</Link>
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-foreground">
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl"
          >
            <div className="p-4 space-y-3">
              <a href="#features" onClick={() => setMenuOpen(false)} className="block py-2 text-muted-foreground hover:text-foreground">Features</a>
              <a href="#stats" onClick={() => setMenuOpen(false)} className="block py-2 text-muted-foreground hover:text-foreground">Stats</a>
              <a href="#testimonials" onClick={() => setMenuOpen(false)} className="block py-2 text-muted-foreground hover:text-foreground">Testimonials</a>
              <div className="flex gap-3 pt-2">
                <Link to="/login" className="btn-outline-glow text-sm px-5 py-2 flex-1 text-center">Login</Link>
                <Link to="/register" className="btn-gradient text-sm px-5 py-2 flex-1 text-center">Get Started</Link>
              </div>
            </div>
          </motion.div>
        )}
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Shield className="w-4 h-4" />
              Trusted by 150K+ Users
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              AI Powered{" "}
              <span className="gradient-text">Secure Digital</span>{" "}
              Payments
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg">
              Experience next-generation payment security with AI-driven fraud detection,
              end-to-end encryption, and real-time monitoring.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/register" className="btn-gradient inline-flex items-center gap-2">
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="btn-outline-glow">Login</Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative"
          >
            <div className="absolute inset-0 gradient-primary rounded-3xl blur-3xl opacity-20 animate-pulse-glow" />
            <img
              src={heroImg}
              alt="Secure payment illustration"
              className="relative rounded-3xl shadow-2xl w-full"
              loading="lazy"
            />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl sm:text-4xl font-bold mb-4">
              Built for <span className="gradient-text">Security</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-muted-foreground max-w-2xl mx-auto">
              Enterprise-grade security features designed to protect every transaction.
            </motion.p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="glass-card p-6 group cursor-default"
              >
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4 group-hover:shadow-lg group-hover:shadow-primary/30 transition-shadow">
                  <f.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="font-semibold text-lg mb-2 text-foreground">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section id="stats" className="py-20 px-4">
        <div className="max-w-5xl mx-auto glass-card p-8 sm:p-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                custom={i}
                className="text-center"
              >
                <div className="text-3xl sm:text-4xl font-bold gradient-text mb-2">
                  {s.displayValue ? (
                    <span>{s.prefix}{s.displayValue}</span>
                  ) : (
                    <AnimatedCounter end={s.value} prefix={s.prefix} suffix={s.suffix} />
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.h2
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="text-3xl sm:text-4xl font-bold text-center mb-16"
          >
            Loved by <span className="gradient-text">Users</span>
          </motion.h2>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                className="glass-card p-6"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-warning text-warning" />
                  ))}
                </div>
                <p className="text-muted-foreground mb-4 text-sm leading-relaxed">"{t.text}"</p>
                <div>
                  <p className="font-semibold text-foreground">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground">SecurePay</span>
          </div>
          <p className="text-sm text-muted-foreground">© 2026 SecurePay. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors"><Twitter className="w-5 h-5" /></a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors"><Github className="w-5 h-5" /></a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-colors"><Linkedin className="w-5 h-5" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
