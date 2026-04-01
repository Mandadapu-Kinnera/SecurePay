import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, ArrowUpRight, ArrowDownLeft, Filter, Landmark, ShieldCheck, User, Eye, Smartphone, Zap, CreditCard, Eye as ViewIcon, Download } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";

const Transactions = () => {
  const { user: authUser } = useAuth();
  const [search, setSearch] = useState("");
  // Default filter set to MONEY_TRANSFER as requested
  const [actionFilter, setActionFilter] = useState("MONEY_TRANSFER");
  const [logs, setLogs] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { "Authorization": `Bearer ${token}` } };
      
      const [logsRes, transRes] = await Promise.all([
        fetch("http://localhost:5000/api/bank/activity", config),
        fetch("http://localhost:5000/api/bank/history", config)
      ]);

      const logsData = await logsRes.json();
      const transData = await transRes.json();

      if (logsRes.ok && Array.isArray(logsData)) {
        setLogs(logsData);
      } else {
        setLogs([]);
      }

      if (transRes.ok && Array.isArray(transData)) {
        setTransactions(transData);
      } else {
        setTransactions([]);
      }
    } catch (err) { 
      console.error(err); 
      setLogs([]);
      setTransactions([]);
    }
    setLoading(false);
  };

  // Deduplicate: Filter out redundant activity logs that are already represented as transactions
  const combinedData = [
    ...logs
      .filter(l => !['MONEY_SENT', 'MONEY_RECEIVED'].includes(l.action))
      .map(l => ({ 
        ...l, 
        itemType: 'activity',
        action: l.action || 'ACTIVITY',
        details: l.details || 'No details'
      })),
    ...transactions.map(t => {
      // Determine transaction direction dynamically based on sender/receiver IDs or backend hints
      // We prioritize the backend 'direction' field if available
      const currentUserId = authUser?._id?.toString();
      const isSent = t.direction === 'outgoing' || 
                    (t.senderId && t.senderId.toString() === currentUserId) || 
                    t.type === 'debit';
                    
      const isReceived = t.direction === 'incoming' || 
                        (t.receiverId && t.receiverId.toString() === currentUserId) || 
                        t.type === 'credit';
      
      // Fallback: If both are false or ambiguous, use the type field or IDs
      const finalIsSent = isSent && !isReceived;
      const finalIsReceived = isReceived && !isSent;
      
      // If still ambiguous (e.g. self-transfer), default based on IDs
      const reallyIsSent = isSent;
      const reallyIsReceived = !isSent;
      
      return { 
        ...t, 
        itemType: 'transaction',
        action: reallyIsSent ? 'MONEY_SENT' : 'MONEY_RECEIVED',
        details: t.details || t.description || t.label || (reallyIsSent ? `Money Sent` : `Money Received`),
        timestamp: t.timestamp || t.created_at,
        isSent: reallyIsSent,
        isReceived: !reallyIsSent
      };
    })
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const filtered = combinedData.filter((item) => {
    const searchTerm = search.toLowerCase();
    const matchSearch = item.details?.toLowerCase().includes(searchTerm) || 
                       item.action?.toLowerCase().includes(searchTerm) ||
                       item.sender_name?.toLowerCase().includes(searchTerm) ||
                       item.receiver_name?.toLowerCase().includes(searchTerm) ||
                       item.transaction_id?.toLowerCase().includes(searchTerm);
    
    // Default filter: MONEY_TRANSFER shows both sent and received
    const matchAction = actionFilter === "all" || 
                       (actionFilter === "MONEY_TRANSFER" && (item.action === "MONEY_SENT" || item.action === "MONEY_RECEIVED")) ||
                       item.action === actionFilter;
                       
    return matchSearch && matchAction;
  });

  const getMethodIcon = (method: string) => {
    switch (method?.toLowerCase()) {
      case 'phone': return <Smartphone className="w-3.5 h-3.5" />;
      case 'upi': return <Zap className="w-3.5 h-3.5" />;
      case 'bank': return <Landmark className="w-3.5 h-3.5" />;
      default: return <CreditCard className="w-3.5 h-3.5" />;
    }
  };

  // Helper function to parse and format amount
  const formatAmount = (amount: any): number => {
    if (typeof amount === 'number') return amount;
    if (typeof amount === 'string') {
      // Handle strings like "+\u20B9400" or "+₹400"
      const cleaned = amount.replace(/[+\-₹\u20B9]/g, ''); // Remove currency symbols and signs
      const parsed = parseFloat(cleaned);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  // Helper functions for masking sensitive data
  const maskUPI = (upi: string) => {
    if (!upi) return '';
    const [user, domain] = upi.split('@');
    if (user.length <= 3) return `${user}***@${domain}`;
    return `${user.slice(0, 3)}***@${domain}`;
  };

  const maskPhone = (phone: string) => {
    if (!phone) return '';
    if (phone.length <= 4) return phone;
    return `+91 ${phone.slice(0, 3)}***${phone.slice(-1)}`;
  };

  const maskBankAccount = (account: string) => {
    if (!account) return '';
    if (account.length <= 4) return account;
    return `****${account.slice(-4)}`;
  };

  const formatTransferMethod = (transaction: any) => {
    const method = transaction.method;
    const identifier = transaction.transfer_identifier;
    
    if (!method || method === 'other' || !identifier) {
      return 'Internal Transfer';
    }
    
    if (method === 'upi') {
      return `UPI Transfer – ${maskUPI(identifier)}`;
    } else if (method === 'phone') {
      return `Phone Transfer – ${maskPhone(identifier)}`;
    } else if (method === 'bank') {
      return `Bank Transfer – ${identifier}`;
    }
    
    return 'Internal Transfer';
  };

  // Download report as CSV
  const downloadReport = (transaction: any) => {
    const data = [
      ['Field', 'Value'],
      ['Sender Name', transaction.sender_name || 'N/A'],
      ['Receiver Name', transaction.receiver_name || 'N/A'],
      ['Transaction Type', transaction.isSent ? 'Money Sent' : 'Money Received'],
      ['Transfer Method', formatTransferMethod(transaction)],
      ['Amount', `₹${formatAmount(transaction.amount)}`],
      ['Date and Time', new Date(transaction.timestamp).toLocaleString()],
      ['Session ID', transaction.session_id || transaction.sessionId || 'N/A'],
      ['Transaction ID', transaction.transaction_id || transaction.id || 'N/A'],
      ['Security Status', transaction.auth_verified !== false ? 'Secured' : 'Verified'],
      ['Device Info', transaction.device_info || transaction.deviceInfo || 'N/A'],
      ['Session Activity', transaction.session_activity || transaction.sessionActivity || 'N/A']
    ];

    const csvContent = data.map(row => row.map(field => `"${field}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `transaction_${transaction.transaction_id || transaction.id || 'report'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <DashboardLayout>
      <div className="space-y-10 max-w-[1440px] mx-auto px-2 lg:px-4 pb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-2">
          <div>
            <h1 className="text-4xl font-black text-foreground tracking-tight mb-2">Activity & History</h1>
            <p className="text-muted-foreground text-sm font-medium">Monitor your transactions and account security in real-time</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/50" />
            <input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="input-glass pl-12 h-12 text-sm" 
              placeholder="Search by name, ID, or details..." 
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            <select 
              value={actionFilter} 
              onChange={(e) => setActionFilter(e.target.value)} 
              className="input-glass pl-11 pr-10 h-12 appearance-none min-w-[220px] text-sm font-medium"
            >
              <option value="MONEY_TRANSFER">Money Transactions</option>
              <option value="all">Complete History</option>
              <option value="LINK_BANK_ACCOUNT">Linked Accounts</option>
              <option value="PIN_CREATED">Security Updates</option>
              <option value="BALANCE_VIEWED">Balance Checks</option>
            </select>
          </div>
        </div>

        <div className="glass-card overflow-hidden border-border/40 shadow-xl">
          <div className="px-6 py-4 border-b border-border/50 bg-muted/5 flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              Recent Activities
            </h2>
            <div className="text-[10px] text-muted-foreground font-mono uppercase tracking-tighter">
              Auto-updating via SecurePay API
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th className="text-left text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Type & Status</th>
                  <th className="text-left text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Description</th>
                  <th className="text-center text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Amount</th>
                  <th className="text-left text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Security</th>
                  <th className="text-right text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Date</th>
                  <th className="text-center text-[10px] font-bold text-muted-foreground p-5 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, i) => {
                  const isReceived = item.isReceived;
                  const isSent = item.isSent;
                  const isTransaction = item.itemType === 'transaction';

                  return (
                    <motion.tr
                      key={item._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.015 }}
                      className="border-b border-border/50 hover:bg-muted/10 transition-colors group"
                    >
                      <td className="p-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm border border-border/50 ${
                            isReceived ? "bg-success/10" : isSent ? "bg-primary/10" : "bg-muted"
                          }`}>
                             {isReceived ? <ArrowDownLeft className="w-5 h-5 text-success" /> : 
                              isSent ? <ArrowUpRight className="w-5 h-5 text-primary" /> : 
                              item.action.includes('BALANCE') ? <Eye className="w-5 h-5 text-amber-500" /> :
                              item.action.includes('BANK') ? <Landmark className="w-5 h-5 text-muted-foreground" /> :
                              <User className="w-5 h-5 text-muted-foreground" />}
                          </div>
                          <div>
                            <div className="text-[9px] text-muted-foreground font-black uppercase tracking-widest leading-none mb-1 opacity-70">
                                {isTransaction ? (isSent ? 'Outgoing' : 'Incoming') : 'Activity'}
                            </div>
                            <span className="text-sm font-bold text-foreground truncate block max-w-[120px]">
                                {item.action === 'MONEY_SENT' ? "Money Sent" : 
                                 item.action === 'MONEY_RECEIVED' ? "Money Received" : 
                                 (item.action || 'Event').replace(/_/g, ' ')}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-5 text-sm text-foreground">
                        <div className="font-semibold group-hover:text-primary transition-colors text-base">{item.details}</div>
                        
                        <div className="flex flex-wrap items-center gap-2 mt-2 font-mono">
                            {item.method && (
                                <div className="text-[9px] bg-muted/80 backdrop-blur-sm border border-border/50 px-2 py-0.5 rounded flex items-center gap-1 font-bold text-foreground/70">
                                    {getMethodIcon(item.method)} {item.method.toUpperCase()}
                                </div>
                            )}
                            {item.masked_sender_phone && (
                                <div className="text-[9px] text-muted-foreground flex items-center gap-1 font-medium bg-muted/40 px-2 py-0.5 rounded">
                                    <Smartphone className="w-3 h-3" /> {item.masked_sender_phone}
                                </div>
                            )}
                            {item.transaction_id && (
                                <div className="text-[9px] text-muted-foreground/40 font-mono">ID: {item.transaction_id}</div>
                            )}
                        </div>
                      </td>
                      <td className="p-5 text-center">
                        {(item.amount || item.details?.match(/₹(\d+)/)) ? (
                          <div className={`text-lg font-black tracking-tight ${isReceived ? "text-success" : isSent ? "text-foreground" : "text-foreground"}`}>
                            {isReceived ? "+" : isSent ? "-" : ""}₹{formatAmount(item.amount || item.details?.match(/₹(\d+)/)?.[1]).toLocaleString()}
                          </div>
                        ) : (
                          <span className="text-[9px] bg-muted/60 px-2 py-0.5 rounded-full text-muted-foreground font-black uppercase tracking-tighter">Event</span>
                        )}
                      </td>
                      <td className="p-5">
                        <div className="flex items-center gap-1.5 bg-muted/50 w-fit px-2.5 py-1.5 rounded-xl border border-border/10">
                          <ShieldCheck className={`w-4 h-4 ${item.auth_verified !== false ? "text-success" : "text-warning"}`} />
                          <span className={`text-[10px] font-black uppercase tracking-tight ${item.auth_verified !== false ? "text-success" : "text-warning"}`}>
                            {item.auth_verified !== false ? "Secured" : "Verified"}
                          </span>
                        </div>
                      </td>
                      <td className="p-5 text-right">
                        <div className="text-sm text-foreground font-bold">
                          {new Date(item.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono font-bold uppercase tracking-tighter mt-0.5">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="p-5 text-center">
                        {item.itemType === 'transaction' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedTransaction(item);
                              setModalOpen(true);
                            }}
                            className="text-xs hover:bg-primary/10 hover:text-primary transition-all duration-300 font-bold border border-transparent hover:border-primary/20"
                          >
                            <ViewIcon className="w-3.5 h-3.5 mr-1.5" />
                            View Details
                          </Button>
                        ) : (
                          <span className="text-[10px] font-bold text-muted-foreground/30 uppercase">Log Only</span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && !loading && (
              <div className="p-16 text-center">
                <div className="w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-8 h-8 text-muted-foreground/30" />
                </div>
                <h3 className="text-lg font-bold text-foreground">No records found</h3>
                <p className="text-sm text-muted-foreground">Try adjusting your filters or search terms</p>
              </div>
            )}
          </div>
        </div>

        {/* Transaction Details Modal */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ViewIcon className="w-5 h-5" />
                Transaction Details
              </DialogTitle>
            </DialogHeader>
            {selectedTransaction && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Sender Name</label>
                    <p className="text-sm font-semibold">{selectedTransaction.sender_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Receiver Name</label>
                    <p className="text-sm font-semibold">{selectedTransaction.receiver_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Transaction Type</label>
                    <p className="text-sm font-semibold">{selectedTransaction.isSent ? 'Money Sent' : 'Money Received'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Transfer Method</label>
                    <p className="text-sm font-semibold">{formatTransferMethod(selectedTransaction)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Amount</label>
                    <p className="text-sm font-semibold">₹{formatAmount(selectedTransaction.amount)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Date and Time</label>
                    <p className="text-sm font-semibold">{new Date(selectedTransaction.timestamp).toLocaleString()}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Session ID</label>
                    <p className="text-sm font-semibold font-mono">{selectedTransaction.session_id || selectedTransaction.sessionId || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Transaction ID</label>
                    <p className="text-sm font-semibold font-mono">{selectedTransaction.transaction_id || selectedTransaction.id || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Security Status</label>
                    <p className="text-sm font-semibold">{selectedTransaction.auth_verified !== false ? 'Secured' : 'Verified'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Device / Session Activity</label>
                    <p className="text-sm font-semibold">{selectedTransaction.device_info || selectedTransaction.deviceInfo || selectedTransaction.session_activity || selectedTransaction.sessionActivity || 'N/A'}</p>
                  </div>
                </div>

                {/* Masked sensitive details */}
                <div className="border-t pt-4">
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">Masked Sensitive Details</h4>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    {selectedTransaction.upi_id && (
                      <div><span className="font-medium">UPI:</span> {maskUPI(selectedTransaction.upi_id)}</div>
                    )}
                    {selectedTransaction.masked_sender_phone && (
                      <div><span className="font-medium">Phone:</span> {maskPhone(selectedTransaction.masked_sender_phone)}</div>
                    )}
                    {selectedTransaction.bank_account && (
                      <div><span className="font-medium">Bank Account:</span> {maskBankAccount(selectedTransaction.bank_account)}</div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button onClick={() => downloadReport(selectedTransaction)} className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download Report
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Transactions;
