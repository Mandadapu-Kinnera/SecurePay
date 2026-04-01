import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OTPVerification from "./pages/OTPVerification";
import Dashboard from "./pages/Dashboard";
import LinkBank from "./pages/LinkBank";
import SendMoney from "./pages/SendMoney";
import CheckBalance from "./pages/CheckBalance";
import Transactions from "./pages/Transactions";
import FraudAlerts from "./pages/FraudAlerts";
import SettingsPage from "./pages/Settings";
import ForgotPassword from "./pages/ForgotPassword";
import OTPReset from "./pages/OTPReset";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";

import { AuthProvider } from "./contexts/AuthContext";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/otp-verification" element={<OTPVerification />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/link-bank" element={<LinkBank />} />
            <Route path="/send-money" element={<SendMoney />} />
            <Route path="/check-balance" element={<CheckBalance />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/fraud-alerts" element={<FraudAlerts />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/otp-reset" element={<OTPReset />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
