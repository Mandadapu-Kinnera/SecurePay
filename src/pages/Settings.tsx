import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User as UserIcon, Lock, Smartphone, Trash2, Shield } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

interface Session {
  _id: string;
  deviceDetails: string;
  os: string;
  browser: string;
  ipAddress: string;
  lastActive: string;
  isActive: boolean;
}

const SettingsPage = () => {
  const { user, fetchWithAuth, logout } = useAuth();
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [profile, setProfile] = useState({ 
    full_name: user?.name || "", 
    email: user?.email || "", 
    phone: user?.phone || "" 
  });
  const [sessions, setSessions] = useState<Session[]>([]);
  const [passwordState, setPasswordState] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchSettingsData = async () => {
    try {
      const [profileRes, sessionsRes] = await Promise.all([
        fetchWithAuth("http://localhost:5000/api/user/profile"),
        fetchWithAuth("http://localhost:5000/api/user/sessions")
      ]);

      const profileData = await profileRes.json();
      const sessionsData = await sessionsRes.json();

      if (profileRes.ok) setProfile(profileData);
      if (sessionsRes.ok) setSessions(sessionsData);
    } catch (err) {
      console.error("Failed to fetch settings", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, []);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    try {
      const res = await fetchWithAuth("http://localhost:5000/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordState.currentPassword,
          newPassword: passwordState.newPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess("Password updated successfully!");
        setPasswordState({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setError("");
      } else {
        setError(data.error || "Password update failed");
        setSuccess("");
      }
    } catch (err) {
      setError("Network error or unexpected issue.");
      setSuccess("");
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:5000/api/user/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        setSessions(sessions.filter(s => s._id !== sessionId));
        setSuccess("Session revoked successfully.");
      }
    } catch (err) {
      console.error("Failed to revoke session", err);
    }
  };

  if (loading) return <DashboardLayout><div>Loading settings...</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6 pb-20">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground text-sm">Manage your account preferences</p>
        </div>

        {error && <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">{error}</div>}
        {success && <div className="p-3 rounded-lg bg-success/10 border border-success/20 text-success text-sm">{success}</div>}

        {/* Profile */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <UserIcon className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Profile Information</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Full Name</label>
              <input className="input-glass bg-muted/20" value={profile.full_name} readOnly />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">SecurePay UPI ID</label>
              <div className="relative">
                {(profile as any).linked_accounts && (profile as any).linked_accounts.length > 0 && (profile as any).upi_id ? (
                  <>
                    <input className="input-glass bg-primary/10 border-primary/30 text-primary font-bold" value={(profile as any).upi_id} readOnly />
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText((profile as any).upi_id);
                        setSuccess("UPI ID copied to clipboard!");
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] bg-primary text-primary-foreground px-2 py-1 rounded"
                    >
                      COPY
                    </button>
                  </>
                ) : (
                  <input className="input-glass bg-muted/20 border-border/50 text-muted-foreground italic" value="Link a bank to generate UPI ID" readOnly />
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Email</label>
              <input className="input-glass bg-muted/20" value={profile.email} readOnly />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Phone Number</label>
              <input className="input-glass bg-muted/20" value={profile.phone} readOnly />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">Note: Profile details are synchronized with your official documents and cannot be edited online.</p>
        </motion.div>

        {/* Change Password */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Change Password</h2>
          </div>
          <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Current Password</label>
              <input 
                type="password" 
                className="input-glass" 
                placeholder="••••••••" 
                value={passwordState.currentPassword}
                onChange={(e) => setPasswordState({...passwordState, currentPassword: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">New Password</label>
              <input 
                type="password" 
                className="input-glass" 
                placeholder="••••••••" 
                value={passwordState.newPassword}
                onChange={(e) => setPasswordState({...passwordState, newPassword: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Confirm New Password</label>
              <input 
                type="password" 
                className="input-glass" 
                placeholder="••••••••" 
                value={passwordState.confirmPassword}
                onChange={(e) => setPasswordState({...passwordState, confirmPassword: e.target.value})}
                required
              />
            </div>
            <button type="submit" className="btn-gradient mt-4 text-sm px-6 py-2">Update Password</button>
          </form>
        </motion.div>

        {/* MFA */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-primary" />
              <div>
                <h2 className="font-semibold text-foreground">Multi-Factor Authentication</h2>
                <p className="text-sm text-muted-foreground">Add extra security to your account</p>
              </div>
            </div>
            <button
              onClick={() => setMfaEnabled(!mfaEnabled)}
              className={`relative w-12 h-7 rounded-full transition-colors ${mfaEnabled ? "gradient-primary" : "bg-muted"}`}
            >
              <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-foreground shadow transition-transform ${mfaEnabled ? "left-[calc(100%-1.625rem)]" : "left-0.5"}`} />
            </button>
          </div>
        </motion.div>

        {/* Devices */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <Smartphone className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Device Management</h2>
          </div>
          <div className="space-y-3">
            {sessions.map((s) => (
              <div key={s._id} className="flex items-center justify-between p-3 rounded-xl hover:bg-muted/30 transition-colors border border-border/50">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{s.os} - {s.browser}</p>
                    <p className="text-xs text-muted-foreground">{s.ipAddress} • {new Date(s.lastActive).toLocaleString()}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleRevokeSession(s._id)}
                  className="text-xs text-destructive hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
            {sessions.length === 0 && <p className="text-sm text-muted-foreground text-center">No active sessions found.</p>}
          </div>
        </motion.div>

        {/* Delete Account */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6 border border-destructive/20">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-destructive">Delete Account</h2>
              <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
            </div>
            <button className="px-4 py-2 rounded-xl border border-destructive/30 text-destructive text-sm font-medium hover:bg-destructive/10 transition-colors flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> Delete
            </button>
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;
