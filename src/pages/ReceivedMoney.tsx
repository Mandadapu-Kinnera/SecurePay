import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, Landmark, ShieldAlert } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

const ReceivedMoney = () => {
  const { user: authUser } = useAuth();
  const [receivedLogs, setReceivedLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchActivity();
  }, []);

  const fetchActivity = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { "Authorization": `Bearer ${token}` } };
      
      const [transRes] = await Promise.all([
        fetch("http://localhost:5000/api/bank/history", config)
      ]);

      const transData = await transRes.json();

      if (transRes.ok && Array.isArray(transData)) {
        // Filter transactions where type is 'credit' (received transactions)
        const receivedTransactions = transData.filter((t: any) => t.type === 'credit');

        setReceivedLogs(receivedTransactions);
      } else {
        setReceivedLogs([]);
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const maskValue = (item: any) => {
    const method = item.method?.toLowerCase();
    
    if (method === 'upi') {
      // For UPI, since sender UPI is not stored in transaction, show generic
      return 'UPI Transfer';
    }
    if (method === 'phone') {
      const phone = item.masked_sender_phone || item.sender_phone || "";
      if (phone.length > 6) {
        return `${phone.slice(0, -6)}***`;
      }
      return phone;
    }
    if (method === 'bank') {
      const acc = item.sender_account || "";
      if (acc.length > 4) {
        return `**** **** ${acc.slice(-4)}`;
      }
      return acc;
    }
    return "";
  };

  const total = receivedLogs.reduce((sum, item) => {
    const amount = item.amount || parseInt(item.details?.match(/₹(\d+)/)?.[1] || "0");
    return sum + amount;
  }, 0);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Received Money</h1>
          <p className="text-muted-foreground text-sm">Track all incoming payments securely</p>
        </div>

        {/* Total received card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-success/10 blur-3xl rounded-full" />
          <p className="text-sm text-muted-foreground mb-1">Total Received (All Time)</p>
          <p className="text-3xl font-bold text-success">+₹{total.toLocaleString()}</p>
        </motion.div>

        {/* Transaction list */}
        <div className="glass-card p-6 space-y-1">
          <h3 className="font-semibold text-foreground mb-4">Recent Credit History</h3>
          <div className="space-y-4">
            {receivedLogs.length > 0 ? receivedLogs.map((log, index) => {
              const amount = log.amount || log.details?.match(/₹(\d+)/)?.[1] || "0";
              const sender = log.sender_name || 'Unknown Sender';
              const method = log.method ? 
                log.method.toLowerCase() === 'bank' ? 'via Bank Transfer' :
                `via ${log.method.charAt(0).toUpperCase() + log.method.slice(1).toLowerCase()}` : "";
              const masked = maskValue(log);

              return (
                <motion.div
                  key={log._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-success/15 flex items-center justify-center">
                      <ArrowDownLeft className="w-5 h-5 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Received from {sender} {method}
                      </p>
                      {masked && <p className="text-[10px] font-mono text-muted-foreground">{masked}</p>}
                      <p className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleDateString()} · {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-success">+₹{Number(amount).toLocaleString()}</p>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ShieldAlert className="w-3 h-3" /> VERIFIED
                    </div>
                  </div>
                </motion.div>
              );
            }) : (
              <div className="h-64 flex flex-col items-center justify-center text-center opacity-50">
                 <Landmark className="w-12 h-12 mb-3" />
                 <p className="text-sm">No credit history found yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ReceivedMoney;
