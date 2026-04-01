import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

const OTPVerification = () => {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [timer, setTimer] = useState(30);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(timer - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    const otpCode = otp.join("");
    if (otpCode.length < 6) {
      setError("Please enter all 6 digits");
      return;
    }

    const email = localStorage.getItem("pending_email");
    if (!email) {
      setError("Session expired. Please register again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:5000/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpCode }),
      });

      let data;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const textArea = await response.text();
        data = { error: textArea || "The server encountered an error. Please try again later." };
      }

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error(data.error || "Too many verification attempts. Please slow down.");
        }
        throw new Error(data.error || "Verification failed");
      }

      // Success
      localStorage.removeItem("pending_email");
      window.location.href = "/login";
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background bg-grid px-4 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full bg-primary/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-card p-8 w-full max-w-md text-center relative z-10"
      >
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
            <Wallet className="w-6 h-6 text-primary-foreground" />
          </div>
        </Link>

        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="w-8 h-8 text-primary-foreground" />
        </div>

        <h1 className="text-2xl font-bold text-foreground mb-2">Verify Your Identity</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Enter the 6-digit code sent to your registered device
        </p>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
            {error}
          </div>
        )}

        <div className="flex justify-center gap-3 mb-8">
          {otp.map((digit, i) => (
            <motion.input
              key={i}
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="w-12 h-14 text-center text-xl font-bold rounded-xl bg-muted/50 border border-border text-foreground
              focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all"
            />
          ))}
        </div>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="btn-gradient w-full mb-4 flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
          ) : (
            "Verify"
          )}
        </button>

        <p className="text-sm text-muted-foreground">
          {timer > 0 ? (
            <>Resend code in <span className="text-primary font-medium">{timer}s</span></>
          ) : (
            <button onClick={() => setTimer(30)} className="text-primary hover:underline font-medium">
              Resend Code
            </button>
          )}
        </p>
      </motion.div>
    </div>
  );
};

export default OTPVerification;
