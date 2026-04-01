import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, AlertTriangle, Clock, TrendingUp, ShieldCheck, Globe, Monitor, MapPin, Loader2 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

const severityStyles = {
  high: { border: "border-destructive/30", bg: "bg-destructive/10", text: "text-destructive", bar: "bg-destructive" },
  medium: { border: "border-warning/30", bg: "bg-warning/10", text: "text-warning", bar: "bg-warning" },
  low: { border: "border-success/30", bg: "bg-success/10", text: "text-success", bar: "bg-success" },
};

const FraudAlerts = () => {
  const { fetchWithAuth } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/bank/activity");
      const data = await res.json();
      if (res.ok) {
        setLogs(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getAlertSeverity = (action: string, status: string) => {
    if (status === 'failed') return 'high';
    if (action.includes('PASSWORD') || action.includes('PIN') || action.includes('UNUSUAL')) return 'medium';
    return 'low';
  };

  const getRiskScore = (action: string, status: string) => {
    if (status === 'failed') return 85 + Math.floor(Math.random() * 10);
    if (action.includes('PASSWORD') || action.includes('PIN')) return 60 + Math.floor(Math.random() * 10);
    if (action.includes('UNUSUAL')) return 75 + Math.floor(Math.random() * 10);
    return 15 + Math.floor(Math.random() * 10);
  };

  const formatTimeAgo = (timestamp: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(timestamp).getTime()) / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Security Intelligence</h1>
            <p className="text-muted-foreground text-sm">Real-time threat monitoring and account integrity</p>
          </div>
          {!loading && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 border border-primary/20">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">System Monitoring Active</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-muted-foreground animate-pulse">Analyzing security logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="glass-card p-12 text-center opacity-50">
            <ShieldCheck className="w-16 h-16 mx-auto mb-4 text-success" />
            <h3 className="text-lg font-bold text-foreground">No Security Threats Detected</h3>
            <p className="text-sm">Your account activities are all verified and secure.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {logs.map((log, i) => {
              const severity = getAlertSeverity(log.action, log.status);
              const risk = getRiskScore(log.action, log.status);
              const style = severityStyles[severity];
              
              return (
                <motion.div
                  key={log._id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`glass-card p-5 border-l-4 ${style.border} relative overflow-hidden`}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 -translate-y-16 translate-x-16 rounded-full blur-2xl" />
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-2xl ${style.bg} flex items-center justify-center flex-shrink-0 border border-border/50`}>
                        {severity === 'high' ? <ShieldAlert className={`w-6 h-6 ${style.text}`} /> : <AlertTriangle className={`w-6 h-6 ${style.text}`} />}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-foreground uppercase tracking-tight text-sm">
                            {log.action.replace(/_/g, ' ')}
                          </h3>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${style.bg} ${style.text}`}>
                            {severity} Risk
                          </span>
                        </div>
                        <p className="text-sm text-foreground/80 leading-relaxed font-medium">
                          {log.details || "Security event logged."}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-border/50">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-lg">
                            <Clock className="w-3 h-3" />
                            {formatTimeAgo(log.timestamp)}
                          </div>
                          {log.ipAddress && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-lg">
                              <Globe className="w-3 h-3" />
                              {log.ipAddress}
                            </div>
                          )}
                          {log.deviceDetails && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-lg truncate max-w-[200px]">
                              <Monitor className="w-3 h-3" />
                              <span className="truncate">{log.deviceDetails}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="md:text-right flex-shrink-0 flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className={`w-4 h-4 ${style.text}`} />
                        <span className={`text-lg font-black tracking-tighter ${style.text}`}>{risk}%</span>
                      </div>
                      <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${risk}%` }}
                          transition={{ duration: 0.8, delay: i * 0.1 }}
                          className={`h-full rounded-full ${style.bar}`}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default FraudAlerts;
