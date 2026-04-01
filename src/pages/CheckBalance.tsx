import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wallet, Lock, Eye, EyeOff, Landmark, IndianRupee, Loader2, ArrowLeft, ShieldCheck, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import AnimatedCounter from "@/components/AnimatedCounter";
import { useAuth } from "@/contexts/AuthContext";

const CheckBalance = () => {
  const navigate = useNavigate();
  const { user, fetchWithAuth } = useAuth();
  const [linkedAccounts, setLinkedAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState<string[]>(Array(6).fill(""));
  const [balanceVisible, setBalanceVisible] = useState(false);
  const [revealedBalance, setRevealedBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchLinkedAccounts();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const fetchLinkedAccounts = async () => {
    setFetchLoading(true);
    setError("");
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/user/profile");
      const data = await res.json();
      if (res.ok) {
        setLinkedAccounts(data.linked_accounts || []);
      } else {
        setError(data.error || "Failed to fetch linked accounts. Please refresh.");
      }
    } catch (err) {
      console.error(err);
      setError("Connectivity issue with the bank servers.");
    } finally {
      setFetchLoading(false);
    }
  };

  const handleCheckBalance = (account: any) => {
    setSelectedAccount(account);
    setShowPin(true);
    setPin(Array(6).fill(""));
    setBalanceVisible(false);
    setError("");
    setTimeout(() => pinRefs.current[0]?.focus(), 100);
  };

  const handlePinChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    if (value && index < 5) pinRefs.current[index + 1]?.focus();
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    if (pin.some(d => d === "")) return;
    
    setLoading(true);
    setError("");
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/bank/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account_number: selectedAccount.account_number, pin: pin.join("") })
      });
      const data = await res.json();
      
      if (res.ok) {
        setRevealedBalance(data.balance);
        setBalanceVisible(true);
        setShowPin(false);
        
        // Hide balance after 7 seconds
        const duration = 7;
        setCountdown(duration);
        
        const countdownInterval = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(countdownInterval);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setBalanceVisible(false);
          setRevealedBalance(null);
          setSelectedAccount(null);
        }, duration * 1000);

      } else {
        setError(data.error || "Incorrect PIN. Please try again.");
      }
    } catch (err) {
      setError("Network error. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-8 pb-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate("/dashboard")}
              className="p-2 rounded-xl bg-muted/50 hover:bg-muted text-muted-foreground transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Check Balance</h1>
              <p className="text-muted-foreground text-sm">Select an account to view nested balance</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider">End-to-End Encrypted</span>
          </div>
        </div>

        {fetchLoading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-muted-foreground animate-pulse">Syncing with banking servers...</p>
          </div>
        ) : error ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-12 text-center space-y-6 border-destructive/20"
          >
            <div className="w-20 h-20 rounded-3xl bg-destructive/10 flex items-center justify-center mx-auto">
              <AlertCircle className="w-10 h-10 text-destructive" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">Sync Error</h2>
              <p className="text-muted-foreground max-w-xs mx-auto text-sm">{error}</p>
            </div>
            <button 
              onClick={fetchLinkedAccounts}
              className="btn-outline-glow px-8 py-3 rounded-xl"
            >
              Retry Sync
            </button>
          </motion.div>
        ) : linkedAccounts.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-12 text-center space-y-6"
          >
            <div className="w-20 h-20 rounded-3xl bg-muted/50 flex items-center justify-center mx-auto">
              <Landmark className="w-10 h-10 text-muted-foreground" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-foreground">No Linked Accounts</h2>
              <p className="text-muted-foreground max-w-xs mx-auto text-sm">
                You haven't linked any bank accounts to your SecurePay profile yet.
              </p>
            </div>
            <button 
              onClick={() => navigate("/link-bank")}
              className="btn-gradient px-8 py-3 rounded-xl"
            >
              Link a Bank Account
            </button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-muted-foreground px-1">Linked Bank Accounts</h3>
            <div className="grid gap-4">
              {linkedAccounts.map((acc, i) => (
                <motion.div 
                  key={acc.account_number} 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ scale: 1.01 }} 
                  className={`glass-card p-5 flex items-center justify-between border-2 transition-all ${
                    selectedAccount?.account_number === acc.account_number && balanceVisible 
                    ? "border-primary/50 bg-primary/5" 
                    : "border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center border border-primary/10">
                      <Landmark className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-foreground">{acc.bank_name}</p>
                      <p className="text-xs font-medium text-muted-foreground tracking-widest">
                        XXXX XXXX {acc.account_number.slice(-4)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {balanceVisible && selectedAccount?.account_number === acc.account_number ? (
                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-2 text-primary">
                          <span className="text-2xl font-black italic">₹</span>
                          <span className="text-2xl font-black tracking-tight">
                            <AnimatedCounter end={revealedBalance || 0} suffix=".00" />
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <div className="h-1 w-16 bg-muted rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: "100%" }}
                              animate={{ width: "0%" }}
                              transition={{ duration: 7, ease: "linear" }}
                              className="h-full bg-primary"
                            />
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground">Auto-hiding in {countdown}s</span>
                        </div>
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleCheckBalance(acc)} 
                        disabled={balanceVisible}
                        className="btn-gradient-outline text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 group"
                      >
                        <Eye className="w-4 h-4 group-hover:scale-110 transition-transform" /> 
                        View Balance
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {showPin && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowPin(false)}
                className="absolute inset-0 bg-background/80 backdrop-blur-md"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.9, y: 20 }} 
                className="glass-card w-full max-w-md p-8 relative z-10"
              >
                <div className="text-center space-y-6">
                  <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto">
                    <Lock className="w-8 h-8 text-primary" />
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-foreground">Secure Verification</h2>
                    <p className="text-sm text-muted-foreground">
                      Enter your 6-digit transaction PIN for <br/>
                      <span className="text-primary font-semibold">{selectedAccount?.bank_name}</span> ending in <span className="text-primary font-semibold">*{selectedAccount?.account_number.slice(-4)}</span>
                    </p>
                  </div>

                  <div className="flex justify-center gap-2 sm:gap-3">
                    {pin.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { pinRefs.current[i] = el; }}
                        type="password"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handlePinChange(i, e.target.value)}
                        onKeyDown={(e) => handlePinKeyDown(i, e)}
                        className="w-10 h-14 sm:w-12 sm:h-16 text-center text-2xl font-bold rounded-2xl bg-muted/40 border-2 border-border/50 text-foreground
                        focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                      />
                    ))}
                  </div>

                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 text-destructive text-xs justify-center"
                    >
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </motion.div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => setShowPin(false)} 
                      className="flex-1 py-3.5 px-4 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 text-sm font-semibold transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleVerify} 
                      disabled={loading || pin.some((d) => d === "")} 
                      className="flex-1 btn-gradient py-3.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50 disabled:shadow-none transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify Identity"}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

export default CheckBalance;
