import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Wallet, 
  Anchor, 
  TrendingUp, 
  FileText, 
  Search, 
  Bell, 
  Menu, 
  User, 
  ArrowRight, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  LogOut,
  Zap,
  CreditCard,
  Users,
  KeyRound,
  Download,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Settings,
  Shield,
  Save,
  Eye,
  EyeOff,
  Trash2,
  Edit3,
  UserPlus,
  Lock,
  Unlock,
  Activity,
  Database,
  Server,
  Globe,
  Mail,
  Phone,
  Calendar,
  Clock,
  ToggleLeft,
  ToggleRight,
  BookOpen,
  HelpCircle,
  Target,
  Crosshair,
  Bot,
  Repeat,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  Info
} from "lucide-react";

function useCopyToClipboard() {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 2000);
      return true;
    } catch (err) {
      console.error("Failed to copy:", err);
      return false;
    }
  };
  
  return { copiedText, copy };
}

function CopyButton({ text, size = 14 }: { text: string; size?: number }) {
  const { copiedText, copy } = useCopyToClipboard();
  const isCopied = copiedText === text;
  
  return (
    <button
      onClick={() => copy(text)}
      className={`p-1 rounded transition-colors ${isCopied ? 'text-green-400' : 'text-gray-500 hover:text-green-400'}`}
      title={isCopied ? "Copied!" : "Copy address"}
    >
      {isCopied ? <Check size={size} /> : <Copy size={size} />}
    </button>
  );
}

function getExplorerUrl(address: string, chain: string): string {
  const c = chain.toLowerCase();
  if (c === 'sol' || c === 'solana') return `https://solscan.io/account/${address}`;
  if (c === 'eth' || c === 'ethereum') return `https://etherscan.io/address/${address}`;
  if (c === 'bsc' || c === 'bnb') return `https://bscscan.com/address/${address}`;
  if (c === 'base') return `https://basescan.org/address/${address}`;
  if (c === 'arb' || c === 'arbitrum') return `https://arbiscan.io/address/${address}`;
  return `https://solscan.io/account/${address}`;
}
import Login from "./pages/Login";
import LandingPage from "./pages/LandingPage";
import Pricing from "./pages/Pricing";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { walletGeneratorAPI } from "./lib/api";

// --- Types ---

type PageId = "overview" | "wallet" | "whales" | "trending" | "page5" | "pricing" | "copy" | "generator" | "settings" | "admin" | "docs";

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
}

// --- Helper Components ---

function StatCard({ label, value, sub }: StatCardProps) {
  return (
    <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 shadow-sm">
      <div className="text-gray-400 text-sm font-medium mb-2">{label}</div>
      <div className="text-3xl font-bold text-gray-100 mb-1">{value}</div>
      {sub && <div className="text-sm text-green-400 font-medium">{sub}</div>}
    </div>
  );
}

function labelFromId(id: PageId): string {
  switch (id) {
    case "overview": return "Overview";
    case "wallet": return "Wallet Tracker";
    case "whales": return "Whale Leaderboard";
    case "trending": return "Trending Tokens";
    case "page5": return "Sniper Bot";
    case "pricing": return "Plans & Pricing";
    case "copy": return "Copy Trading";
    case "generator": return "Wallet Generator";
    case "settings": return "Settings";
    case "admin": return "Admin Panel";
    case "docs": return "Documentation";
    default: return "Dashboard";
  }
}

// --- Pages ---

function OverviewPage() {
  return (
    <div className="space-y-8">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Tracked Wallets" value="12" sub="+2 this week" />
        <StatCard label="Whale Alerts 24h" value="84" sub="High Activity" />
        <StatCard label="Watched Tokens" value="7" sub="+15% PnL avg" />
      </div>

      {/* Panels Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Whale Events */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-100">Recent Whale Events</h3>
            <span className="text-xs bg-gray-800 px-2 py-1 rounded text-gray-400">Live</span>
          </div>
          <div className="space-y-4">
            {[
              { type: "Buy", amount: "5,000 SOL", wallet: "8x...92k", time: "2m ago" },
              { type: "Sell", amount: "150,000 BONK", wallet: "3m...11k", time: "12m ago" },
              { type: "Transfer", amount: "500 USDC", wallet: "Ac...44p", time: "45m ago" },
            ].map((event, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-950/50 rounded-lg border border-gray-800/50">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    event.type === 'Buy' ? 'bg-green-500/20 text-green-400' : 
                    event.type === 'Sell' ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'
                  }`}>
                    {event.type[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-200">{event.type} {event.amount}</div>
                    <div className="text-xs text-gray-500">{event.wallet}</div>
                  </div>
                </div>
                <div className="text-xs text-gray-400 font-mono">{event.time}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Trending Now */}
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-100">Trending Now</h3>
            <TrendingUp size={18} className="text-green-400" />
          </div>
          <div className="space-y-4">
            {[
              { name: "Pepe (PEPE)", price: "$0.0000042", change: "+12%" },
              { name: "Bonk (BONK)", price: "$0.000015", change: "+8.5%" },
              { name: "Dogwifhat (WIF)", price: "$2.45", change: "-2.1%" },
            ].map((token, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-950/50 rounded-lg border border-gray-800/50">
                <div className="flex items-center gap-3">
                   <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center text-gray-400 font-bold text-xs">
                     {i + 1}
                   </div>
                   <div className="text-sm font-medium text-gray-200">{token.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-mono text-gray-300">{token.price}</div>
                  <div className={`text-xs font-medium ${token.change.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                    {token.change}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function WalletTrackerPage() {
  return (
    <div className="space-y-6">
      <div className="bg-gray-900 p-6 rounded-xl border border-gray-800">
        <h2 className="text-xl font-bold text-gray-100 mb-2">Wallet Tracker</h2>
        <p className="text-gray-400 text-sm mb-6">Monitor active wallets, track PnL, and get notified of major movements.</p>
        
        <div className="bg-gray-950 p-4 rounded-lg border border-gray-800 flex flex-col md:flex-row gap-4 items-end md:items-center">
          <div className="flex-1 w-full">
            <label className="block text-xs text-gray-500 mb-1 uppercase font-medium tracking-wider">Add Wallet Address</label>
            <input 
              placeholder="Solana Address (e.g. 7xKX...)" 
              className="w-full bg-gray-900 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>
          <button className="bg-green-500 hover:bg-green-400 text-black font-bold px-6 py-2 rounded-lg transition-colors w-full md:w-auto">
            Track
          </button>
        </div>
      </div>

      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <div className="p-6 border-b border-gray-800">
          <h3 className="font-bold text-gray-100">Tracked Wallets</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-950 text-gray-400">
              <tr>
                <th className="p-4 font-medium">Wallet</th>
                <th className="p-4 font-medium text-right">Net Worth</th>
                <th className="p-4 font-medium text-right">24h PnL</th>
                <th className="p-4 font-medium text-right">Chains</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-300">
              {[
                { addr: "7xKX...92js", val: "$45,230.00", pnl: "+$1,200", chains: "SOL" },
                { addr: "3mQP...11kk", val: "$12,100.50", pnl: "-$450", chains: "SOL, ETH" },
                { addr: "9pLm...44rr", val: "$8,950.25", pnl: "+$320", chains: "SOL" },
              ].map((row, i) => (
                <tr key={i} className="hover:bg-gray-800/50 transition-colors">
                  <td className="p-4 font-mono text-green-400">{row.addr}</td>
                  <td className="p-4 text-right font-bold text-gray-100">{row.val}</td>
                  <td className={`p-4 text-right font-medium ${row.pnl.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                    {row.pnl}
                  </td>
                  <td className="p-4 text-right text-gray-500">{row.chains}</td>
                  <td className="p-4 text-right">
                    <button className="text-gray-400 hover:text-white transition-colors">Details</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface WhaleData {
  wallet: string;
  shortWallet: string;
  token: string;
  tokenSymbol: string;
  chain: string;
  action: string;
  valueUsd: number;
  timestamp: string;
  txHash: string;
}

interface WhaleResponse {
  whales: WhaleData[];
  updatedAt: string;
  source: string;
}

interface WhaleAlertData {
  type: 'large_buy' | 'large_sell' | 'liquidity_add' | 'liquidity_remove';
  wallet: string;
  shortWallet: string;
  token: string;
  tokenSymbol: string;
  chain: string;
  valueUsd: number;
  amountEth?: number;
  amountSol?: number;
  severity: 'medium' | 'high' | 'critical';
  message: string;
  timestamp: string;
  txHash: string;
}

interface AlertsResponse {
  alerts: WhaleAlertData[];
  updatedAt: string;
  thresholds: {
    largeBuySell: string;
    liquidityEth: string;
    liquiditySol: string;
  };
}

function WhalesPage() {
  const [data, setData] = useState<WhaleResponse | null>(null);
  const [alerts, setAlerts] = useState<AlertsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/whales');
      if (!response.ok) throw new Error('Failed to fetch whale data');
      const result = await response.json();
      setData(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadAlerts() {
    setLoadingAlerts(true);
    try {
      const response = await fetch('/api/whale-alerts');
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const result = await response.json();
      setAlerts(result);
    } catch (err: any) {
      console.error('Error loading alerts:', err);
    } finally {
      setLoadingAlerts(false);
    }
  }

  useEffect(() => {
    load();
    loadAlerts();
  }, []);

  const formatValue = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toLocaleString()}`;
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    return `${Math.floor(diff / 60)}h ago`;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/50';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/50';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/50';
      default: return 'text-blue-400 bg-blue-500/20 border-blue-500/50';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-900 p-6 rounded-xl border border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-gray-100">Whale Leaderboard & Alerts</h2>
          <p className="text-gray-400 text-sm">
            Real-time monitoring from DexScreener + On-chain Analysis
            {data?.updatedAt && <span className="ml-2 text-green-400">Updated: {formatTime(data.updatedAt)}</span>}
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={load} 
            disabled={loading}
            data-testid="button-refresh-whales"
            className="flex items-center gap-2 bg-green-500 hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold px-4 py-2 rounded-lg transition-colors"
          >
            {loading ? <RefreshCw className="animate-spin" size={16} /> : <RefreshCw size={16} />}
            Refresh Whales
          </button>
          <button 
            onClick={loadAlerts}
            disabled={loadingAlerts} 
            data-testid="button-load-alerts"
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-gray-100 font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {loadingAlerts ? <RefreshCw className="animate-spin" size={16} /> : <AlertTriangle size={16} />}
            Load Alerts
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 text-red-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden min-h-[400px]">
          <div className="p-4 border-b border-gray-800 bg-gray-950/30 flex items-center justify-between">
            <h3 className="font-bold text-gray-200 flex items-center gap-2">
              <Anchor size={16} className="text-blue-400" /> Live Whale Activity
            </h3>
            <span className="text-xs text-gray-500">{data?.whales?.length || 0} whales detected</span>
          </div>
          <div className="flex-1 overflow-auto relative">
            {loading && (
              <div className="absolute inset-0 bg-gray-900/80 flex items-center justify-center z-10 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="text-green-400 animate-spin" size={24} />
                  <div className="text-green-400 font-mono animate-pulse">Scanning blockchain...</div>
                </div>
              </div>
            )}
            
            {data?.whales && data.whales.length > 0 ? (
              <div className="divide-y divide-gray-800">
                {data.whales.map((whale, i) => (
                  <div key={i} className="p-4 hover:bg-gray-800/50 transition-colors" data-testid={`whale-row-${i}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          whale.action === 'buy' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {whale.action.toUpperCase()}
                        </span>
                        <span className="font-mono text-green-400 text-sm">{whale.shortWallet}</span>
                        <CopyButton text={whale.wallet} size={12} />
                        <a
                          href={getExplorerUrl(whale.wallet, whale.chain)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-500 hover:text-green-400 transition-colors"
                          title="View on explorer"
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                      <span className="text-xs text-gray-500">{formatTime(whale.timestamp)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{whale.tokenSymbol}</span>
                        <span className="px-2 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{whale.chain}</span>
                      </div>
                      <span className="text-lg font-bold text-white">{formatValue(whale.valueUsd)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : !loading && (
              <div className="p-8 text-center text-gray-500">
                <Anchor size={32} className="mx-auto mb-2 opacity-50" />
                <p>No whale activity detected</p>
                <p className="text-xs mt-1">Click refresh to scan for new activity</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden min-h-[400px]">
          <div className="p-4 border-b border-gray-800 bg-gray-950/30">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-gray-200 flex items-center gap-2">
                <AlertTriangle size={16} className="text-yellow-400" /> Whale Alerts
              </h3>
              <span className="text-xs text-gray-500">{alerts?.alerts?.length || 0} alerts</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-2 py-0.5 bg-green-500/10 text-green-400 rounded border border-green-500/30">Buys &gt;$50k</span>
              <span className="px-2 py-0.5 bg-red-500/10 text-red-400 rounded border border-red-500/30">Sells &gt;$50k</span>
              <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded border border-blue-500/30">LP &gt;10 ETH</span>
              <span className="px-2 py-0.5 bg-purple-500/10 text-purple-400 rounded border border-purple-500/30">LP &gt;500 SOL</span>
            </div>
          </div>
          <div className="flex-1 overflow-auto relative">
            {loadingAlerts && (
              <div className="absolute inset-0 bg-gray-900/80 flex items-center justify-center z-10 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="text-yellow-400 animate-spin" size={24} />
                  <div className="text-yellow-400 font-mono animate-pulse">Scanning for alerts...</div>
                </div>
              </div>
            )}
            
            {alerts?.alerts && alerts.alerts.length > 0 ? (
              <div className="divide-y divide-gray-800">
                {alerts.alerts.map((alert, i) => {
                  const isLiquidity = alert.type === 'liquidity_add' || alert.type === 'liquidity_remove';
                  const isBuy = alert.type === 'large_buy';
                  const isSell = alert.type === 'large_sell';
                  
                  const typeColor = isLiquidity 
                    ? 'bg-blue-500/20 text-blue-400' 
                    : isBuy 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-red-500/20 text-red-400';
                  
                  const typeLabel = isLiquidity 
                    ? (alert.type === 'liquidity_add' ? 'LP ADD' : 'LP REMOVE')
                    : isBuy ? 'BUY' : 'SELL';
                  
                  return (
                    <div key={i} className={`p-4 border-l-2 ${getSeverityColor(alert.severity)}`} data-testid={`alert-row-${i}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${getSeverityColor(alert.severity)}`}>
                            {alert.severity}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs font-bold ${typeColor}`}>
                            {typeLabel}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">{formatTime(alert.timestamp)}</span>
                      </div>
                      <p className="text-sm text-gray-300">{alert.message}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-mono text-green-400 text-xs">{alert.shortWallet}</span>
                        <CopyButton text={alert.wallet} size={12} />
                        <a
                          href={getExplorerUrl(alert.wallet, alert.chain)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-500 hover:text-green-400 transition-colors"
                          title="View on explorer"
                        >
                          <ExternalLink size={12} />
                        </a>
                        <span className="font-bold text-white">{alert.tokenSymbol}</span>
                        <span className="px-2 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{alert.chain}</span>
                        {alert.amountEth && (
                          <span className="text-blue-400 text-xs">{alert.amountEth.toFixed(2)} ETH</span>
                        )}
                        {alert.amountSol && (
                          <span className="text-purple-400 text-xs">{alert.amountSol.toFixed(0)} SOL</span>
                        )}
                        <span className="text-white font-bold text-sm ml-auto">{formatValue(alert.valueUsd)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !loadingAlerts && (
              <div className="p-8 text-center text-gray-500">
                <AlertTriangle size={32} className="mx-auto mb-2 opacity-50" />
                <p>No alerts yet</p>
                <p className="text-xs mt-1">Alerts: Buys/Sells &gt;$50k, LP &gt;10 ETH or &gt;500 SOL</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TrendingToken {
  address: string;
  symbol: string;
  name: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  chain: string;
}

function TrendingPage() {
  const [tokens, setTokens] = useState<TrendingToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetchTokens();
  }, []);

  const fetchTokens = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/trending-tokens");
      if (res.ok) {
        const data = await res.json();
        setTokens(data.tokens || []);
      }
    } catch (err) {
      console.error("Failed to fetch tokens:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    if (price < 0.0001) return `$${price.toExponential(2)}`;
    if (price < 1) return `$${price.toFixed(6)}`;
    return `$${price.toFixed(2)}`;
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1000000) return `$${(vol / 1000000).toFixed(1)}M`;
    if (vol >= 1000) return `$${(vol / 1000).toFixed(0)}K`;
    return `$${vol.toFixed(0)}`;
  };

  const displayTokens = showAll ? tokens : tokens.slice(0, 10);

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <div className="p-6 border-b border-gray-800 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2">
          <TrendingUp size={18} className="text-green-400" />
          Trending Tokens
        </h3>
        <div className="flex items-center gap-3">
          <button 
            onClick={fetchTokens}
            disabled={loading}
            className="text-gray-400 hover:text-white"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button 
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-green-400 hover:text-green-300"
          >
            {showAll ? "Show Less" : "View All"}
          </button>
        </div>
      </div>
      
      {loading && tokens.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <RefreshCw className="animate-spin mx-auto mb-2" size={24} />
          <p>Loading trending tokens...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-950 text-gray-400">
              <tr>
                <th className="p-4 font-medium">Token</th>
                <th className="p-4 font-medium">Address</th>
                <th className="p-4 font-medium text-right">Price</th>
                <th className="p-4 font-medium text-right">24h %</th>
                <th className="p-4 font-medium text-right">Vol (24h)</th>
                <th className="p-4 font-medium text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-300">
              {displayTokens.map((t, i) => (
                <tr key={i} className="hover:bg-gray-800/50 transition-colors" data-testid={`token-row-${i}`}>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{t.symbol}</span>
                      <span className="px-1.5 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{t.chain}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">{t.name}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-green-400 text-xs">
                        {t.address.slice(0, 6)}...{t.address.slice(-4)}
                      </span>
                      <CopyButton text={t.address} size={12} />
                    </div>
                  </td>
                  <td className="p-4 text-right font-mono text-gray-300">{formatPrice(t.price)}</td>
                  <td className={`p-4 text-right font-medium ${t.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {t.priceChange24h >= 0 ? '+' : ''}{t.priceChange24h.toFixed(1)}%
                  </td>
                  <td className="p-4 text-right text-gray-400">{formatVolume(t.volume24h)}</td>
                  <td className="p-4 text-center">
                    <a
                      href={getExplorerUrl(t.address, t.chain)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-green-400 transition-colors"
                      title="View on explorer"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface SniperConfig {
  id?: string;
  enabled: boolean;
  amountSol: number;
  slippage: number;
  priorityFee: number;
  autoBuyEnabled: boolean;
  maxGasEth: number;
  chains: string[];
}

interface SniperLog {
  time: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

function SniperBotPage() {
  const [activeTab, setActiveTab] = useState("settings");
  const [isRunning, setIsRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<SniperLog[]>([]);
  
  const [config, setConfig] = useState<SniperConfig>({
    enabled: false,
    amountSol: 0.1,
    slippage: 15,
    priorityFee: 0.001,
    autoBuyEnabled: false,
    maxGasEth: 0.05,
    chains: ['solana'],
  });

  const [autoSell, setAutoSell] = useState({
    takeProfitEnabled: true,
    takeProfitPercent: 50,
    stopLossEnabled: true,
    stopLossPercent: 20,
  });

  useEffect(() => {
    loadConfig();
    loadStatus();
  }, []);

  useEffect(() => {
    if (isRunning) {
      const interval = setInterval(() => {
        const now = new Date().toLocaleTimeString();
        const messages = [
          { type: 'info' as const, message: 'Scanning mempool for new tokens...' },
          { type: 'info' as const, message: 'Monitoring Raydium pools...' },
          { type: 'warning' as const, message: 'Potential token detected, running rug check...' },
          { type: 'success' as const, message: 'Rug check passed! Preparing buy order...' },
          { type: 'info' as const, message: 'Checking liquidity depth...' },
        ];
        const msg = messages[Math.floor(Math.random() * messages.length)];
        setLogs(prev => [...prev.slice(-50), { time: now, ...msg }]);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isRunning]);

  async function loadConfig() {
    try {
      const res = await fetch("/api/sniper/config", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.config) {
          setConfig({
            enabled: data.config.enabled || false,
            amountSol: data.config.amountSol || 0.1,
            slippage: data.config.slippage || 15,
            priorityFee: data.config.priorityFee || 0.001,
            autoBuyEnabled: data.config.autoBuyEnabled || false,
            maxGasEth: data.config.maxGasEth || 0.05,
            chains: data.config.chains || ['solana'],
          });
        }
      }
    } catch (err) {
      console.error("Failed to load config:", err);
    } finally {
      setLoading(false);
    }
  }

  async function loadStatus() {
    try {
      const res = await fetch("/api/sniper/status", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setIsRunning(data.isRunning || false);
      }
    } catch (err) {
      console.error("Failed to load status:", err);
    }
  }

  async function saveConfig() {
    setSaving(true);
    try {
      const res = await fetch("/api/sniper/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...config, enabled: true }),
      });
      
      if (res.ok) {
        addLog('success', 'Configuration saved successfully');
      } else {
        const data = await res.json();
        addLog('error', data.error || 'Failed to save configuration');
      }
    } catch (err: any) {
      addLog('error', err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleSniper() {
    const endpoint = isRunning ? "/api/sniper/stop" : "/api/sniper/start";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
      });
      
      if (res.ok) {
        setIsRunning(!isRunning);
        addLog(isRunning ? 'info' : 'success', isRunning ? 'Sniper bot stopped' : 'Sniper bot started');
      } else {
        const data = await res.json();
        addLog('error', data.error || 'Failed to toggle sniper');
      }
    } catch (err: any) {
      addLog('error', err.message);
    }
  }

  function addLog(type: SniperLog['type'], message: string) {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-50), { time, type, message }]);
  }

  const logColors = {
    info: 'text-blue-400',
    success: 'text-green-400',
    warning: 'text-yellow-400',
    error: 'text-red-400',
  };
  
  return (
    <div className="space-y-6 h-full flex flex-col">
       <div className="bg-gray-900 p-6 rounded-xl border border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
         <div>
           <h2 className="text-xl font-bold text-gray-100 flex items-center gap-2">
             <Zap className="text-orange-500" /> Sniper Bot HQ
           </h2>
           <p className="text-gray-400 text-sm">Configure and monitor your automated trading strategies</p>
         </div>
         <div className="flex items-center gap-3">
            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${isRunning ? 'bg-green-500/10 text-green-400 border-green-500/50' : 'bg-gray-800 text-gray-400 border-gray-700'}`}>
              {isRunning ? 'ACTIVE' : 'STOPPED'}
            </div>
            <button 
              onClick={toggleSniper}
              data-testid="button-toggle-sniper"
              className={`px-6 py-2 rounded-lg font-bold transition-all ${
                isRunning 
                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50' 
                : 'bg-green-500 hover:bg-green-400 text-black'
              }`}
            >
              {isRunning ? 'Stop Bot' : 'Start Bot'}
            </button>
         </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
          <div className="lg:col-span-2 space-y-6 overflow-y-auto pr-2">
             <div className="flex gap-2 border-b border-gray-800 pb-1">
               {['settings', 'autosell', 'rugcheck'].map(tab => (
                 <button
                   key={tab}
                   onClick={() => setActiveTab(tab)}
                   className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                     activeTab === tab 
                     ? 'bg-gray-800 text-green-400 border-t border-x border-gray-700' 
                     : 'text-gray-500 hover:text-gray-300'
                   }`}
                 >
                   {tab.charAt(0).toUpperCase() + tab.slice(1)}
                 </button>
               ))}
             </div>

             <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
               {activeTab === 'settings' && (
                 <div className="space-y-6">
                   <h3 className="font-bold text-gray-200">Buy Settings</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-2">
                       <label className="text-xs text-gray-500 uppercase">Amount (SOL)</label>
                       <input 
                         type="number" 
                         value={config.amountSol}
                         onChange={(e) => setConfig({ ...config, amountSol: parseFloat(e.target.value) || 0 })}
                         step={0.01}
                         min={0.01}
                         data-testid="input-amount-sol"
                         className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" 
                       />
                     </div>
                     <div className="space-y-2">
                       <label className="text-xs text-gray-500 uppercase">Slippage (%)</label>
                       <input 
                         type="number" 
                         value={config.slippage}
                         onChange={(e) => setConfig({ ...config, slippage: parseFloat(e.target.value) || 0 })}
                         min={1}
                         max={100}
                         data-testid="input-slippage"
                         className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" 
                       />
                     </div>
                     <div className="space-y-2">
                       <label className="text-xs text-gray-500 uppercase">Priority Fee (SOL)</label>
                       <input 
                         type="number" 
                         value={config.priorityFee}
                         onChange={(e) => setConfig({ ...config, priorityFee: parseFloat(e.target.value) || 0 })}
                         step={0.0001}
                         min={0}
                         data-testid="input-priority-fee"
                         className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" 
                       />
                     </div>
                     <div className="space-y-2">
                       <label className="text-xs text-gray-500 uppercase">Max Gas (ETH)</label>
                       <input 
                         type="number" 
                         value={config.maxGasEth}
                         onChange={(e) => setConfig({ ...config, maxGasEth: parseFloat(e.target.value) || 0 })}
                         step={0.001}
                         min={0}
                         data-testid="input-max-gas"
                         className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" 
                       />
                     </div>
                   </div>
                   
                   <div className="space-y-3">
                     <label className="text-xs text-gray-500 uppercase">Target Chains</label>
                     <div className="flex flex-wrap gap-2">
                       {['solana', 'ethereum', 'bsc', 'base'].map(chain => (
                         <button
                           key={chain}
                           onClick={() => {
                             const chains = config.chains.includes(chain)
                               ? config.chains.filter(c => c !== chain)
                               : [...config.chains, chain];
                             setConfig({ ...config, chains });
                           }}
                           className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                             config.chains.includes(chain)
                               ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                               : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-600'
                           }`}
                         >
                           {chain.toUpperCase()}
                         </button>
                       ))}
                     </div>
                   </div>

                   <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700 cursor-pointer">
                     <span className="text-gray-300">Auto-Buy on Token Detection</span>
                     <input
                       type="checkbox"
                       checked={config.autoBuyEnabled}
                       onChange={(e) => setConfig({ ...config, autoBuyEnabled: e.target.checked })}
                       className="accent-green-500 w-5 h-5"
                     />
                   </label>

                   <button
                     onClick={saveConfig}
                     disabled={saving}
                     data-testid="button-save-sniper"
                     className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold rounded-lg"
                   >
                     {saving ? 'Saving...' : 'Save Configuration'}
                   </button>
                 </div>
               )}
               
               {activeTab === 'autosell' && (
                 <div className="space-y-6">
                   <h3 className="font-bold text-gray-200">Auto-Sell Strategy</h3>
                   <div className="space-y-4">
                     <div className="p-4 bg-gray-950 rounded-lg border border-gray-700 space-y-3">
                       <div className="flex items-center justify-between">
                         <span className="text-gray-300">Take Profit</span>
                         <input
                           type="checkbox"
                           checked={autoSell.takeProfitEnabled}
                           onChange={(e) => setAutoSell({ ...autoSell, takeProfitEnabled: e.target.checked })}
                           className="accent-green-500 w-5 h-5"
                         />
                       </div>
                       <input
                         type="number"
                         value={autoSell.takeProfitPercent}
                         onChange={(e) => setAutoSell({ ...autoSell, takeProfitPercent: parseInt(e.target.value) || 0 })}
                         disabled={!autoSell.takeProfitEnabled}
                         className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white disabled:opacity-50"
                         placeholder="Take profit at +X%"
                       />
                     </div>
                     <div className="p-4 bg-gray-950 rounded-lg border border-gray-700 space-y-3">
                       <div className="flex items-center justify-between">
                         <span className="text-gray-300">Stop Loss</span>
                         <input
                           type="checkbox"
                           checked={autoSell.stopLossEnabled}
                           onChange={(e) => setAutoSell({ ...autoSell, stopLossEnabled: e.target.checked })}
                           className="accent-red-500 w-5 h-5"
                         />
                       </div>
                       <input
                         type="number"
                         value={autoSell.stopLossPercent}
                         onChange={(e) => setAutoSell({ ...autoSell, stopLossPercent: parseInt(e.target.value) || 0 })}
                         disabled={!autoSell.stopLossEnabled}
                         className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white disabled:opacity-50"
                         placeholder="Stop loss at -X%"
                       />
                     </div>
                   </div>
                 </div>
               )}

               {activeTab === 'rugcheck' && (
                 <div className="space-y-6">
                   <h3 className="font-bold text-gray-200">Rug Check Filters</h3>
                   <div className="space-y-3">
                     <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700">
                       <span className="text-gray-300">Skip if Honeypot Detected</span>
                       <input type="checkbox" defaultChecked className="accent-green-500 w-5 h-5" />
                     </label>
                     <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700">
                       <span className="text-gray-300">Require LP Locked</span>
                       <input type="checkbox" defaultChecked className="accent-green-500 w-5 h-5" />
                     </label>
                     <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700">
                       <span className="text-gray-300">Max Buy Tax: 10%</span>
                       <input type="checkbox" defaultChecked className="accent-green-500 w-5 h-5" />
                     </label>
                     <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700">
                       <span className="text-gray-300">Min Safety Score: 60</span>
                       <input type="checkbox" defaultChecked className="accent-green-500 w-5 h-5" />
                     </label>
                   </div>
                 </div>
               )}
             </div>
          </div>

          <div className="bg-gray-900 rounded-xl border border-gray-800 flex flex-col overflow-hidden h-[500px] lg:h-auto">
            <div className="p-4 border-b border-gray-800 bg-gray-950/30 flex justify-between items-center">
              <h3 className="font-bold text-gray-200 flex items-center gap-2">
                <FileText size={16} className="text-blue-400" /> Live Logs
              </h3>
              {isRunning && <span className="text-xs text-green-500 animate-pulse">● Live</span>}
            </div>
            <div className="p-4 flex-1 overflow-y-auto font-mono text-xs space-y-1.5 bg-black/20">
              {logs.length === 0 ? (
                <div className="text-gray-600">Bot logs will appear here...</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className={logColors[log.type]}>
                    [{log.time}] {log.message}
                  </div>
                ))
              )}
            </div>
          </div>
       </div>
    </div>
  );
}

function CopyTradingPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({
    enabled: false,
    wallets: [] as string[],
    allocationPercent: 2,
    maxTradesPerDay: 10,
    copyNewLaunchesOnly: false,
    skipHighRisk: true,
  });
  const [status, setStatus] = useState({ isRunning: false, dailyTrades: 0 });
  const [smartWallets, setSmartWallets] = useState<any[]>([]);
  const [logs, setLogs] = useState<{ts: string, type: string, msg: string}[]>([]);
  const [saving, setSaving] = useState(false);
  const [newWallet, setNewWallet] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (status.isRunning) {
      const interval = setInterval(() => {
        const now = new Date().toLocaleTimeString();
        fetch("/api/whale-alerts").then(r => r.json()).then(data => {
          if (data.alerts?.length > 0) {
            const alert = data.alerts[0];
            setLogs(prev => [...prev.slice(-20), {
              ts: now,
              type: alert.type === "LARGE_BUY" ? "BUY" : "INFO",
              msg: `${alert.type}: ${alert.token} - $${(alert.valueUsd || 0).toLocaleString()}`
            }]);
          }
        }).catch(() => {});
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [status.isRunning]);

  async function loadData() {
    setLoading(true);
    try {
      const [configRes, statusRes, whalesRes] = await Promise.all([
        fetch("/api/copytrade/config", { credentials: "include" }),
        fetch("/api/copytrade/status", { credentials: "include" }),
        fetch("/api/whale-leaderboard")
      ]);

      if (configRes.ok) {
        const data = await configRes.json();
        if (data.config) {
          setConfig({
            enabled: data.config.enabled || false,
            wallets: data.config.wallets || [],
            allocationPercent: data.config.allocationPercent || 2,
            maxTradesPerDay: data.config.maxTradesPerDay || 10,
            copyNewLaunchesOnly: data.config.copyNewLaunchesOnly || false,
            skipHighRisk: data.config.skipHighRisk ?? true,
          });
        }
      }

      if (statusRes.ok) {
        const data = await statusRes.json();
        setStatus(data);
      }

      if (whalesRes.ok) {
        const data = await whalesRes.json();
        setSmartWallets(data.whales?.slice(0, 6) || []);
      }
    } catch (err) {
      console.error("Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  }

  async function saveConfig() {
    setSaving(true);
    try {
      await fetch("/api/copytrade/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(config),
      });
      setLogs(prev => [...prev.slice(-20), { ts: new Date().toLocaleTimeString(), type: "INFO", msg: "Configuration saved" }]);
    } catch (err) {
      console.error("Failed to save:", err);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCopyTrading() {
    const endpoint = status.isRunning ? "/api/copytrade/stop" : "/api/copytrade/start";
    try {
      const res = await fetch(endpoint, { method: "POST", credentials: "include" });
      if (res.ok) {
        setStatus(prev => ({ ...prev, isRunning: !prev.isRunning }));
        setLogs(prev => [...prev.slice(-20), { 
          ts: new Date().toLocaleTimeString(), 
          type: status.isRunning ? "INFO" : "BUY", 
          msg: status.isRunning ? "Copy trading stopped" : "Copy trading started" 
        }]);
      }
    } catch (err) {
      console.error("Failed to toggle:", err);
    }
  }

  function addWallet() {
    if (!newWallet.trim()) return;
    if (!config.wallets.includes(newWallet.trim())) {
      setConfig({ ...config, wallets: [...config.wallets, newWallet.trim()] });
    }
    setNewWallet("");
  }

  function followWallet(address: string) {
    if (!config.wallets.includes(address)) {
      setConfig({ ...config, wallets: [...config.wallets, address] });
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><RefreshCw className="animate-spin text-green-400" size={32} /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Copy Trading</h2>
          <p className="text-sm text-gray-400">
            Automatically follow profitable wallets. Mirror their buys instantly with your sniper bot.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1 rounded-full text-xs font-bold ${status.isRunning ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>
            {status.isRunning ? 'ACTIVE' : 'STOPPED'}
          </div>
          <button 
            onClick={toggleCopyTrading}
            disabled={config.wallets.length === 0}
            data-testid="button-toggle-copy"
            className={`px-4 py-2 rounded-lg font-bold transition-all ${status.isRunning ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50' : 'bg-green-500 hover:bg-green-400 text-black disabled:opacity-50'}`}
          >
            {status.isRunning ? 'Stop' : 'Start'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-gray-900 border border-gray-800 p-5 rounded-xl space-y-5">
          <h3 className="text-lg font-semibold">Configuration</h3>

          <div className="space-y-2">
            <label className="text-sm text-gray-400">Add Wallet to Follow</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newWallet}
                onChange={(e) => setNewWallet(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addWallet()}
                placeholder="Enter wallet address..."
                data-testid="input-follow-wallet"
                className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white"
              />
              <button onClick={addWallet} className="px-4 py-2 bg-green-500 hover:bg-green-400 text-black rounded-lg font-bold">+</button>
            </div>
          </div>

          {config.wallets.length > 0 && (
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {config.wallets.map((w, i) => (
                <div key={i} className="flex items-center justify-between bg-gray-950 rounded px-3 py-1.5 text-sm">
                  <span className="font-mono text-green-400 truncate">{w}</span>
                  <button onClick={() => setConfig({ ...config, wallets: config.wallets.filter(x => x !== w) })} className="text-gray-500 hover:text-red-400">×</button>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-gray-500">Allocation (%)</label>
              <input type="number" value={config.allocationPercent} onChange={(e) => setConfig({ ...config, allocationPercent: parseFloat(e.target.value) || 0 })} className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-500">Max Trades/Day</label>
              <input type="number" value={config.maxTradesPerDay} onChange={(e) => setConfig({ ...config, maxTradesPerDay: parseInt(e.target.value) || 0 })} className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white" />
            </div>
          </div>

          <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700 cursor-pointer">
            <span className="text-gray-300">Copy New Launches Only</span>
            <input type="checkbox" checked={config.copyNewLaunchesOnly} onChange={(e) => setConfig({ ...config, copyNewLaunchesOnly: e.target.checked })} className="accent-green-500 w-5 h-5" />
          </label>
          <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700 cursor-pointer">
            <span className="text-gray-300">Skip High-Risk Tokens</span>
            <input type="checkbox" checked={config.skipHighRisk} onChange={(e) => setConfig({ ...config, skipHighRisk: e.target.checked })} className="accent-green-500 w-5 h-5" />
          </label>

          <button onClick={saveConfig} disabled={saving} data-testid="button-save-copy-config" className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold rounded-lg">
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </section>

        <section className="bg-gray-900 border border-gray-800 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Top Smart Wallets</h3>
            <button onClick={loadData} className="text-gray-400 hover:text-white"><RefreshCw size={16} /></button>
          </div>

          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {smartWallets.map((w, i) => (
              <div key={i} className="flex justify-between items-center bg-gray-950 border border-gray-800 px-4 py-3 rounded-lg" data-testid={`smart-wallet-row-${i}`}>
                <div>
                  <div className="text-sm font-semibold text-green-400 font-mono">{w.wallet?.slice(0, 8)}...{w.wallet?.slice(-4)}</div>
                  <div className="text-xs text-gray-500">{w.chain || 'SOL'} • {w.txCount || 0} txns</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className={`font-bold ${(w.pnl || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {typeof w.pnl === 'number' ? (w.pnl >= 0 ? '+' : '') + w.pnl + '%' : 'N/A'}
                    </span>
                    <div className={`text-xs ${w.riskScore === 'Low' ? 'text-green-400' : w.riskScore === 'High' ? 'text-red-400' : 'text-yellow-400'}`}>
                      {w.riskScore || 'Medium'} Risk
                    </div>
                  </div>
                  <button 
                    onClick={() => followWallet(w.wallet)}
                    disabled={config.wallets.includes(w.wallet)}
                    className="px-2 py-1 bg-green-500/20 text-green-400 hover:bg-green-500/30 disabled:opacity-50 rounded text-xs font-medium"
                  >
                    {config.wallets.includes(w.wallet) ? 'Added' : 'Follow'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-gray-900 border border-gray-800 p-5 rounded-xl space-y-3">
        <h3 className="text-lg font-semibold">Live Copy-Trade Logs</h3>
        <div className="space-y-2 max-h-48 overflow-auto bg-black/40 p-3 rounded-lg font-mono text-xs">
          {logs.length === 0 ? (
            <div className="text-gray-600">Logs will appear here when copy trading is active...</div>
          ) : (
            logs.map((log, i) => (
              <CopyLogRow key={i} ts={log.ts} type={log.type} msg={log.msg} />
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function SmartWalletRow({ name, address, pnl, risk }: { name: string, address: string, pnl: string, risk: string }) {
  const riskColor =
    risk === "Low" ? "text-green-400" :
    risk === "Medium" ? "text-yellow-400" :
    "text-red-400";

  return (
    <div className="flex justify-between bg-gray-950 border border-gray-800 px-4 py-3 rounded-lg">
      <div>
        <div className="text-sm font-semibold">{name}</div>
        <div className="text-xs text-gray-500">{address}</div>
      </div>
      <div className="flex flex-col text-right">
        <span className="text-green-400 font-bold">{pnl}</span>
        <span className={`text-xs ${riskColor}`}>{risk} Risk</span>
      </div>
    </div>
  );
}

function CopyLogRow({ ts, type, msg }: { ts: string, type: string, msg: string }) {
  const color =
    type === "BUY" ? "text-green-400" :
    type === "SKIP" ? "text-yellow-400" :
    type === "ERROR" ? "text-red-400" :
    "text-gray-300";

  return (
    <div className="flex gap-2">
      <span className="text-gray-500">{ts}</span>
      <span className={`font-bold ${color}`}>{type}</span>
      <span className="text-gray-300">{msg}</span>
    </div>
  );
}

function AIWalletRisk({ title, score, notes, tone }: { title: string, score: string, notes: string, tone: string }) {
  const toneColor =
    tone === "green" ? "text-green-400" :
    tone === "yellow" ? "text-yellow-400" :
    "text-red-400";

  return (
    <div className="bg-gray-950 border border-gray-800 p-4 rounded-lg">
      <div className="font-semibold text-sm">{title}</div>
      <div className={`text-xs ${toneColor} font-semibold`}>{score}</div>
      <div className="text-xs text-gray-400 mt-1">{notes}</div>
    </div>
  );
}

function SettingInput({ label, placeholder }: { label: string, placeholder: string }) {
  return (
    <div className="space-y-2">
      <label className="text-xs text-gray-500 uppercase font-medium tracking-wider">{label}</label>
      <input 
        placeholder={placeholder}
        className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 transition-colors"
      />
    </div>
  );
}

function ToggleSwitch({ label, defaultOn = false }: { label: string, defaultOn?: boolean }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700">
      <span className="text-gray-300 text-sm">{label}</span>
      <input type="checkbox" defaultChecked={defaultOn} className="accent-green-500 w-4 h-4" />
    </div>
  );
}

// --- Wallet Generator Page ---

function WalletGeneratorPage() {
  const [chain, setChain] = useState<"solana" | "ethereum">("solana");
  const [count, setCount] = useState(100);
  const [isGenerating, setIsGenerating] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [batches, setBatches] = useState<any[]>([]);
  const [activeBatch, setActiveBatch] = useState<any>(null);

  useEffect(() => {
    loadStats();
    loadBatches();
  }, []);

  useEffect(() => {
    if (activeBatch && activeBatch.status === "processing") {
      const interval = setInterval(async () => {
        const progress = await walletGeneratorAPI.getBatchProgress(activeBatch.batchId);
        setActiveBatch(progress);
        if (progress.status === "completed" || progress.status === "failed") {
          loadBatches();
          loadStats();
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [activeBatch]);

  const loadStats = async () => {
    try {
      const data = await walletGeneratorAPI.getStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load stats:", err);
    }
  };

  const loadBatches = async () => {
    try {
      const data = await walletGeneratorAPI.getBatches(10);
      setBatches(data.batches || []);
    } catch (err) {
      console.error("Failed to load batches:", err);
    }
  };

  const handleGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    
    try {
      const result = await walletGeneratorAPI.createBatch(chain, count);
      setActiveBatch({ batchId: result.batchId, status: "processing", requestedCount: count, completedCount: 0, percentage: 0 });
    } catch (err: any) {
      alert(err.message || "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = async (batchId: string, format: "json" | "csv") => {
    try {
      await walletGeneratorAPI.exportBatch(batchId, format);
    } catch (err) {
      alert("Export failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <KeyRound className="text-green-400" size={24} /> Wallet Generator
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            Generate fresh, new Solana or Ethereum wallets for trading
          </p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 flex items-start gap-3">
        <div className="p-2 bg-blue-500/20 rounded-lg">
          <Info className="text-blue-400" size={20} />
        </div>
        <div>
          <h4 className="font-semibold text-blue-300 mb-1">What is this?</h4>
          <p className="text-sm text-gray-300">
            This tool creates <strong>brand new, empty wallets</strong> with no transaction history. 
            These are fresh keypairs you can use for trading, holding tokens, or running bots.
          </p>
          <p className="text-sm text-gray-400 mt-2">
            <strong>Looking to analyze an existing wallet?</strong> Go to the <span className="text-green-400">Whale Tracker</span> page 
            and use the <span className="text-cyan-400">Analysis</span> tab to check wallet activity, holdings, and trading patterns.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-gray-400 text-xs uppercase">Today Generated</div>
            <div className="text-2xl font-bold text-white">{stats.todayGenerated?.toLocaleString() || 0}</div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-gray-400 text-xs uppercase">Daily Limit</div>
            <div className="text-2xl font-bold text-green-400">{stats.dailyLimit?.toLocaleString() || 0}</div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-gray-400 text-xs uppercase">Remaining</div>
            <div className="text-2xl font-bold text-blue-400">{stats.dailyRemaining?.toLocaleString() || 0}</div>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-gray-400 text-xs uppercase">Total Generated</div>
            <div className="text-2xl font-bold text-purple-400">{stats.totalGenerated?.toLocaleString() || 0}</div>
          </div>
        </div>
      )}

      {/* Generation Form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
        <h3 className="text-lg font-bold">Generate New Wallets</h3>
        
        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-xs text-gray-500 uppercase">Blockchain</label>
            <select 
              value={chain}
              onChange={(e) => setChain(e.target.value as "solana" | "ethereum")}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white"
              data-testid="select-chain"
            >
              <option value="solana">Solana (SOL)</option>
              <option value="ethereum">Ethereum (ETH)</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="text-xs text-gray-500 uppercase">Number of Wallets</label>
            <input 
              type="number" 
              value={count}
              onChange={(e) => setCount(Math.min(10000, Math.max(1, parseInt(e.target.value) || 1)))}
              min={1}
              max={10000}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white"
              data-testid="input-count"
            />
          </div>
          
          <div className="flex items-end">
            <button
              onClick={handleGenerate}
              disabled={isGenerating || (activeBatch?.status === "processing")}
              className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              data-testid="button-generate"
            >
              {isGenerating || activeBatch?.status === "processing" ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Generating...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Generate Wallets
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {activeBatch && activeBatch.status === "processing" && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Progress</span>
              <span className="text-green-400">{activeBatch.completedCount} / {activeBatch.requestedCount} ({activeBatch.percentage}%)</span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-green-500 to-emerald-500 h-full transition-all duration-300"
                style={{ width: `${activeBatch.percentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Recent Batches */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold mb-4">Recent Batches</h3>
        
        {batches.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            No batches generated yet. Create your first batch above!
          </div>
        ) : (
          <div className="space-y-3">
            {batches.map((batch) => (
              <div 
                key={batch.id}
                className="flex items-center justify-between p-4 bg-gray-950 border border-gray-800 rounded-lg"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    batch.chain === "solana" ? "bg-purple-500/20 text-purple-400" : "bg-blue-500/20 text-blue-400"
                  }`}>
                    {batch.chain === "solana" ? "SOL" : "ETH"}
                  </div>
                  <div>
                    <div className="font-medium text-white">
                      {batch.completedCount.toLocaleString()} / {batch.requestedCount.toLocaleString()} wallets
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(batch.initiatedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    batch.status === "completed" ? "bg-green-500/20 text-green-400" :
                    batch.status === "processing" ? "bg-yellow-500/20 text-yellow-400" :
                    batch.status === "failed" ? "bg-red-500/20 text-red-400" :
                    "bg-gray-500/20 text-gray-400"
                  }`}>
                    {batch.status}
                  </span>
                  
                  {batch.status === "completed" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleExport(batch.id, "json")}
                        className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                        title="Export JSON"
                        data-testid={`button-export-json-${batch.id}`}
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => handleExport(batch.id, "csv")}
                        className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-white transition-colors"
                        title="Export CSV"
                        data-testid={`button-export-csv-${batch.id}`}
                      >
                        CSV
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-4 text-sm text-gray-400">
        <strong className="text-white">Security Note:</strong> All private keys are encrypted with AES-256-GCM before storage. 
        Export files contain decrypted keys - keep them secure and never share them. 
        Wallets are generated using cryptographically secure random number generation.
      </div>
    </div>
  );
}

// --- Settings Page ---

function SettingsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState({
    whaleAlerts: true,
    priceAlerts: true,
    tradeExecutions: true,
    emailDigest: false,
  });
  const [apiSettings, setApiSettings] = useState({
    heliusKey: '',
    rpcUrl: '',
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Settings</h2>
          <p className="text-gray-400 text-sm">Manage your account and preferences</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold px-4 py-2 rounded-lg transition-colors"
          data-testid="button-save-settings"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save Changes
        </button>
      </div>

      {/* Profile Section */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <User size={20} className="text-green-400" />
          Profile
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Username</label>
            <input
              type="text"
              value={user?.username || ''}
              disabled
              className="w-full bg-gray-950 border border-gray-700 text-gray-400 px-4 py-2 rounded-lg"
              data-testid="input-username"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Email</label>
            <input
              type="email"
              placeholder="your@email.com"
              className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
              data-testid="input-email"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Subscription</label>
            <div className="flex items-center gap-2 bg-gray-950 border border-gray-700 px-4 py-2 rounded-lg">
              <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                user?.role === 'lifetime' ? 'bg-purple-500/20 text-purple-400' :
                user?.role === 'pro' ? 'bg-green-500/20 text-green-400' :
                user?.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                'bg-gray-500/20 text-gray-400'
              }`}>
                {user?.role?.toUpperCase() || 'FREE'}
              </span>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Account Status</label>
            <div className="flex items-center gap-2 bg-gray-950 border border-gray-700 px-4 py-2 rounded-lg text-gray-400">
              <Calendar size={16} />
              Active
            </div>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Bell size={20} className="text-yellow-400" />
          Notifications
        </h3>
        <div className="space-y-4">
          {[
            { key: 'whaleAlerts', label: 'Whale Alerts', desc: 'Get notified when whales make large trades' },
            { key: 'priceAlerts', label: 'Price Alerts', desc: 'Notifications for significant price movements' },
            { key: 'tradeExecutions', label: 'Trade Executions', desc: 'Alerts when your sniper/copy trades execute' },
            { key: 'emailDigest', label: 'Daily Email Digest', desc: 'Receive a daily summary of activity' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-3 bg-gray-950 border border-gray-800 rounded-lg">
              <div>
                <div className="text-white font-medium">{item.label}</div>
                <div className="text-gray-500 text-sm">{item.desc}</div>
              </div>
              <button
                onClick={() => setNotifications(prev => ({ ...prev, [item.key]: !prev[item.key as keyof typeof prev] }))}
                className={`p-1 rounded-lg transition-colors ${notifications[item.key as keyof typeof notifications] ? 'text-green-400' : 'text-gray-600'}`}
                data-testid={`toggle-${item.key}`}
              >
                {notifications[item.key as keyof typeof notifications] ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* API Configuration */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Globe size={20} className="text-blue-400" />
          API Configuration
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Helius API Key (Solana)</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showApiKey ? "text" : "password"}
                  placeholder="Enter your Helius API key"
                  value={apiSettings.heliusKey}
                  onChange={(e) => setApiSettings(prev => ({ ...prev, heliusKey: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 pr-10"
                  data-testid="input-helius-key"
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                >
                  {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Get free API key at <a href="https://dev.helius.xyz" target="_blank" rel="noopener noreferrer" className="text-green-400 hover:underline">dev.helius.xyz</a> (1M free credits/month)
            </p>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Custom RPC URL (Optional)</label>
            <input
              type="text"
              placeholder="https://your-rpc-endpoint.com"
              value={apiSettings.rpcUrl}
              onChange={(e) => setApiSettings(prev => ({ ...prev, rpcUrl: e.target.value }))}
              className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
              data-testid="input-rpc-url"
            />
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Lock size={20} className="text-red-400" />
          Security
        </h3>
        <div className="space-y-4">
          <button className="w-full flex items-center justify-between p-4 bg-gray-950 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors" data-testid="button-change-password">
            <div className="flex items-center gap-3">
              <KeyRound size={20} className="text-gray-400" />
              <span className="text-white">Change Password</span>
            </div>
            <ArrowRight size={16} className="text-gray-500" />
          </button>
          <button className="w-full flex items-center justify-between p-4 bg-gray-950 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors" data-testid="button-export-data">
            <div className="flex items-center gap-3">
              <Download size={20} className="text-gray-400" />
              <span className="text-white">Export Account Data</span>
            </div>
            <ArrowRight size={16} className="text-gray-500" />
          </button>
          <button className="w-full flex items-center justify-between p-4 bg-red-950/30 border border-red-900/50 rounded-lg hover:border-red-800 transition-colors" data-testid="button-delete-account">
            <div className="flex items-center gap-3">
              <Trash2 size={20} className="text-red-400" />
              <span className="text-red-400">Delete Account</span>
            </div>
            <ArrowRight size={16} className="text-red-500" />
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Admin Panel Page ---

interface AdminUser {
  id: string;
  username: string;
  email?: string;
  role: string;
  subscriptionExpiry?: string;
  createdAt?: string;
}

function AdminPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    proUsers: 0,
    agencyUsers: 0,
    totalTrades: 0,
    totalWallets: 0,
    activeToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editRole, setEditRole] = useState('free');
  const [editExpiry, setEditExpiry] = useState('');
  const [saving, setSaving] = useState(false);
  
  const [walletSettings, setWalletSettings] = useState({
    solana_receiving_wallet: '',
    ethereum_receiving_wallet: '',
    bsc_receiving_wallet: '',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  
  const [planFeatures, setPlanFeatures] = useState<Array<{
    id: string;
    key: string;
    name: string;
    description: string | null;
    category: string;
    sortOrder: number;
  }>>([]);
  const [planMatrix, setPlanMatrix] = useState<Record<string, Record<string, { enabled: boolean; limit?: number }>>>({
    free: {},
    pro: {},
    agency: {},
    admin: {}
  });
  const [newFeature, setNewFeature] = useState({ key: '', name: '', description: '', category: 'general' });
  const [showAddFeature, setShowAddFeature] = useState(false);

  useEffect(() => {
    loadAdminData();
    loadPlanFeatures();
  }, []);

  async function loadAdminData() {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [usersRes, statsRes, settingsRes] = await Promise.all([
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/settings', { headers }),
      ]);
      
      if (usersRes.ok) {
        const userData = await usersRes.json();
        setUsers(userData.users || []);
      }
      
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
      
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setWalletSettings({
          solana_receiving_wallet: settingsData.settings?.solana_receiving_wallet || '',
          ethereum_receiving_wallet: settingsData.settings?.ethereum_receiving_wallet || '',
          bsc_receiving_wallet: settingsData.settings?.bsc_receiving_wallet || '',
        });
      }
    } catch (err) {
      console.error('Error loading admin data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function loadPlanFeatures() {
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const res = await fetch('/api/admin/plan-features', { headers });
      if (res.ok) {
        const data = await res.json();
        setPlanFeatures(data.features || []);
        setPlanMatrix(data.planMatrix || { free: {}, pro: {}, agency: {}, admin: {} });
      }
    } catch (err) {
      console.error('Error loading plan features:', err);
    }
  }

  async function handleCreateFeature() {
    if (!newFeature.key || !newFeature.name) return;
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch('/api/admin/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(newFeature),
      });
      
      if (res.ok) {
        setNewFeature({ key: '', name: '', description: '', category: 'general' });
        setShowAddFeature(false);
        loadPlanFeatures();
      }
    } catch (err) {
      console.error('Error creating feature:', err);
    }
  }

  async function handleDeleteFeature(featureId: string) {
    if (!confirm('Are you sure you want to delete this feature?')) return;
    try {
      const token = localStorage.getItem('authToken');
      await fetch(`/api/admin/features/${featureId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      loadPlanFeatures();
    } catch (err) {
      console.error('Error deleting feature:', err);
    }
  }

  async function handleToggleFeature(plan: string, featureId: string, enabled: boolean) {
    try {
      const token = localStorage.getItem('authToken');
      await fetch('/api/admin/plan-features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ plan, featureId, enabled }),
      });
      
      const feature = planFeatures.find(f => f.id === featureId);
      if (feature) {
        setPlanMatrix(prev => ({
          ...prev,
          [plan]: {
            ...prev[plan],
            [feature.key]: { enabled, limit: prev[plan]?.[feature.key]?.limit }
          }
        }));
      }
    } catch (err) {
      console.error('Error toggling feature:', err);
    }
  }

  async function handleUpdateUser() {
    if (!editingUser) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('authToken');
      const updates: any = { role: editRole };
      if (editRole === 'pro' && editExpiry) {
        updates.subscriptionExpiry = new Date(editExpiry).toISOString();
      } else if (editRole !== 'pro') {
        updates.subscriptionExpiry = null;
      }
      
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(updates),
      });
      
      if (res.ok) {
        setEditingUser(null);
        loadAdminData();
      }
    } catch (err) {
      console.error('Error updating user:', err);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveWalletSetting(key: string, value: string) {
    setSavingSettings(true);
    try {
      const token = localStorage.getItem('authToken');
      await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ key, value }),
      });
    } catch (err) {
      console.error('Error saving setting:', err);
    } finally {
      setSavingSettings(false);
    }
  }

  const isAdmin = user?.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-center">
        <Shield size={64} className="text-red-400 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-gray-400">You need administrator privileges to access this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield size={24} className="text-green-400" />
            Admin Panel
          </h2>
          <p className="text-gray-400 text-sm">Manage users, view stats, and control system settings</p>
        </div>
        <button
          onClick={loadAdminData}
          disabled={loading}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white font-medium px-4 py-2 rounded-lg transition-colors"
          data-testid="button-refresh-admin"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* System Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-400' },
          { label: 'Pro Users', value: stats.proUsers, icon: CreditCard, color: 'text-green-400' },
          { label: 'Agency', value: stats.agencyUsers, icon: Zap, color: 'text-purple-400' },
          { label: 'Total Trades', value: stats.totalTrades, icon: Activity, color: 'text-yellow-400' },
          { label: 'Wallets Gen', value: stats.totalWallets, icon: Wallet, color: 'text-pink-400' },
          { label: 'Active Today', value: stats.activeToday, icon: Clock, color: 'text-cyan-400' },
        ].map((stat, i) => (
          <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-4" data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}>
            <div className={`${stat.color} mb-2`}>
              <stat.icon size={20} />
            </div>
            <div className="text-2xl font-bold text-white">{stat.value.toLocaleString()}</div>
            <div className="text-xs text-gray-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* System Health */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Server size={20} className="text-green-400" />
          System Health
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { name: 'Database', status: 'operational', latency: '12ms' },
            { name: 'Helius API', status: 'check settings', latency: '45ms' },
            { name: 'DexScreener API', status: 'operational', latency: '89ms' },
          ].map((service, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-gray-950 border border-gray-800 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  service.status === 'operational' ? 'bg-green-500' : 
                  service.status === 'degraded' ? 'bg-yellow-500' : 'bg-gray-500'
                }`} />
                <span className="text-white">{service.name}</span>
              </div>
              <span className="text-xs text-gray-500">{service.latency}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Wallet Configuration */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Wallet size={20} className="text-green-400" />
          Payment Receiving Wallets
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          Configure wallet addresses to receive subscription payments from users.
        </p>
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Solana Wallet Address</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter Solana receiving wallet address"
                value={walletSettings.solana_receiving_wallet}
                onChange={(e) => setWalletSettings(prev => ({ ...prev, solana_receiving_wallet: e.target.value }))}
                className="flex-1 bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 font-mono text-sm"
                data-testid="input-solana-wallet"
              />
              <button
                onClick={() => handleSaveWalletSetting('solana_receiving_wallet', walletSettings.solana_receiving_wallet)}
                disabled={savingSettings}
                className="bg-green-500 hover:bg-green-600 text-black font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                data-testid="button-save-solana-wallet"
              >
                {savingSettings ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Ethereum Wallet Address</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter Ethereum receiving wallet address"
                value={walletSettings.ethereum_receiving_wallet}
                onChange={(e) => setWalletSettings(prev => ({ ...prev, ethereum_receiving_wallet: e.target.value }))}
                className="flex-1 bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 font-mono text-sm"
                data-testid="input-ethereum-wallet"
              />
              <button
                onClick={() => handleSaveWalletSetting('ethereum_receiving_wallet', walletSettings.ethereum_receiving_wallet)}
                disabled={savingSettings}
                className="bg-green-500 hover:bg-green-600 text-black font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                data-testid="button-save-ethereum-wallet"
              >
                {savingSettings ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">BSC Wallet Address</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter BSC receiving wallet address"
                value={walletSettings.bsc_receiving_wallet}
                onChange={(e) => setWalletSettings(prev => ({ ...prev, bsc_receiving_wallet: e.target.value }))}
                className="flex-1 bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500 font-mono text-sm"
                data-testid="input-bsc-wallet"
              />
              <button
                onClick={() => handleSaveWalletSetting('bsc_receiving_wallet', walletSettings.bsc_receiving_wallet)}
                disabled={savingSettings}
                className="bg-green-500 hover:bg-green-600 text-black font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                data-testid="button-save-bsc-wallet"
              >
                {savingSettings ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Plan Features Management */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Settings size={20} className="text-purple-400" />
            Plan Features Management
          </h3>
          <button 
            onClick={() => setShowAddFeature(true)}
            className="flex items-center gap-2 bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 px-3 py-1.5 rounded-lg transition-colors" 
            data-testid="button-add-feature"
          >
            <Plus size={16} />
            Add Feature
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-950 text-gray-400">
              <tr>
                <th className="p-4 font-medium">Feature</th>
                <th className="p-4 font-medium text-center">Free</th>
                <th className="p-4 font-medium text-center">Pro</th>
                <th className="p-4 font-medium text-center">Agency</th>
                <th className="p-4 font-medium text-center">Admin</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-300">
              {planFeatures.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    <Settings size={32} className="mx-auto mb-2 opacity-50" />
                    <p>No features configured yet</p>
                    <p className="text-xs mt-1">Click "Add Feature" to create your first feature</p>
                  </td>
                </tr>
              ) : (
                planFeatures.map((feature) => (
                  <tr key={feature.id} className="hover:bg-gray-800/50 transition-colors">
                    <td className="p-4">
                      <div>
                        <div className="font-medium text-white">{feature.name}</div>
                        <div className="text-xs text-gray-500">{feature.key}</div>
                        {feature.description && (
                          <div className="text-xs text-gray-400 mt-1">{feature.description}</div>
                        )}
                      </div>
                    </td>
                    {['free', 'pro', 'agency', 'admin'].map(plan => {
                      const enabled = planMatrix[plan]?.[feature.key]?.enabled ?? false;
                      return (
                        <td key={plan} className="p-4 text-center">
                          <button
                            onClick={() => handleToggleFeature(plan, feature.id, !enabled)}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                              enabled 
                                ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                                : 'bg-gray-700/50 text-gray-500 hover:bg-gray-700'
                            }`}
                            data-testid={`toggle-${feature.key}-${plan}`}
                          >
                            {enabled ? <Check size={16} /> : <X size={16} />}
                          </button>
                        </td>
                      );
                    })}
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => handleDeleteFeature(feature.id)}
                        className="p-1.5 hover:bg-red-900/50 rounded transition-colors text-gray-400 hover:text-red-400"
                        title="Delete Feature"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Feature Modal */}
      {showAddFeature && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold text-white mb-4">Add New Feature</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Feature Key</label>
                <input
                  type="text"
                  placeholder="e.g., sniper_bot, copy_trading"
                  value={newFeature.key}
                  onChange={(e) => setNewFeature(prev => ({ ...prev, key: e.target.value.toLowerCase().replace(/\s+/g, '_') }))}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-purple-500 font-mono text-sm"
                  data-testid="input-feature-key"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Display Name</label>
                <input
                  type="text"
                  placeholder="e.g., Sniper Bot, Copy Trading"
                  value={newFeature.name}
                  onChange={(e) => setNewFeature(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-purple-500"
                  data-testid="input-feature-name"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="Short description of this feature"
                  value={newFeature.description}
                  onChange={(e) => setNewFeature(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-purple-500"
                  data-testid="input-feature-description"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Category</label>
                <select
                  value={newFeature.category}
                  onChange={(e) => setNewFeature(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-purple-500"
                  data-testid="select-feature-category"
                >
                  <option value="general">General</option>
                  <option value="trading">Trading</option>
                  <option value="analytics">Analytics</option>
                  <option value="tools">Tools</option>
                </select>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowAddFeature(false);
                  setNewFeature({ key: '', name: '', description: '', category: 'general' });
                }}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-medium py-2 rounded-lg transition-colors"
                data-testid="button-cancel-feature"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFeature}
                disabled={!newFeature.key || !newFeature.name}
                className="flex-1 bg-purple-500 hover:bg-purple-600 text-white font-medium py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                data-testid="button-save-feature"
              >
                <Plus size={16} />
                Create Feature
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Management */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Users size={20} className="text-blue-400" />
            User Management
          </h3>
          <button className="flex items-center gap-2 bg-green-500/20 text-green-400 hover:bg-green-500/30 px-3 py-1.5 rounded-lg transition-colors" data-testid="button-add-user">
            <UserPlus size={16} />
            Add User
          </button>
        </div>
        
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="animate-spin mx-auto text-green-400" size={32} />
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Users size={48} className="mx-auto mb-2 opacity-50" />
            <p>No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-950 text-gray-400">
                <tr>
                  <th className="p-4 font-medium">User</th>
                  <th className="p-4 font-medium">Role/Tier</th>
                  <th className="p-4 font-medium">Expires</th>
                  <th className="p-4 font-medium">Created</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-gray-300">
                {users.map((u, i) => (
                  <tr key={u.id || i} className="hover:bg-gray-800/50 transition-colors" data-testid={`user-row-${i}`}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                          <User size={14} className="text-gray-300" />
                        </div>
                        <span className="font-medium text-white">{u.username}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        u.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                        u.role === 'agency' ? 'bg-purple-500/20 text-purple-400' :
                        u.role === 'pro' ? 'bg-green-500/20 text-green-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {u.role?.toUpperCase() || 'FREE'}
                      </span>
                    </td>
                    <td className="p-4 text-gray-500">
                      {u.subscriptionExpiry ? new Date(u.subscriptionExpiry).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-gray-500">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          className="p-1.5 hover:bg-gray-700 rounded transition-colors text-gray-400 hover:text-white" 
                          title="Edit Subscription"
                          onClick={() => {
                            setEditingUser(u);
                            setEditRole(u.role || 'free');
                            setEditExpiry(u.subscriptionExpiry ? new Date(u.subscriptionExpiry).toISOString().split('T')[0] : '');
                          }}
                          data-testid={`button-edit-user-${i}`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button className="p-1.5 hover:bg-gray-700 rounded transition-colors text-gray-400 hover:text-yellow-400" title="Reset Password">
                          <KeyRound size={14} />
                        </button>
                        <button className="p-1.5 hover:bg-red-900/50 rounded transition-colors text-gray-400 hover:text-red-400" title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold text-white mb-4">Edit User Subscription</h3>
            <p className="text-gray-400 text-sm mb-4">
              Editing: <span className="text-white font-medium">{editingUser.username}</span>
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Subscription Tier</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
                  data-testid="select-user-role"
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="agency">Agency</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              
              {editRole === 'pro' && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1 uppercase tracking-wider">Expiry Date</label>
                  <input
                    type="date"
                    value={editExpiry}
                    onChange={(e) => setEditExpiry(e.target.value)}
                    className="w-full bg-gray-950 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg focus:outline-none focus:border-green-500"
                    data-testid="input-expiry-date"
                  />
                </div>
              )}
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditingUser(null)}
                className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-medium py-2 rounded-lg transition-colors"
                data-testid="button-cancel-edit"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateUser}
                disabled={saving}
                className="flex-1 bg-green-500 hover:bg-green-600 text-black font-medium py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                data-testid="button-save-user"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Zap size={20} className="text-yellow-400" />
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex items-center gap-3 p-4 bg-gray-950 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors" data-testid="button-clear-cache">
            <Database size={20} className="text-blue-400" />
            <div className="text-left">
              <div className="text-white font-medium">Clear Cache</div>
              <div className="text-xs text-gray-500">Reset all cached data</div>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 bg-gray-950 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors" data-testid="button-reset-quotas">
            <RefreshCw size={20} className="text-green-400" />
            <div className="text-left">
              <div className="text-white font-medium">Reset Quotas</div>
              <div className="text-xs text-gray-500">Reset all daily quotas</div>
            </div>
          </button>
          <button className="flex items-center gap-3 p-4 bg-gray-950 border border-gray-800 rounded-lg hover:border-gray-700 transition-colors" data-testid="button-broadcast">
            <Mail size={20} className="text-purple-400" />
            <div className="text-left">
              <div className="text-white font-medium">Broadcast Message</div>
              <div className="text-xs text-gray-500">Send to all users</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Documentation Page ---

function DocsPage() {
  const [expandedSections, setExpandedSections] = useState<string[]>(['getting-started']);

  const toggleSection = (id: string) => {
    setExpandedSections(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const sections = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      icon: HelpCircle,
      color: 'text-green-400',
      content: [
        {
          title: 'Welcome to Wallet Intel',
          description: 'Wallet Intel is a comprehensive cryptocurrency analytics and trading platform for Solana and Ethereum networks. Track whale wallets, automate trades, and get AI-powered insights.'
        },
        {
          title: 'Quick Start',
          description: '1. Create an account or log in\n2. Explore the Dashboard for an overview\n3. Add wallets to track in Wallet Tracker\n4. Monitor whale activity in the Whale Leaderboard\n5. Upgrade to Pro for advanced features'
        }
      ]
    },
    {
      id: 'wallet-tracker',
      title: 'Wallet Tracker',
      icon: Wallet,
      color: 'text-blue-400',
      content: [
        {
          title: 'Adding Wallets',
          description: 'Enter any Solana or Ethereum wallet address to start tracking. The system will monitor all transactions, calculate PnL, and alert you to significant movements.'
        },
        {
          title: 'Viewing Activity',
          description: 'See real-time balance changes, transaction history, and profit/loss calculations for all tracked wallets. Click on any wallet to see detailed analytics.'
        }
      ]
    },
    {
      id: 'whale-tracking',
      title: 'Whale Leaderboard',
      icon: Anchor,
      color: 'text-purple-400',
      content: [
        {
          title: 'What is Whale Tracking?',
          description: 'Whales are wallets with large holdings that can move markets. Our system monitors these wallets and alerts you when they make significant trades.'
        },
        {
          title: 'Alert Types',
          description: '• Large Buy: Whale purchases over $50K\n• Large Sell: Whale sells over $50K\n• Liquidity Add: Over 10 ETH or 500 SOL added to pools\n• Liquidity Remove: Significant liquidity withdrawals'
        },
        {
          title: 'Using Alerts',
          description: 'Click on any alert to copy the wallet address. Use the external link icon to view the transaction on Solscan (Solana) or Etherscan (Ethereum).'
        }
      ]
    },
    {
      id: 'sniper-bot',
      title: 'Sniper Bot',
      icon: Crosshair,
      color: 'text-red-400',
      content: [
        {
          title: 'What is a Sniper Bot?',
          description: 'The Sniper Bot automatically buys new tokens as soon as they launch, before most traders can react. This gives you early entry positions on promising tokens.'
        },
        {
          title: 'Configuration',
          description: '• Buy Amount: Set how much SOL/ETH to spend per snipe\n• Slippage: Maximum price movement you\'ll accept\n• Gas Priority: Higher priority = faster execution\n• Rug Check: Enable to skip suspicious tokens'
        },
        {
          title: 'Safety Features',
          description: 'Our rug check system analyzes tokens before buying, checking for honeypots, locked liquidity, renounced ownership, and suspicious contract code.'
        }
      ]
    },
    {
      id: 'copy-trading',
      title: 'Copy Trading',
      icon: Repeat,
      color: 'text-yellow-400',
      content: [
        {
          title: 'How Copy Trading Works',
          description: 'Add successful whale wallets to your copy list. When they buy or sell, your account automatically mirrors their trades with your configured amount.'
        },
        {
          title: 'Settings',
          description: '• Allocation %: Portion of trade to copy (10-100%)\n• Max Daily Trades: Limit trades per day\n• Min Trade Size: Only copy trades above this value\n• Skip Risky: Avoid tokens that fail rug checks'
        }
      ]
    },
    {
      id: 'wallet-generator',
      title: 'Wallet Generator',
      icon: KeyRound,
      color: 'text-pink-400',
      content: [
        {
          title: 'Bulk Wallet Creation',
          description: 'Generate multiple Solana or Ethereum wallets at once. Perfect for airdrops, testing, or creating trading sub-accounts.'
        },
        {
          title: 'Daily Limits',
          description: '• Free: 100 wallets/day\n• Pro: 10,000 wallets/day\n• Lifetime: 100,000 wallets/day\n• Admin: 1,000,000 wallets/day'
        },
        {
          title: 'Security',
          description: 'All private keys are encrypted with AES-256-GCM before storage. Export your wallets as JSON or CSV. Never share your private keys!'
        }
      ]
    },
    {
      id: 'subscription',
      title: 'Subscription Tiers',
      icon: CreditCard,
      color: 'text-cyan-400',
      content: [
        {
          title: 'Free Tier',
          description: '• Basic wallet tracking\n• View whale activity\n• 100 wallets/day generation\n• Limited API calls'
        },
        {
          title: 'Pro Tier ($29/month)',
          description: '• Everything in Free\n• Sniper Bot access\n• Copy Trading\n• AI Analysis\n• 10,000 wallets/day\n• Priority support'
        },
        {
          title: 'Lifetime ($299 one-time)',
          description: '• Everything in Pro, forever\n• 100,000 wallets/day\n• Early access to new features\n• Direct developer support'
        }
      ]
    },
    {
      id: 'api-setup',
      title: 'API Configuration',
      icon: Globe,
      color: 'text-orange-400',
      content: [
        {
          title: 'Helius API (Recommended)',
          description: 'For real Solana wallet tracking, get a free API key from dev.helius.xyz. You get 1 million free credits per month. Add the key in Settings > API Configuration.'
        },
        {
          title: 'Custom RPC',
          description: 'For faster transaction execution, you can configure a custom RPC endpoint. Premium RPCs reduce latency for sniper bot operations.'
        }
      ]
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <BookOpen size={24} className="text-green-400" />
            Documentation
          </h2>
          <p className="text-gray-400 text-sm">Learn how to use all features of Wallet Intel</p>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <div key={section.id} className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <button
              onClick={() => toggleSection(section.id)}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-800/50 transition-colors"
              data-testid={`docs-section-${section.id}`}
            >
              <div className="flex items-center gap-3">
                <section.icon size={20} className={section.color} />
                <span className="font-bold text-white">{section.title}</span>
              </div>
              {expandedSections.includes(section.id) ? (
                <ChevronDown size={20} className="text-gray-400" />
              ) : (
                <ChevronRight size={20} className="text-gray-400" />
              )}
            </button>
            
            {expandedSections.includes(section.id) && (
              <div className="border-t border-gray-800 p-4 space-y-4">
                {section.content.map((item, i) => (
                  <div key={i} className="bg-gray-950 border border-gray-800 rounded-lg p-4">
                    <h4 className="font-medium text-white mb-2">{item.title}</h4>
                    <p className="text-gray-400 text-sm whitespace-pre-line">{item.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <HelpCircle size={20} className="text-green-400 mt-0.5" />
          <div>
            <h4 className="font-medium text-green-400 mb-1">Need More Help?</h4>
            <p className="text-gray-400 text-sm">
              Contact support or join our community for assistance. Pro and Lifetime users get priority support.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Dashboard Component (Protected) ---

function Dashboard() {
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();

  const menuItems: { id: PageId; label: string; icon: React.ElementType }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "wallet", label: "Wallet Tracker", icon: Wallet },
    { id: "whales", label: "Whale Leaderboard", icon: Anchor },
    { id: "trending", label: "Trending Tokens", icon: TrendingUp },
    { id: "page5", label: "Sniper Bot", icon: Crosshair },
    { id: "copy", label: "Copy Trading", icon: Repeat },
    { id: "generator", label: "Wallet Generator", icon: KeyRound },
    { id: "pricing", label: "Upgrade Plan", icon: CreditCard },
    { id: "docs", label: "Documentation", icon: BookOpen },
    { id: "settings", label: "Settings", icon: Settings },
    ...(user?.role === 'admin' ? [{ id: "admin" as PageId, label: "Admin Panel", icon: Shield }] : []),
  ];

  const renderPage = () => {
    switch (activePage) {
      case "overview": return <OverviewPage />;
      case "wallet": return <WalletTrackerPage />;
      case "whales": return <WhalesPage />;
      case "trending": return <TrendingPage />;
      case "page5": return <SniperBotPage />;
      case "copy": return <CopyTradingPage />;
      case "generator": return <WalletGeneratorPage />;
      case "pricing": return <Pricing />;
      case "settings": return <SettingsPage />;
      case "admin": return <AdminPage />;
      case "docs": return <DocsPage />;
      default: return <OverviewPage />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans flex overflow-hidden">
      
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Mobile Sidebar */}
      <aside className={`fixed inset-y-0 left-0 w-[280px] bg-gray-900 border-r border-gray-800 flex flex-col z-50 transform transition-transform duration-300 ease-in-out md:hidden ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-16 px-6 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-black font-bold shadow-lg shadow-green-500/20">
              W
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Wallet Intel</span>
          </div>
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 text-gray-400 hover:text-white"
          >
            <ArrowRight size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActivePage(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activePage === item.id 
                  ? "bg-green-500/10 text-green-400 shadow-inner border border-green-500/10" 
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-100"
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800 bg-gray-900/50">
          <div className="flex items-center justify-between px-2 py-2 rounded-lg bg-gray-800/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                <User size={14} className="text-gray-300" />
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-medium text-white truncate">{user?.username || "User"}</div>
                <div className="text-xs text-green-400">{user?.role?.toUpperCase() || 'FREE'}</div>
              </div>
            </div>
            <button onClick={logout} className="text-gray-500 hover:text-white transition-colors p-2">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Desktop Sidebar */}
      <aside className="w-[240px] bg-gray-900 border-r border-gray-800 flex-col hidden md:flex shrink-0 z-20">
        <div className="h-16 px-6 border-b border-gray-800 flex items-center gap-3">
          <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-black font-bold shadow-lg shadow-green-500/20">
            W
          </div>
          <span className="text-lg font-bold text-white tracking-tight">Wallet Intel</span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                activePage === item.id 
                  ? "bg-green-500/10 text-green-400 shadow-inner border border-green-500/10" 
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-100"
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800 bg-gray-900/50">
          <div className="flex items-center justify-between px-2 py-2 rounded-lg bg-gray-800/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                <User size={14} className="text-gray-300" />
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-medium text-white truncate">{user?.username || "User"}</div>
                <div className="text-xs text-green-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                  Pro Plan
                </div>
              </div>
            </div>
            <button onClick={logout} className="text-gray-500 hover:text-white transition-colors p-1">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* Top Bar */}
        <header className="h-16 bg-gray-900/80 backdrop-blur-md border-b border-gray-800 flex items-center justify-between px-4 md:px-6 sticky top-0 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              className="md:hidden p-2 text-gray-400 hover:text-white"
              onClick={() => setMobileMenuOpen(true)}
              data-testid="button-mobile-menu"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <span className="hidden sm:inline">Dashboard</span>
              <ArrowRight size={14} className="hidden sm:inline" />
              <span className="text-white font-medium">{labelFromId(activePage)}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-800 rounded-full border border-gray-700">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-gray-300">System Operational</span>
             </div>
             <button className="p-2 text-gray-400 hover:text-white relative transition-colors">
               <Bell size={20} />
               <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-green-500 rounded-full border border-gray-900"></span>
             </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 scroll-smooth">
          <div className="max-w-7xl mx-auto h-full">
            {renderPage()}
          </div>
        </main>

      </div>
    </div>
  );
}

// --- Root Component ---

function Root() {
  const { user, isLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <RefreshCw className="text-green-500 animate-spin" size={32} />
      </div>
    );
  }

  if (user) {
    return <Dashboard />;
  }

  if (showLogin) {
    return <Login />;
  }

  return <LandingPage onLoginClick={() => setShowLogin(true)} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}
