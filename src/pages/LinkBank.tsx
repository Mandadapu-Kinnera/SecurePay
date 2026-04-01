import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Landmark, ShieldCheck, ChevronDown, Plus, Trash2, Lock, CheckCircle2, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

const banksList = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Punjab National Bank", "Bank of Baroda"];

interface BankAccount {
  id: number;
  holderName: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
  verified: boolean;
  hasPin: boolean;
}

const LinkBank = () => {
  const navigate = useNavigate();
  const { user, fetchWithAuth } = useAuth();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [holderName, setHolderName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [bankName, setBankName] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banksLoading, setBanksLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // PIN creation
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pin, setPin] = useState<string[]>(Array(6).fill(""));
  const [confirmPin, setConfirmPin] = useState<string[]>(Array(6).fill(""));
  const [pinStep, setPinStep] = useState<"create" | "confirm">("create");
  const [pinCreated, setPinCreated] = useState(false);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const confirmPinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otp, setOtp] = useState("");
  const [showOtp, setShowOtp] = useState(false);

  // Change PIN modal/state
  const [showChangePin, setShowChangePin] = useState(false);
  const [currentPin, setCurrentPin] = useState(Array(6).fill(""));
  const [newPin, setNewPin] = useState(Array(6).fill(""));
  const currentPinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const newPinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [pinChangeLoading, setPinChangeLoading] = useState(false);
  const [pinChangeSuccess, setPinChangeSuccess] = useState(false);
  const [upiId, setUpiId] = useState<string | null>(null);

  useEffect(() => {
    fetchBanks();
    fetchUserAccounts();
  }, []);

  const fetchBanks = async () => {
    setBanksLoading(true);
    setErrorMessage("");
    try {
      // Use consistent API URL with fetchWithAuth
      const res = await fetchWithAuth("http://localhost:5000/api/bank/list");

      const data = await res.json();
      console.log("Banks fetched:", data);
      
      if (Array.isArray(data)) {
        setBanks(data);
      } else {
        setErrorMessage("Unexpected response from server while fetching banks.");
      }
    } catch (err) { 
      console.error("Error fetching banks:", err); 
      setErrorMessage("Could not connect to bank database server. Please ensure the backend is running.");
    } finally {
      setBanksLoading(false);
    }
  };

  const fetchUserAccounts = async () => {
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/user/profile");
      const data = await res.json();
      if (res.ok) {
        setAccounts(data.linked_accounts || []);
        setUpiId(data.upi_id || null);
      }
    } catch (err) { console.error(err); }
  };

  const handleFetchHolderName = async () => {
    if (!bankName || !accountNumber || !ifsc) return;
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/bank/verify-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bank_name: bankName, account_number: accountNumber, ifsc_code: ifsc })
      });
      const data = await res.json();
      if (res.ok) {
        setHolderName(data.account_holder_name);
        setVerified(true);
        setShowOtp(true);
      } else {
        setErrorMessage(data.error || "Failed to verify account. Please check details.");
        setVerified(false);
        setShowOtp(false);
      }
    } catch (err) { setErrorMessage("Network error"); }
    setLoading(false);
  };

  const handlePinChange = (index: number, value: string, isConfirm: boolean) => {
    if (!/^\d*$/.test(value)) return;
    const setter = isConfirm ? setConfirmPin : setPin;
    const refs = isConfirm ? confirmPinRefs : pinRefs;
    const current = isConfirm ? confirmPin : pin;
    const newPin = [...current];
    newPin[index] = value.slice(-1);
    setter(newPin);
    if (value && index < 5) refs.current[index + 1]?.focus();
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent, isConfirm: boolean) => {
    const current = isConfirm ? confirmPin : pin;
    const refs = isConfirm ? confirmPinRefs : pinRefs;
    if (e.key === "Backspace" && !current[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handleVerifyLink = async () => {
    if (!otp) {
      setErrorMessage("Please enter the OTP sent to your phone");
      return;
    }
    setLoading(true);
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/bank/link-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          bank_name: bankName, 
          account_number: accountNumber, 
          ifsc_code: ifsc,
          account_holder_name: holderName,
          otp: otp
        })
      });
      const data = await res.json();
      if (res.ok) {
        setVerified(true);
        if (data.upiID) {
          // Display UPI creation message
          setErrorMessage(`Success! ${data.message}`);
        }
        setTimeout(() => {
          setShowForm(false);
          setShowPinSetup(true);
          setShowOtp(false);
          setOtp("");
          setPinStep("create");
          setPin(Array(6).fill(""));
          setConfirmPin(Array(6).fill(""));
        }, 1500);
      } else {
        setErrorMessage(data.error || "Failed to link account. Please try again.");
      }
    } catch (err) { setErrorMessage("Network error"); }
    setLoading(false);
  };

  const handlePinSubmit = async () => {
    if (pinStep === "create") {
      if (pin.every((d) => d !== "")) {
        setPinStep("confirm");
        setTimeout(() => confirmPinRefs.current[0]?.focus(), 100);
      }
    } else {
      if (pin.join("") === confirmPin.join("")) {
        try {
          const res = await fetchWithAuth("http://localhost:5000/api/bank/setup-pin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pin: pin.join("") })
          });
          if (res.ok) {
            setPinCreated(true);
            fetchUserAccounts();
            setTimeout(() => {
              setShowPinSetup(false);
              setPinCreated(false);
            }, 2000);
          }
        } catch (err) { console.error(err); }
      }
    }
  };

  const handleChangePinSubmit = async () => {
    if (currentPin.some(d => d === "") || newPin.some(d => d === "")) {
      setErrorMessage("Please enter both current and new PINs completely.");
      return;
    }
    setPinChangeLoading(true);
    setErrorMessage("");
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/bank/change-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin: currentPin.join(""), newPin: newPin.join("") })
      });
      const data = await res.json();
      if (res.ok) {
        setPinChangeSuccess(true);
        setTimeout(() => {
          setShowChangePin(false);
          setPinChangeSuccess(false);
          setCurrentPin(Array(6).fill(""));
          setNewPin(Array(6).fill(""));
        }, 2000);
      } else {
        setErrorMessage(data.error || "PIN update failed. Please try again.");
      }
    } catch (err) { setErrorMessage("Network error during PIN change."); }
    setPinChangeLoading(false);
  };

  const handlePinInput = (index: number, value: string, type: 'current' | 'new') => {
    if (!/^\d*$/.test(value)) return;
    const digit = value.slice(-1);
    const setter = type === 'current' ? setCurrentPin : setNewPin;
    const refs = type === 'current' ? currentPinRefs : newPinRefs;
    const currentArr = type === 'current' ? currentPin : newPin;
    
    const newArr = [...currentArr];
    newArr[index] = digit;
    setter(newArr);
    
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };

  const removeAccount = (id: number) => {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Link Bank Account</h1>
            <p className="text-muted-foreground text-sm">Manage your bank accounts securely</p>
          </div>
          <div className="flex items-center gap-3">
            {!showForm && !showPinSetup && !showChangePin && (
              <button 
                onClick={() => setShowChangePin(true)} 
                disabled={!upiId || accounts.length === 0}
                className={`btn-outline-glow flex items-center gap-2 text-sm px-4 py-2 ${(!upiId || accounts.length === 0) ? "opacity-50 cursor-not-allowed grayscale pointer-events-none" : ""}`}
              >
                <Lock className="w-4 h-4" /> Change PIN
              </button>
            )}
            {!showForm && !showPinSetup && !showChangePin && (
              <button onClick={() => setShowForm(true)} className="btn-gradient flex items-center gap-2 text-sm px-5 py-2.5">
                <Plus className="w-4 h-4" /> Add Bank
              </button>
            )}
          </div>
        </div>

        {/* Linked Accounts */}
        {accounts.length > 0 && !showPinSetup && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">Your Linked Accounts</h3>
            {accounts.map((acc) => (
              <motion.div key={acc.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                    <Landmark className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{acc.bank_name}</p>
                    <p className="text-xs text-muted-foreground">{acc.account_number.replace(/\d(?=\d{4})/g, "X")} · {acc.ifsc_code}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    {acc.verified && <ShieldCheck className="w-4 h-4 text-success" />}
                    {acc.hasPin && <Lock className="w-4 h-4 text-primary" />}
                  </div>
                  <button onClick={() => removeAccount(acc.id)} className="p-2 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Add Bank Form */}
        <AnimatePresence mode="wait">
          {showForm && (
            <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="glass-card p-8">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center">
                  <Landmark className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">New Bank Account</h2>
                  <p className="text-xs text-muted-foreground">Your data is encrypted end-to-end</p>
                </div>
                <ShieldCheck className="w-6 h-6 text-success ml-auto" />
              </div>

              <div className="space-y-5">
                <div className="relative z-20">
                  <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Bank Name</label>
                  <div className="relative">
                    <select 
                      className="input-glass appearance-none pr-10 cursor-pointer disabled:opacity-50" 
                      value={bankName} 
                      onChange={(e) => { setBankName(e.target.value); setVerified(false); }}
                      disabled={banksLoading}
                    >
                      <option value="" className="bg-card text-foreground">
                        {banksLoading ? "Loading banks..." : "Select Bank"}
                      </option>
                      {banks.length > 0 ? (
                        banks.map((b) => (
                          <option key={b._id} value={b.bankName} className="bg-card text-foreground">
                            {b.bankName}
                          </option>
                        ))
                      ) : (
                        !banksLoading && <option value="" disabled className="bg-card text-foreground italic">No banks found in database</option>
                      )}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Account Number</label>
                  <input type="text" className="input-glass" placeholder="XXXX XXXX XXXX" value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value); setVerified(false); }} />
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-1.5 block">IFSC Code</label>
                  <div className="flex gap-2">
                    <input type="text" className="input-glass" placeholder="SBIN0001234" value={ifsc} onChange={(e) => { setIfsc(e.target.value); setVerified(false); }} />
                    <button 
                      onClick={handleFetchHolderName} 
                      disabled={loading || !bankName || !accountNumber || !ifsc}
                      className="btn-outline-glow text-xs whitespace-nowrap"
                    >
                      {loading ? "..." : "Verify"}
                    </button>
                  </div>
                </div>

                {verified && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Account Holder Name (Fetched)</label>
                      <input type="text" className="input-glass bg-muted/20" value={holderName} readOnly />
                    </div>
                    {showOtp && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Enter 6-digit OTP</label>
                          <input 
                            type="text" 
                            className="input-glass" 
                            placeholder="123456" 
                            maxLength={6} 
                            value={otp} 
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} 
                          />
                          <p className="text-[10px] text-muted-foreground mt-1 italic">* Simulation: Check backend console for OTP</p>
                        </div>
                      </motion.div>
                    )}
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 p-3 rounded-xl bg-success/10 border border-success/20">
                      <ShieldCheck className="w-5 h-5 text-success" />
                      <span className="text-sm text-success font-medium">Bank account verified! Please enter OTP to link.</span>
                    </motion.div>
                  </motion.div>
                )}

                {errorMessage && (
                  <p className="text-destructive text-xs italic">{errorMessage}</p>
                )}

                <div className="flex gap-3">
                  <button onClick={() => { setShowForm(false); setVerified(false); setErrorMessage(""); }} className="btn-outline-glow flex-1">Cancel</button>
                  <button onClick={handleVerifyLink} disabled={!verified || loading} className="btn-gradient flex-1 disabled:opacity-50 disabled:cursor-not-allowed">
                    {loading ? "Linking..." : "Link Account"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* PIN Setup */}
          {showPinSetup && (
            <motion.div key="pin" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="glass-card p-8 text-center">
              {!pinCreated ? (
                <>
                  <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-6">
                    <Lock className="w-8 h-8 text-primary-foreground" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground mb-2">
                    {pinStep === "create" ? "Create Transaction PIN" : "Confirm Your PIN"}
                  </h2>
                  <p className="text-sm text-muted-foreground mb-8">
                    {pinStep === "create"
                      ? "Set a 6-digit PIN to authorize payments"
                      : "Re-enter your PIN to confirm"}
                  </p>

                  <div className="flex justify-center gap-3 mb-6">
                    {(pinStep === "create" ? pin : confirmPin).map((digit, i) => (
                      <motion.input
                        key={`${pinStep}-${i}`}
                        ref={(el) => {
                          if (pinStep === "create") pinRefs.current[i] = el;
                          else confirmPinRefs.current[i] = el;
                        }}
                        type="password"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handlePinChange(i, e.target.value, pinStep === "confirm")}
                        onKeyDown={(e) => handlePinKeyDown(i, e, pinStep === "confirm")}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="w-12 h-14 text-center text-xl font-bold rounded-xl bg-muted/50 border border-border text-foreground
                        focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    ))}
                  </div>

                  {pinStep === "confirm" && confirmPin.every((d) => d !== "") && pin.join("") !== confirmPin.join("") && (
                    <p className="text-destructive text-sm mb-4">PINs do not match. Try again.</p>
                  )}

                  <button onClick={handlePinSubmit} className="btn-gradient w-full max-w-xs mx-auto">
                    {pinStep === "create" ? "Next" : "Set PIN"}
                  </button>
                </>
              ) : (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                  <CheckCircle2 className="w-20 h-20 text-success mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-foreground mb-2">PIN Created!</h2>
                  <p className="text-muted-foreground">Your transaction PIN has been set successfully</p>
                </motion.div>
              )}
            </motion.div>
          )}
          {/* Change PIN Section */}
          {showChangePin && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="glass-card p-8">
              {!pinChangeSuccess ? (
                <>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center">
                      <Lock className="w-6 h-6 text-primary-foreground" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-foreground">Change Transaction PIN</h2>
                      <p className="text-xs text-muted-foreground">Secure your account with a new PIN</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-3 block">Current 6-Digit PIN</label>
                      <div className="flex gap-2">
                        {currentPin.map((digit, i) => (
                          <input
                            key={`curr-${i}`}
                            ref={el => currentPinRefs.current[i] = el}
                            type="password"
                            maxLength={1}
                            value={digit}
                            onChange={e => handlePinInput(i, e.target.value, 'current')}
                            className="w-10 h-12 text-center text-lg font-bold rounded-lg bg-muted/50 border border-border focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-3 block">New 6-Digit PIN</label>
                      <div className="flex gap-2">
                        {newPin.map((digit, i) => (
                          <input
                            key={`new-${i}`}
                            ref={el => newPinRefs.current[i] = el}
                            type="password"
                            maxLength={1}
                            value={digit}
                            onChange={e => handlePinInput(i, e.target.value, 'new')}
                            className="w-10 h-12 text-center text-lg font-bold rounded-lg bg-muted/50 border border-border focus:border-primary focus:ring-1 focus:ring-primary/30 outline-none transition-all"
                          />
                        ))}
                      </div>
                    </div>

                    {errorMessage && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 text-destructive text-xs justify-center"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        {errorMessage}
                      </motion.div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <button onClick={() => { setShowChangePin(false); setErrorMessage(""); }} className="btn-outline-glow flex-1">Cancel</button>
                      <button onClick={handleChangePinSubmit} disabled={pinChangeLoading} className="btn-gradient flex-1">
                        {pinChangeLoading ? "Updating..." : "Update PIN"}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">
                  <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-10 h-10 text-success" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-foreground">PIN Updated!</h3>
                  <p className="text-muted-foreground">Your transaction PIN has been successfully changed.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

export default LinkBank;
