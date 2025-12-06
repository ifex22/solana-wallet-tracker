import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  getPortfolio, 
  downloadCSV, 
  getWhaleLeaderboard, 
  getRealtimeFeed, 
  generateCopySignals,
  getMemeTrends,
  getWhaleAlerts,
  trendingWallets,
  trendingTokens,
  type Portfolio,
  type WhaleStats,
  type FeedItem,
  type CopySignal
} from "@/lib/solana";
import Nav from "@/components/Nav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Search, Download, Copy, Wallet, AlertCircle, Terminal, Clock, RefreshCw, LayoutDashboard, WalletCards, Coins, Activity, Settings, HelpCircle, User, Bell, Briefcase, Shield, Zap, Crown, Building2, Info, Anchor, LineChart, Repeat, Globe, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import { cn } from "@/lib/utils";

// --- Mock Data ---
const MOCK_DATA: Portfolio = {
  address: "7N2f...MockAddressForDemo",
  sol: 145.23,
  solPriceUsd: 210.45,
  solValueUsd: 30563.65,
  totalValueUsd: 45234.12,
  tokens: [
    { mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", amount: 2500.50, decimals: 6, priceUsd: 1.00, valueUsd: 2500.50 },
    { mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", amount: 1000000, decimals: 5, priceUsd: 0.012, valueUsd: 12000.00 },
    { mint: "So11111111111111111111111111111111111111112", amount: 12.45, decimals: 9, priceUsd: 210.45, valueUsd: 2620.10 }, 
    { mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", amount: 543.21, decimals: 6, priceUsd: 0.45, valueUsd: 244.44 }
  ]
};

const COLORS = ['#14F195', '#9945FF', '#00C2FF', '#FFBB38', '#FF4B4B', '#888888'];

interface RecentWallet {
  address: string;
  timestamp: number;
}

type PlanType = 'free' | 'pro' | 'agency';

const PLANS: Record<PlanType, { name: string, price: string, color: string, features: string[], limit: number }> = {
  free: {
    name: 'Free',
    price: '$0',
    color: 'text-muted-foreground',
    features: ['View SOL & token balances', 'Basic monitoring', 'Recent wallets: 3 max'],
    limit: 3
  },
  pro: {
    name: 'Pro',
    price: '$49',
    color: 'text-purple-400',
    features: ['Everything in Free', 'Lightning Sniper Bot', 'Copy Trading (5 max)', 'Recent wallets: 10 max'],
    limit: 10
  },
  agency: {
    name: 'Agency',
    price: '$299',
    color: 'text-green-400',
    features: ['Everything in Pro', 'Unlimited Copy Trading', 'API Access', 'Recent wallets: Unlimited'],
    limit: 100
  }
};

// --- Components ---

const Sidebar = ({ activePage, setPage }: { activePage: string, setPage: (p: string) => void }) => {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'wallets', icon: WalletCards, label: 'Wallets' },
    { id: 'whales', icon: Anchor, label: 'Whales' },
    { id: 'tokens', icon: Coins, label: 'Tokens' },
    { id: 'feed', icon: Activity, label: 'Live Feed' },
    { id: 'memes', icon: Zap, label: 'Meme Trends' },
    { id: 'copytrade', icon: Repeat, label: 'Copy-Trade' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="w-64 border-r border-border bg-card/30 backdrop-blur-xl flex flex-col h-full fixed left-0 top-0 bottom-0 z-20 hidden md:flex">
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-green-700 flex items-center justify-center shadow-[0_0_20px_-5px_var(--color-primary)]">
            <span className="font-bold text-white">W</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">Wallet Intel</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">MEGA EDITION</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setPage(item.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200",
              activePage === item.id 
                ? "bg-primary/10 text-primary shadow-inner" 
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
            )}
          >
            <item.icon className={cn("w-4 h-4", activePage === item.id ? "text-primary" : "text-muted-foreground")} />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="bg-card/50 rounded-xl p-4 border border-border/50">
          <p className="text-xs text-muted-foreground mb-2">Multi-page SaaS Shell</p>
          <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary w-3/4 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};

const MobileNav = ({ activePage, setPage }: { activePage: string, setPage: (p: string) => void }) => {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dash' },
    { id: 'whales', icon: Anchor, label: 'Whales' },
    { id: 'memes', icon: Zap, label: 'Memes' },
    { id: 'feed', icon: Activity, label: 'Feed' },
    { id: 'copytrade', icon: Repeat, label: 'Copy' },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card/90 backdrop-blur-lg border-t border-border z-50 pb-safe">
      <div className="flex justify-around p-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setPage(item.id)}
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-lg text-[10px] font-medium transition-colors",
              activePage === item.id 
                ? "text-primary" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <item.icon className={cn("w-5 h-5", activePage === item.id ? "text-primary" : "text-muted-foreground")} />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
};

import Dashboard from "./Dashboard";
import WhalesPage from "./Whales";
import TrendingPage from "./Trending";
import TokensPage from "./Tokens";
import MemePage from "./Meme";
import FeedPage from "./Feed";
import CopyTradePage from "./CopyTrade";

function TrendingWrapper() {
  return <TrendingPage />;
}

function TokensWrapper() {
  return <TokensPage />;
}

export default function Tracker() {
  const [activePage, setActivePage] = useState("dashboard");
  const [address, setAddress] = useState("");

  const { toast } = useToast();
  const [recentWallets, setRecentWallets] = useState<RecentWallet[]>([]);
  const [displayedData, setDisplayedData] = useState<Portfolio | null>(null);
  const [currentPlan, setCurrentPlan] = useState<PlanType>('free');

  // Load recent wallets and plan on mount
  useEffect(() => {
    try {
      const savedWallets = localStorage.getItem("recentWallets");
      if (savedWallets) {
        setRecentWallets(JSON.parse(savedWallets));
      }
      const savedPlan = localStorage.getItem("userPlan");
      if (savedPlan && Object.keys(PLANS).includes(savedPlan)) {
        setCurrentPlan(savedPlan as PlanType);
      }
    } catch (e) {}
  }, []);

  const updatePlan = (plan: PlanType) => {
    setCurrentPlan(plan);
    localStorage.setItem("userPlan", plan);
    toast({
      title: "Plan Updated",
      description: `You are now on the ${PLANS[plan].name} plan.`,
    });
  };

  const saveRecent = (addr: string) => {
    const limit = PLANS[currentPlan].limit;
    const newRecent = [
      { address: addr, timestamp: Date.now() },
      ...recentWallets.filter(w => w.address !== addr)
    ].slice(0, limit);
    setRecentWallets(newRecent);
    localStorage.setItem("recentWallets", JSON.stringify(newRecent));
  };
  
  const mutation = useMutation({
    mutationFn: getPortfolio,
    onError: (error: Error) => {
      toast({
        title: "Error fetching data",
        description: error.message + ". Try using the Mock Data button if RPC is blocked.",
        variant: "destructive",
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Wallet Loaded",
        description: `Found ${data.tokens.length} tokens.`,
      });
      saveRecent(data.address);
      setDisplayedData(data);
    }
  });

  // --- Real Data Queries ---

  const { data: whales, isPending: loadingWhales, refetch: refetchWhales } = useQuery({
    queryKey: ['whales'],
    queryFn: getWhaleLeaderboard,
    enabled: activePage === 'whales',
    staleTime: 60000 // 1 minute
  });

  const { data: feed, isPending: loadingFeed, refetch: refetchFeed } = useQuery({
    queryKey: ['feed'],
    queryFn: getRealtimeFeed,
    enabled: activePage === 'feed',
    refetchInterval: activePage === 'feed' ? 5000 : false // Poll every 5s when active
  });

  const { data: copyData, isPending: loadingCopy, refetch: refetchCopy } = useQuery({
    queryKey: ['copy'],
    queryFn: generateCopySignals,
    enabled: activePage === 'copytrade',
    staleTime: 30000
  });

  const { data: memeTrends, isPending: loadingMemes } = useQuery({
    queryKey: ['memes'],
    queryFn: getMemeTrends,
    enabled: activePage === 'memes',
    staleTime: 30000
  });

  const { data: alerts, isPending: loadingAlerts, refetch: refetchAlerts } = useQuery({
    queryKey: ['alerts'],
    queryFn: getWhaleAlerts,
    enabled: activePage === 'whales',
    staleTime: 30000
  });

  const { data: trending, isPending: loadingTrending } = useQuery({
    queryKey: ['trending'],
    queryFn: trendingWallets,
    enabled: activePage === 'trending',
    staleTime: 60000
  });

  const { data: topTokens, isPending: loadingTokens } = useQuery({
    queryKey: ['topTokens'],
    queryFn: trendingTokens,
    enabled: activePage === 'tokens',
    staleTime: 60000
  });

  const handleTrack = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!address) {
      toast({ title: "Enter an address", variant: "destructive" });
      return;
    }
    mutation.mutate(address);
  };
  
  const handleMock = () => {
    setAddress("Mock Wallet");
    setDisplayedData(MOCK_DATA);
    toast({ title: "Loaded Mock Data", description: "This is a simulation." });
  };

  const copyDataToClipboard = () => {
    if (currentPlan === 'free') {
       toast({ title: "Upgrade Required", description: "JSON export is available on Basic plan and above.", variant: "destructive" });
       setActivePage('settings');
       return;
    }
    if (!displayedData) return;
    navigator.clipboard.writeText(JSON.stringify(displayedData, null, 2));
    toast({ title: "Copied to Clipboard", description: "JSON data copied." });
  };

  const handleDownload = () => {
    if (['free', 'basic'].includes(currentPlan)) {
       toast({ title: "Upgrade Required", description: "CSV export is available on Pro plan and above.", variant: "destructive" });
       setActivePage('settings');
       return;
    }
    if (!displayedData) return;
    downloadCSV(displayedData);
  }

  const formatUSD = (val?: number) => {
    if (currentPlan === 'free') return "Locked";
    if (val === undefined) return "$0.00";
    if (val < 0.01 && val > 0) return "<$0.01";
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  // Prepare chart data
  const chartData = displayedData ? [
    { name: 'SOL', value: displayedData.solValueUsd || 0 },
    ...displayedData.tokens
       .filter(t => (t.valueUsd || 0) > 0)
       .map(t => ({ name: t.mint.slice(0, 4), value: t.valueUsd || 0 }))
  ].sort((a, b) => b.value - a.value).slice(0, 6) : []; 

  // Render Page Content
  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <Dashboard />
          </motion.div>
        );
      
      case 'whales':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <WhalesPage />
          </motion.div>
        );

      case 'trending':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <TrendingWrapper />
          </motion.div>
        );

      case 'tokens':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <TokensWrapper />
          </motion.div>
        );

      case 'meme':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <MemePage />
          </motion.div>
        );

      case 'feed':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <FeedPage />
          </motion.div>
        );

      case 'copytrade':
        return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
             <CopyTradePage />
          </motion.div>
        );
      
      case 'settings':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Wallets</CardTitle>
                <CardDescription>Locally stored history. Limit: {PLANS[currentPlan].limit} wallets.</CardDescription>
              </CardHeader>
              <CardContent>
                 <div className="grid gap-3">
                  {recentWallets.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground bg-muted/5 rounded-xl border border-dashed border-border">
                      No history yet. Track a wallet on the dashboard.
                    </div>
                  ) : (
                    recentWallets.map((w, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                            SOL
                          </div>
                          <div>
                            <div className="font-mono text-sm">{w.address}</div>
                            <div className="text-xs text-muted-foreground">Last viewed: {new Date(w.timestamp).toLocaleTimeString()}</div>
                          </div>
                        </div>
                        <Button size="sm" variant="secondary" onClick={() => { setAddress(w.address); setActivePage('dashboard'); mutation.mutate(w.address); }}>
                          Load
                        </Button>
                      </div>
                    ))
                  )}
                 </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      case 'trending':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Trending Wallets</CardTitle>
                <CardDescription>Wallets with high recent activity</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingTrending && !trending ? (
                   <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                     <RefreshCw className="w-8 h-8 animate-spin mb-4 text-primary" />
                     <p>Scanning for trending wallets...</p>
                   </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Wallet Address</TableHead>
                        <TableHead className="text-right">Recent Tx</TableHead>
                        <TableHead className="text-right">Last Slot</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {trending?.map((w: any) => (
                        <TableRow key={w.wallet}>
                          <TableCell className="font-mono text-xs text-primary">{w.wallet}</TableCell>
                          <TableCell className="text-right">{w.txs}</TableCell>
                          <TableCell className="text-right text-muted-foreground">{w.lastSlot}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="ghost" onClick={() => { setAddress(w.wallet); setActivePage('dashboard'); mutation.mutate(w.wallet); }}>
                              Track
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );

      case 'tokens':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <Card>
              <CardHeader>
                  <CardTitle>Token Explorer</CardTitle>
                  <CardDescription>Top tokens by market activity</CardDescription>
              </CardHeader>
              <CardContent>
                  {loadingTokens && !topTokens ? (
                     <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                       <RefreshCw className="w-8 h-8 animate-spin mb-4 text-primary" />
                       <p>Loading token data...</p>
                     </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {topTokens?.map((t: any) => (
                        <div key={t.id} className="p-4 border rounded-xl bg-card flex items-center justify-between hover:border-primary/50 transition-all">
                           <div className="font-bold">{t.id}</div>
                           <div className="font-mono text-primary">{formatUSD(t.price)}</div>
                        </div>
                      ))}
                    </div>
                  )}
              </CardContent>
             </Card>
          </motion.div>
        );

      case 'whales':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Whale Leaderboard</CardTitle>
                  <CardDescription>Top active wallets in recent blocks (Real-time scan)</CardDescription>
                </div>
                <Button 
                  size="sm" 
                  onClick={() => refetchWhales()} 
                  disabled={loadingWhales}
                  className="gap-2"
                >
                  {loadingWhales ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  {loadingWhales ? "Scanning Blocks..." : "Refresh Scan"}
                </Button>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Alerts Section */}
                {alerts && alerts.length > 0 && (
                  <div className="space-y-2 mb-6">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-destructive" />
                      Live Alerts
                    </h3>
                    <div className="grid gap-2">
                      {alerts.map((alert, i) => (
                        <div key={i} className={cn("p-3 rounded border text-xs flex items-center justify-between", alert.level === 'CRITICAL' ? "bg-destructive/10 border-destructive/30 text-destructive" : "bg-yellow-500/10 border-yellow-500/30 text-yellow-500")}>
                          <span className="font-medium">{alert.message}</span>
                          <span className="font-bold px-2 py-0.5 rounded-full bg-background/50 text-[10px] border border-current">{alert.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Leaderboard */}
                {loadingWhales && !whales ? (
                  <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                    <RefreshCw className="w-8 h-8 animate-spin mb-4 text-primary" />
                    <p>Scanning Solana blockchain blocks...</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Wallet Address</TableHead>
                        <TableHead className="text-right">Transactions (Recent)</TableHead>
                        <TableHead className="text-right">Activity Score</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {whales?.map((w) => (
                        <TableRow key={w.wallet}>
                          <TableCell className="font-bold text-muted-foreground">{w.rank}</TableCell>
                          <TableCell className="font-mono text-xs text-primary">{w.wallet}</TableCell>
                          <TableCell className="text-right font-medium">{w.txs}</TableCell>
                          <TableCell className="text-right text-muted-foreground">{w.activityScore.toFixed(1)}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="ghost" onClick={() => { setAddress(w.wallet); setActivePage('dashboard'); mutation.mutate(w.wallet); }}>
                              Track
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!whales?.length && !loadingWhales && (
                         <TableRow>
                           <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                             No active whales found in recent blocks. Try refreshing.
                           </TableCell>
                         </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );
        
      case 'memes':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Meme Trend Engine</CardTitle>
                  <CardDescription>Live price & momentum tracking for top meme coins</CardDescription>
                </div>
                <div className="flex items-center gap-2 text-xs text-primary animate-pulse">
                  <div className="w-2 h-2 bg-primary rounded-full"></div>
                  LIVE
                </div>
              </CardHeader>
              <CardContent>
                {loadingMemes && !memeTrends ? (
                   <div className="py-12 flex flex-col items-center justify-center text-muted-foreground">
                     <RefreshCw className="w-8 h-8 animate-spin mb-4 text-primary" />
                     <p>Scanning meme markets...</p>
                   </div>
                ) : (
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {memeTrends?.map((meme) => (
                       <div key={meme.id} className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all group">
                         <div className="flex items-center gap-4">
                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shadow-lg">
                             {meme.id.slice(0,1)}
                           </div>
                           <div>
                             <div className="font-bold text-lg">{meme.id}</div>
                             <div className="text-xs text-muted-foreground flex items-center gap-1">
                               Trend Score: <span className="text-primary font-mono">{meme.score.toFixed(1)}</span>
                             </div>
                           </div>
                         </div>
                         <div className="text-right">
                           <div className="font-mono font-bold text-lg">{formatUSD(meme.price)}</div>
                           <div className="text-xs text-green-400 flex items-center justify-end gap-1">
                             <Activity className="w-3 h-3" />
                             High Volatility
                           </div>
                         </div>
                       </div>
                     ))}
                   </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );

      case 'feed':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <Card>
               <CardHeader className="flex flex-row items-center justify-between">
                 <div>
                   <CardTitle>Real-Time Feed</CardTitle>
                   <CardDescription>Live transaction scanner (Polling active)</CardDescription>
                 </div>
                 <div className="flex items-center gap-2 text-xs text-primary animate-pulse">
                   <div className="w-2 h-2 bg-primary rounded-full"></div>
                   LIVE
                 </div>
               </CardHeader>
               <CardContent>
                 <div className="space-y-2 font-mono text-xs">
                    {feed?.map((item, i) => (
                      <div key={item.sig} className="flex items-center justify-between p-3 bg-muted/20 rounded border border-border/50 animate-in fade-in slide-in-from-bottom-2">
                        <div className="flex gap-4 items-center">
                           <div className="text-primary font-bold w-16 truncate">Block #{item.slot}</div>
                           <div className="text-muted-foreground">Signer: <span className="text-foreground">{item.signer.slice(0, 4)}...{item.signer.slice(-4)}</span></div>
                           <div className="hidden md:block text-muted-foreground/50">{item.sig.slice(0, 12)}...</div>
                        </div>
                        <div className="text-muted-foreground text-[10px]">
                          <ArrowRight className="w-3 h-3" />
                        </div>
                      </div>
                    ))}
                    {loadingFeed && !feed && (
                       <div className="py-8 text-center text-muted-foreground">Connecting to Solana RPC...</div>
                    )}
                 </div>
               </CardContent>
             </Card>
          </motion.div>
        );

      case 'copytrade':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
             <Card>
               <CardHeader className="flex flex-row items-center justify-between">
                 <div>
                   <CardTitle>Copy-Trade Engine</CardTitle>
                   <CardDescription>Automated Whale Mirroring (Simulation)</CardDescription>
                 </div>
                 <Button onClick={() => refetchCopy()} disabled={loadingCopy} size="sm">
                   {loadingCopy ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                   Generate Signals
                 </Button>
               </CardHeader>
               <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Signals Column */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Signal Analysis</h3>
                      <div className="space-y-2 h-[300px] overflow-y-auto pr-2">
                        {copyData?.signals.map((s, i) => (
                          <div key={i} className={cn("p-3 rounded border text-xs", s.follow ? "bg-green-500/10 border-green-500/20" : "bg-muted/20 border-border/50")}>
                            <div className="flex justify-between mb-1">
                              <span className="font-mono font-bold">{s.wallet.slice(0,6)}...</span>
                              <span className={cn("font-bold", s.follow ? "text-green-500" : "text-muted-foreground")}>
                                {s.follow ? "FOLLOW" : "SKIP"}
                              </span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>{s.reason}</span>
                              {s.follow && <span>Size: ${s.sizeUsd.toFixed(0)}</span>}
                            </div>
                          </div>
                        ))}
                        {!copyData && <div className="text-sm text-muted-foreground text-center py-8">Click "Generate Signals" to analyze whales.</div>}
                      </div>
                    </div>

                    {/* Queue Column */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Execution Queue</h3>
                      <div className="space-y-2 h-[300px] overflow-y-auto pr-2">
                        {copyData?.queue.map((q) => (
                          <div key={q.id} className="p-3 rounded border border-primary/20 bg-primary/5 text-xs flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-3 h-3 text-primary" />
                                <span className="font-bold text-primary">READY</span>
                              </div>
                              <div className="mt-1 font-mono text-muted-foreground">{q.id}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold">${q.sizeUsd.toFixed(2)}</div>
                              <div className="text-[10px] text-muted-foreground">{q.strategy}</div>
                            </div>
                          </div>
                        ))}
                         {!copyData?.queue.length && (
                           <div className="text-sm text-muted-foreground text-center py-8 border border-dashed border-border rounded-lg">
                             Queue empty. Waiting for signals...
                           </div>
                         )}
                      </div>
                    </div>
                  </div>
               </CardContent>
             </Card>
          </motion.div>
        );
      
      case 'settings':
        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {(Object.entries(PLANS) as [PlanType, typeof PLANS[PlanType]][]).map(([key, plan]) => (
                <Card key={key} className={cn("relative cursor-pointer transition-all border-2", currentPlan === key ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")} onClick={() => updatePlan(key)}>
                   {currentPlan === key && (
                     <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 rounded-full">
                       CURRENT PLAN
                     </div>
                   )}
                   <CardHeader className="pb-2">
                     <CardTitle className={cn("text-lg", plan.color)}>{plan.name}</CardTitle>
                     <div className="text-2xl font-bold">{plan.price}<span className="text-sm font-normal text-muted-foreground">/mo</span></div>
                   </CardHeader>
                   <CardContent>
                     <ul className="space-y-2">
                       {plan.features.map((feat, i) => (
                         <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                           <span className="text-primary">•</span> {feat}
                         </li>
                       ))}
                     </ul>
                     <Button className="w-full mt-4" variant={currentPlan === key ? "default" : "secondary"}>
                       {currentPlan === key ? "Active" : "Switch"}
                     </Button>
                   </CardContent>
                </Card>
              ))}
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>SaaS Simulation Mode</CardTitle>
                <CardDescription>This is a demonstration of plan-gated features.</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>In this mockup, your plan selection is stored in your browser's <code>localStorage</code>.</p>
                <p>In a real application, this would connect to a backend database and payment provider (Stripe/LemonSqueezy).</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li><strong>Free:</strong> Limited view, no exports.</li>
                  <li><strong>Basic:</strong> Unlocks USD values and JSON copy.</li>
                  <li><strong>Pro:</strong> Unlocks CSV export and more history.</li>
                  <li><strong>Agency:</strong> Maximum limits.</li>
                </ul>
              </CardContent>
            </Card>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground flex flex-col">
      
      {/* Top Header */}
      <div className="h-16 border-b border-border/50 bg-background/80 backdrop-blur-md flex items-center justify-between px-6">
         <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center font-bold text-background">W</div>
            <span className="font-bold">Wallet Intel</span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider ml-1">MEGA EDITION</span>
         </div>
         
         <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-xs bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
               <span className="text-muted-foreground">Plan:</span>
               <span className={cn("font-bold uppercase", PLANS[currentPlan].color)}>{PLANS[currentPlan].name}</span>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="w-5 h-5 text-muted-foreground" />
            </Button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 border border-white/10"></div>
         </div>
      </div>

      {/* Navigation */}
      <Nav page={activePage} setPage={setActivePage} />

      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
         {renderContent()}
      </main>
      
    </div>
  );
}
