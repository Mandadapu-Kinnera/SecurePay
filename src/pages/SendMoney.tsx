import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, IndianRupee, CheckCircle2, StickyNote, User, Lock, Landmark, Loader2, ShieldAlert, Phone, AtSign, Search, ShieldCheck } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

type PaymentMethod = 'phone' | 'upi' | 'bank';

const SendMoney = () => {
  const { user: authUser, fetchWithAuth } = useAuth();
  const [method, setMethod] = useState<PaymentMethod>('phone');
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  
  // Input fields
  const [receiverPhone, setReceiverPhone] = useState("");
  const [receiverUpi, setReceiverUpi] = useState("");
  const [bankDetails, setBankDetails] = useState({ bank_name: "", ifsc_code: "", account_number: "" });
  
  // Verification states
  const [isVerified, setIsVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  
  const [selectedSenderAccount, setSelectedSenderAccount] = useState("");
  const [linkedAccounts, setLinkedAccounts] = useState<any[]>([]);
  
  // PIN verification
  const [showPin, setShowPin] = useState(false);
  const [pin, setPin] = useState<string[]>(Array(6).fill(""));
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  
  // Status states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successData, setSuccessData] = useState<any>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/user/profile");
      const data = await res.json();
      if (res.ok) {
        setLinkedAccounts(data.linked_accounts || []);
        if (data.linked_accounts?.length > 0) {
          setSelectedSenderAccount(data.linked_accounts[0].account_number);
        }
      } else {
        setErrorMessage(data.error || "Failed to retrieve your account profile.");
      }
    } catch (err) { 
      console.error(err);
      setErrorMessage("System error while retrieving your linked accounts.");
    }
  };

  const handleVerifyRecipient = async () => {
    setVerifying(true);
    setErrorMessage("");
    setIsVerified(false);
    setRecipientName("");
    
    try {
      const token = localStorage.getItem("token");
      let endpoint = "http://localhost:5000/api/bank/verify-recipient";
      let body: any = {};
      
      if (method === 'phone') body.target = receiverPhone;
      else if (method === 'upi') body.target = receiverUpi;
      else if (method === 'bank') {
        endpoint = "http://localhost:5000/api/bank/verify-bank-recipient";
        body = bankDetails;
      }
      
      const res = await fetchWithAuth(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      
      const data = await res.json();
      if (res.ok) {
        setRecipientName(data.name);
        setIsVerified(true);
      } else {
        setErrorMessage(data.error || "Identity could not be verified.");
      }
    } catch (err) {
      setErrorMessage("Network error during verification.");
    } finally {
      setVerifying(false);
    }
  };

  const handleProceed = () => {
    if (!amount || !isVerified || !selectedSenderAccount) return;
    setErrorMessage("");
    setShowPin(true);
    setPin(Array(6).fill(""));
    setTimeout(() => pinRefs.current[0]?.focus(), 100);
  };

  const handlePinChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    setErrorMessage("");
    if (value && index < 5) pinRefs.current[index + 1]?.focus();
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleConfirmSend = async () => {
    if (pin.some(d => d === "")) return;
    
    setLoading(true);
    setErrorMessage("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetchWithAuth("http://localhost:5000/api/bank/transfer", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ 
          pin: pin.join(""),
          sender_account: selectedSenderAccount,
          receiver_phone: receiverPhone,
          receiver_upi: receiverUpi,
          receiver_bank_details: bankDetails,
          amount: Number(amount),
          description: note,
          method
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessData(data);
        setShowPin(false);
      } else {
        setErrorMessage(data.error || "Transfer failed");
        setPin(Array(6).fill(""));
        setTimeout(() => pinRefs.current[0]?.focus(), 100);
      }
    } catch (err) { setErrorMessage("Network error occurred"); }
    setLoading(false);
  };

  const handleReset = () => {
    setSuccessData(null);
    setAmount("");
    setReceiverPhone("");
    setReceiverUpi("");
    setBankDetails({ bank_name: "", ifsc_code: "", account_number: "" });
    setIsVerified(false);
    setRecipientName("");
    setNote("");
    setPin(Array(6).fill(""));
    setShowPin(false);
    setErrorMessage("");
  };

  const canProceed = isVerified && amount && Number(amount) > 0 && selectedSenderAccount;

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6 pb-20">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Secure Transfer</h1>
          <p className="text-muted-foreground text-sm">Transfer money securely via Phone, UPI, or Bank Account</p>
        </div>

        <AnimatePresence mode="wait">
          {!successData && !showPin ? (
            <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
              
              {/* Transfer Method Tabs */}
              <div className="flex p-1 bg-muted/30 rounded-2xl border border-border/50">
                {(['phone', 'upi', 'bank'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => { setMethod(m); setIsVerified(false); setRecipientName(""); setErrorMessage(""); }}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                      method === m ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {m === 'phone' && <Phone className="w-3.5 h-3.5" />}
                    {m === 'upi' && <AtSign className="w-3.5 h-3.5" />}
                    {m === 'bank' && <Landmark className="w-3.5 h-3.5" />}
                    {m}
                  </button>
                ))}
              </div>

              <div className="glass-card p-8 space-y-6">
                {/* Sender account selection */}
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3 block">From Account</label>
                  <div className="flex flex-col gap-3">
                    {linkedAccounts.map((acc) => (
                      <button
                        key={acc.account_number}
                        onClick={() => setSelectedSenderAccount(acc.account_number)}
                        className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                          selectedSenderAccount === acc.account_number
                            ? "border-primary bg-primary/5 shadow-[0_0_20px_rgba(var(--primary-rgb),0.1)]"
                            : "border-border/50 bg-muted/10 hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selectedSenderAccount === acc.account_number ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                            <Landmark className="w-5 h-5" />
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-bold text-foreground">{acc.bank_name}</p>
                            <p className="text-[10px] font-mono text-muted-foreground tracking-tighter">**** {acc.account_number.slice(-4)}</p>
                          </div>
                        </div>
                        {selectedSenderAccount === acc.account_number && (
                          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5 text-primary-foreground" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recipient Input Area */}
                <div className="space-y-4">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-1 block">Recipient Details</label>
                  
                  {method === 'phone' && (
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input 
                        value={receiverPhone} 
                        onChange={(e) => { setReceiverPhone(e.target.value); setIsVerified(false); }} 
                        className="input-glass pl-12 h-14 text-lg" 
                        placeholder="Enter mobile number" 
                      />
                    </div>
                  )}

                  {method === 'upi' && (
                    <div className="relative">
                      <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <input 
                        value={receiverUpi} 
                        onChange={(e) => { setReceiverUpi(e.target.value); setIsVerified(false); }} 
                        className="input-glass pl-12 h-14 text-lg" 
                        placeholder="username@securepay" 
                      />
                    </div>
                  )}

                  {method === 'bank' && (
                    <div className="space-y-3">
                      <input 
                        value={bankDetails.bank_name} 
                        onChange={(e) => { setBankDetails({...bankDetails, bank_name: e.target.value}); setIsVerified(false); }} 
                        className="input-glass h-12" 
                        placeholder="Bank Name (e.g. SBI, HDFC)" 
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input 
                          value={bankDetails.ifsc_code} 
                          onChange={(e) => { setBankDetails({...bankDetails, ifsc_code: e.target.value.toUpperCase()}); setIsVerified(false); }} 
                          className="input-glass h-12 uppercase" 
                          placeholder="IFSC Code" 
                        />
                        <input 
                          value={bankDetails.account_number} 
                          onChange={(e) => { setBankDetails({...bankDetails, account_number: e.target.value}); setIsVerified(false); }} 
                          className="input-glass h-12" 
                          placeholder="Account Number" 
                        />
                      </div>
                    </div>
                  )}

                  {/* Identity Verification Feedback */}
                  <AnimatePresence>
                    {isVerified && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }} 
                        animate={{ opacity: 1, height: 'auto' }} 
                        className="p-4 rounded-2xl bg-success/10 border border-success/30 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-success flex items-center justify-center">
                            <User className="w-4 h-4 text-success-foreground" />
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-success">Verified Name</p>
                            <p className="text-sm font-bold text-foreground">{recipientName}</p>
                          </div>
                        </div>
                        <CheckCircle2 className="w-5 h-5 text-success" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {!isVerified && (
                    <button
                      onClick={handleVerifyRecipient}
                      disabled={verifying || (method === 'phone' && !receiverPhone) || (method === 'upi' && !receiverUpi) || (method === 'bank' && (!bankDetails.account_number || !bankDetails.bank_name))}
                      className="w-full py-3 rounded-xl bg-muted/50 border border-border border-dashed text-sm font-bold flex items-center justify-center gap-2 hover:bg-muted transition-colors disabled:opacity-50"
                    >
                      {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                      Verify Recipient Identity
                    </button>
                  )}
                </div>

                {/* Amount Section */}
                <div className="space-y-4 pt-4 border-t border-border/50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">Transfer Amount</label>
                      <div className="relative">
                        <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary" />
                        <input 
                          type="number" 
                          value={amount} 
                          onChange={(e) => setAmount(e.target.value)} 
                          className="input-glass pl-12 h-14 text-2xl font-black text-foreground" 
                          placeholder="0.00" 
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">Payment Note</label>
                      <div className="relative">
                        <StickyNote className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <input value={note} onChange={(e) => setNote(e.target.value)} className="input-glass pl-12 h-14" placeholder="What's this for?" />
                      </div>
                    </div>
                  </div>
                </div>

                {errorMessage && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 text-destructive text-xs font-bold font-mono">
                    <ShieldAlert className="shrink-0 w-4 h-4" />
                    {errorMessage}
                  </div>
                )}

                <button 
                  onClick={handleProceed} 
                  disabled={!canProceed || loading} 
                  className="btn-gradient w-full py-5 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-primary/20 disabled:opacity-50 disabled:grayscale transition-all active:scale-[0.98]"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Send className="w-5 h-5" /> Secure Authorize Transfer</>}
                </button>
              </div>
            </motion.div>
          ) : showPin && !successData ? (
            <motion.div key="pin" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="glass-card p-10 text-center relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-3xl -z-10" />
               
              <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-8">
                <Lock className="w-10 h-10 text-primary" />
              </div>
              <h2 className="text-2xl font-black text-foreground mb-2 tracking-tight">Security Shield</h2>
              <p className="text-sm text-muted-foreground mb-8">
                Authorizing <span className="text-primary font-black italic">₹{Number(amount).toLocaleString()}</span> transfer to <br/>
                <span className="text-foreground font-bold">{recipientName}</span>
              </p>

              <div className="flex justify-center gap-3 mb-10">
                {pin.map((digit, i) => (
                  <motion.input
                    key={i}
                    ref={(el) => { pinRefs.current[i] = el; }}
                    type="password"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handlePinChange(i, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(i, e)}
                    className="w-12 h-16 text-center text-3xl font-black rounded-2xl bg-muted/40 border-2 border-border/50 text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  />
                ))}
              </div>

              {errorMessage && (
                <div className="mb-8 p-3 rounded-xl bg-destructive/10 text-destructive text-xs font-black">
                  {errorMessage}
                </div>
              )}

              <div className="flex gap-4">
                <button onClick={() => { setShowPin(false); setPin(Array(6).fill("")); setErrorMessage(""); }} disabled={loading} className="flex-1 py-4 px-6 rounded-2xl border-2 border-border font-bold hover:bg-muted transition-colors">Abort</button>
                <button 
                  onClick={handleConfirmSend} 
                  disabled={pin.some((d) => d === "") || loading} 
                  className="btn-gradient flex-[2] flex items-center justify-center gap-3 shadow-lg shadow-primary/25 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Confirm & Send"}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-12 text-center relative overflow-hidden bg-success/[0.02]">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-success/10 blur-3xl rounded-full -z-10" />
              
              <motion.div 
                initial={{ scale: 0, rotate: -45 }} 
                animate={{ scale: 1, rotate: 0 }} 
                transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.2 }}
                className="w-24 h-24 rounded-full bg-success/20 border-4 border-success flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(34,197,94,0.3)]"
              >
                <CheckCircle2 className="w-12 h-12 text-success" />
              </motion.div>

              <h2 className="text-3xl font-black text-foreground mb-3 tracking-tighter">Transfer Successful!</h2>
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-4xl font-black italic text-primary">₹</span>
                <span className="text-4xl font-black tracking-tighter text-primary">{Number(amount).toLocaleString()}</span>
              </div>
              <p className="text-muted-foreground font-semibold mb-8">
                Sent to <span className="text-foreground font-bold">{recipientName}</span>
              </p>

              <div className="space-y-4 max-w-sm mx-auto mb-10">
                <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 text-left space-y-3">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    <span>Recipient</span>
                    <span className="text-foreground">{recipientName}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    <span>Transaction ID</span>
                    <span className="text-foreground font-mono">{successData?.transactionId}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    <span>Security Status</span>
                    <span className="text-success flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> SECURED</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 justify-center">
                <button onClick={handleReset} className="btn-gradient px-10 py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all">Send Another</button>
                <button onClick={() => window.location.href='/dashboard'} className="px-10 py-4 rounded-2xl bg-muted border border-border font-bold hover:bg-muted/70 transition-all">Dashboard</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

export default SendMoney;
