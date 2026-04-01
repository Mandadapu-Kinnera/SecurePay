import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Landmark,
  Send,
  ArrowLeftRight,
  ShieldAlert,
  Settings,
  LogOut,
  Bell,
  X,
  ChevronLeft,
  Wallet,
  Eye,
  ShieldCheck,
  CheckCheck,
  AlertCircle,
  Clock,
  Menu,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const navItems = [
  { title: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { title: "Link Bank", icon: Landmark, path: "/link-bank" },
  { title: "Send Money", icon: Send, path: "/send-money" },
  { title: "Check Balance", icon: Eye, path: "/check-balance" },
  { title: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  { title: "Fraud Alerts", icon: ShieldAlert, path: "/fraud-alerts" },
  { title: "Settings", icon: Settings, path: "/settings" },
];

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, logout, fetchWithAuth } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/user/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) { console.error("Error fetching notifications:", err); }
  };

  const markAsRead = async (id: string) => {
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/user/notifications/${id}/read`, {
        method: 'PUT'
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      }
    } catch (err) { console.error(err); }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/user/notifications/read-all`, {
        method: 'PUT'
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      }
    } catch (err) { console.error(err); }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const getInitials = (name: string) => {
    if (!name) return "";
    const names = name.split(" ");
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return names[0][0].toUpperCase();
  };

  return (
    <div className="min-h-screen flex bg-background bg-grid">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen z-50 flex flex-col transition-all duration-300 ${
          collapsed ? "w-20" : "w-64"
        } ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
        style={{ background: "hsl(222 47% 8%)" }}
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          {!collapsed && (
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <Wallet className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg text-foreground">SecurePay</span>
            </Link>
          )}
          {collapsed && (
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center mx-auto">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? "gradient-primary text-primary-foreground shadow-lg"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "" : "group-hover:text-primary"}`} />
                {!collapsed && <span className="font-medium text-sm">{item.title}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 w-full transition-all"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform ${collapsed ? "rotate-180" : ""}`} />
            {!collapsed && <span className="font-medium text-sm">Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top navbar */}
        <header className="sticky top-0 z-30 border-b border-border backdrop-blur-xl bg-background/80">
          <div className="flex items-center justify-between px-4 lg:px-6 h-16">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-4 ml-auto relative">
              {/* Notification Dropdown */}
              <div className="relative">
                <button 
                  onClick={() => {
                    if (!notifOpen && unreadCount > 0) markAllAsRead();
                    setNotifOpen(!notifOpen);
                  }}
                  className="relative p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-[10px] font-black flex items-center justify-center text-white border-2 border-background shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-3 w-80 sm:w-96 glass-card shadow-2xl z-50 overflow-hidden border-border/40"
                      >
                        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/5">
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            <h3 className="font-bold text-sm tracking-tight text-foreground">Security Alerts</h3>
                          </div>
                          {unreadCount > 0 && (
                            <button 
                              onClick={markAllAsRead}
                              className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                            >
                              Mark all as read
                            </button>
                          )}
                        </div>
                        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center bg-muted/5">
                              <ShieldCheck className="w-10 h-10 mx-auto mb-2 text-muted-foreground/30" />
                              <p className="text-xs text-muted-foreground font-medium">Your account is secure. No alerts found.</p>
                            </div>
                          ) : (
                            notifications.map((n) => (
                              <div 
                                key={n._id}
                                onClick={() => !n.isRead && markAsRead(n._id)}
                                className={`p-4 border-b border-border/50 transition-colors cursor-pointer group relative ${!n.isRead ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/30'}`}
                              >
                                {!n.isRead && (
                                  <div className="absolute top-4 left-0 w-1 h-8 bg-destructive rounded-r-full shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
                                )}
                                <div className="flex gap-3">
                                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${n.severity === 'high' ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-warning/10 border-warning/20 text-warning'}`}>
                                    <AlertCircle className="w-5 h-5" />
                                  </div>
                                  <div className="flex-1 space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className={`text-xs font-black uppercase tracking-tight leading-none ${!n.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>{n.title}</p>
                                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />}
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed font-medium line-clamp-2">{n.message}</p>
                                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 pt-1">
                                      <Clock className="w-3 h-3" />
                                      {new Date(n.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                                    </div>
                                  </div>
                                </div>
                                {!n.isRead && (
                                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <div className="p-1 rounded-full bg-primary/10 text-primary">
                                      <CheckCheck className="w-3 h-3" />
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                        <Link 
                          to="/fraud-alerts" 
                          onClick={() => setNotifOpen(false)}
                          className="block p-3 text-center text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-muted/10 hover:bg-muted/20 transition-colors border-t border-border"
                        >
                          View Full Intelligence Report
                        </Link>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground border-2 border-background shadow-lg">
                {getInitials(user?.name || "User")}
              </div>
              <button
                onClick={logout}
                className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-muted/50 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
