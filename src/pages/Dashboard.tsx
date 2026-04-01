import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Download,
  Landmark,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  ShieldAlert,
  Wallet,
  Eye,
  Lock,
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const { user, fetchWithAuth } = useAuth();
  const navigate = useNavigate();
  const [linkedAccounts, setLinkedAccounts] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
    } else {
      fetchProfile();
      fetchActivity();
    }
  }, [navigate]);

  const fetchProfile = async () => {
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/user/profile");
      const data = await res.json();
      if (res.ok) {
        setLinkedAccounts(data.linked_accounts || []);
      }
    } catch (err) { console.error(err); }
  };

  const fetchActivity = async () => {
    try {
      const [logsRes, transRes] = await Promise.all([
        fetchWithAuth("http://localhost:5000/api/bank/activity"),
        fetchWithAuth("http://localhost:5000/api/bank/history")
      ]);
      
      if (logsRes.ok && transRes.ok) {
        const logsData = await logsRes.json();
        const transData = await transRes.json();
        
        const logsArr = Array.isArray(logsData) ? logsData : [];
        const transArr = Array.isArray(transData) ? transData : [];
        
        const currentUserId = user?._id?.toString();

        const combined = [
          ...logsArr
            .filter((l: any) => !['MONEY_SENT', 'MONEY_RECEIVED'].includes(l.action))
            .map((l: any) => ({ 
              ...l, 
              itemType: 'activity',
              action: l.action || 'ACTIVITY',
              details: l.details || 'No details',
              timestamp: l.timestamp || new Date()
            })),
          ...transArr.map((t: any) => {
            const isSender = (t.sender_id || t.senderId)?.toString() === currentUserId;
            return {
              ...t,
              itemType: 'transaction',
              action: isSender ? 'MONEY_TRANSFER' : 'MONEY_RECEIVED',
              details: t.description || t.label || `Transfer of ₹${t.amount || 0}`,
              timestamp: t.timestamp || new Date()
            };
          })
        ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        
        setActivityLogs(combined.slice(0, 10)); // Top 10 for dashboard
      }
    } catch (err) { console.error("Dashboard fetch error:", err); }
  };


  const riskLevel = 15;

  const quickActions = [
    { icon: Send, label: "Send", color: "from-primary to-accent", path: "/send-money" },
    { icon: Eye, label: "Check Balance", color: "from-success to-emerald-400", path: "/check-balance" },
    { icon: Landmark, label: "Add Bank", color: "from-warning to-amber-400", path: "/link-bank" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground text-sm">Welcome back, {user?.name?.split(" ")[0] || "User"}</p>
          </div>
          {linkedAccounts.length > 0 && (
             <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/30 border border-border">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                <span className="text-xs font-medium text-muted-foreground">{linkedAccounts[0].bank_name} Linked</span>
             </div>
          )}
        </div>

        {/* Balance + Quick Actions */}
        <div className="grid lg:grid-cols-3 gap-6">
          <motion.div
            whileHover={{ scale: 1.01 }}
            className="lg:col-span-2 glass-card p-6 relative overflow-hidden flex flex-col justify-center"
          >
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-primary/10 blur-3xl" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Wallet className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium">Secure Balance</span>
                </div>
              </div>

              {/* Always show Reveal Balance button that redirects to Check Balance page */}
              <div className="py-4">
                <button 
                  onClick={() => navigate("/check-balance")}
                  className="btn-gradient flex items-center gap-2 px-6"
                  disabled={linkedAccounts.length === 0}
                >
                  <Eye className="w-4 h-4" /> {linkedAccounts.length === 0 ? "No Bank Linked" : "Reveal Balance"}
                </button>
                <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Securely view your balance in the Check Balance module
                </p>
              </div>
            </div>
          </motion.div>

          <div className="glass-card p-6">
            <h3 className="text-sm font-medium text-muted-foreground mb-4">Quick Actions</h3>
            <div className="grid grid-cols-3 gap-3">
              {quickActions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => navigate(a.path)}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-muted/50 transition-colors group"
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center group-hover:shadow-lg transition-shadow`}>
                    <a.icon className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium">{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Transactions + Fraud Risk */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 glass-card p-6 min-h-[400px]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-foreground">Activity Logs</h3>
              <button onClick={() => navigate("/transactions")} className="text-xs text-primary font-medium hover:underline">View All</button>
            </div>
            <div className="space-y-4">
              {activityLogs.length > 0 ? activityLogs.map((log, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }} 
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={log._id} 
                  className="flex items-start gap-3 p-3 rounded-xl hover:bg-muted/30 transition-colors border border-transparent hover:border-border"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    log.action.includes('LINK') ? 'bg-primary/10 text-primary' :
                    log.action.includes('TRANSFER') ? 'bg-primary/10 text-primary' :
                    log.action.includes('RECEIVED') ? 'bg-success/10 text-success' : 
                    log.action.includes('BALANCE') ? 'bg-amber-500/10 text-amber-500' : 'bg-muted text-muted-foreground'
                  }`}>
                    {log.action.includes('TRANSFER') ? <ArrowUpRight className="w-5 h-5" /> : 
                     log.action.includes('RECEIVED') ? <ArrowDownLeft className="w-5 h-5" /> :
                     log.action.includes('BALANCE') ? <Eye className="w-5 h-5" /> :
                     <Landmark className="w-5 h-5" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-foreground">
                        {log.action === 'MONEY_TRANSFER' ? "Money Sent" : 
                         log.action === 'MONEY_RECEIVED' ? "Money Received" : 
                         (log.action || 'Unknown').replace(/_/g, ' ')}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{new Date(log.timestamp).toLocaleDateString()} · {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{log.details}</p>
                  </div>
                </motion.div>
              )) : (
                <div className="h-64 flex flex-col items-center justify-center text-center opacity-50">
                  <ShieldAlert className="w-12 h-12 mb-3" />
                  <p className="text-sm">No activity logs found</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <ShieldAlert className="w-5 h-5 text-primary" />
                <h3 className="font-semibold text-foreground">Fraud Risk Analysis</h3>
              </div>
              <div className="relative w-full h-3 rounded-full bg-muted overflow-hidden mb-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${riskLevel}%` }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="h-full rounded-full bg-gradient-to-r from-success via-warning to-destructive"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Current Level: <span className="text-success font-bold">Secure ({riskLevel}%)</span>
              </p>
              <p className="text-[10px] text-muted-foreground mt-2 italic">Continuous monitoring active</p>
            </div>

            <div className="glass-card p-6">
               <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground">Linked Banks</h3>
                  <button onClick={() => navigate("/link-bank")} className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors">
                    +
                  </button>
               </div>
               <div className="space-y-3">
                 {linkedAccounts.map(acc => (
                   <div key={acc.account_number} className="flex items-center gap-3 p-2 rounded-lg bg-muted/20 border border-border/50">
                     <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                       <Landmark className="w-4 h-4 text-primary-foreground" />
                     </div>
                     <div className="flex-1 overflow-hidden">
                       <p className="text-xs font-bold text-foreground truncate">{acc.bank_name}</p>
                       <p className="text-[10px] text-muted-foreground">**** {acc.account_number.slice(-4)}</p>
                     </div>
                   </div>
                 ))}
                 {linkedAccounts.length === 0 && (
                   <p className="text-xs text-center py-4 text-muted-foreground">No banks linked yet</p>
                 )}
               </div>
            </div>
          </div>
        </div>
      </div>

    </DashboardLayout>
  );
};

export default Dashboard;
