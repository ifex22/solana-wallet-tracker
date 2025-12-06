import React, { useState, useEffect } from "react";
import { RefreshCw, Play, Square, Plus, Trash2, AlertTriangle, TrendingUp, Users, Activity, Star, Award, Target, Percent, ExternalLink, Copy, Check, X, BarChart3, Wallet } from "lucide-react";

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

function CopyButton({ text, size = 12 }: { text: string; size?: number }) {
  const { copiedText, copy } = useCopyToClipboard();
  const isCopied = copiedText === text;
  
  return (
    <button
      onClick={(e) => { e.stopPropagation(); copy(text); }}
      className={`p-1 rounded transition-colors ${isCopied ? 'text-green-400' : 'text-gray-500 hover:text-green-400'}`}
      title={isCopied ? "Copied!" : "Copy address"}
      data-testid="button-copy-address"
    >
      {isCopied ? <Check size={size} /> : <Copy size={size} />}
    </button>
  );
}

function getExplorerUrl(wallet: string, chain: string): string {
  const chainLower = chain.toLowerCase();
  if (chainLower === 'sol' || chainLower === 'solana') {
    return `https://solscan.io/account/${wallet}`;
  } else if (chainLower === 'eth' || chainLower === 'ethereum') {
    return `https://etherscan.io/address/${wallet}`;
  } else if (chainLower === 'bsc' || chainLower === 'bnb') {
    return `https://bscscan.com/address/${wallet}`;
  } else if (chainLower === 'base') {
    return `https://basescan.org/address/${wallet}`;
  } else if (chainLower === 'arb' || chainLower === 'arbitrum') {
    return `https://arbiscan.io/address/${wallet}`;
  } else if (chainLower === 'matic' || chainLower === 'polygon') {
    return `https://polygonscan.com/address/${wallet}`;
  }
  return `https://solscan.io/account/${wallet}`;
}

interface CopyTradeConfig {
  id: string;
  userId: string;
  enabled: boolean;
  wallets: string[];
  allocationPercent: number;
  maxTradesPerDay: number;
  copyNewLaunchesOnly: boolean;
  skipHighRisk: boolean;
}

interface CopyTradeStatus {
  isRunning: boolean;
  dailyTrades: number;
}

interface SmartWallet {
  address: string;
  shortAddress: string;
  pnl: number;
  pnlPercent: number;
  winRate: number;
  totalTrades: number;
  risk: "Low" | "Medium" | "High";
  chain: string;
  avgTradeSize: number;
  profitFactor: number;
  isRecommended: boolean;
  recommendReason: string;
}

interface RecommendedWallet {
  wallet: string;
  shortWallet: string;
  chain: string;
  pnlPercent: number;
  winRate: number;
  riskScore: "Low" | "Medium" | "High";
  reason: string;
}

interface WalletAnalysis {
  wallet: string;
  shortWallet: string;
  chain: string;
  pnl: number;
  pnlPercent: number;
  winRate: number;
  totalTrades: number;
  avgTradeSize: number;
  profitFactor: number;
  risk: string;
  isRecommended: boolean;
  recommendReason: string;
}

export default function CopyTradePage() {
  const [config, setConfig] = useState<CopyTradeConfig | null>(null);
  const [status, setStatus] = useState<CopyTradeStatus>({ isRunning: false, dailyTrades: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newWallet, setNewWallet] = useState("");
  const [smartWallets, setSmartWallets] = useState<SmartWallet[]>([]);
  const [recommendedWallets, setRecommendedWallets] = useState<RecommendedWallet[]>([]);
  const [loadingWallets, setLoadingWallets] = useState(false);
  const [activeTab, setActiveTab] = useState<"recommended" | "all">("recommended");
  const [selectedWallet, setSelectedWallet] = useState<WalletAnalysis | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  const [formData, setFormData] = useState({
    enabled: false,
    wallets: [] as string[],
    allocationPercent: 2,
    maxTradesPerDay: 10,
    copyNewLaunchesOnly: false,
    skipHighRisk: true,
  });

  useEffect(() => {
    loadConfig();
    loadStatus();
    loadSmartWallets();
  }, []);

  async function loadConfig() {
    try {
      const res = await fetch("/api/copytrade/config", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        if (data.config) {
          setConfig(data.config);
          setFormData({
            enabled: data.config.enabled,
            wallets: data.config.wallets || [],
            allocationPercent: data.config.allocationPercent || 2,
            maxTradesPerDay: data.config.maxTradesPerDay || 10,
            copyNewLaunchesOnly: data.config.copyNewLaunchesOnly || false,
            skipHighRisk: data.config.skipHighRisk ?? true,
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
      const res = await fetch("/api/copytrade/status", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (err) {
      console.error("Failed to load status:", err);
    }
  }

  async function loadSmartWallets() {
    setLoadingWallets(true);
    try {
      const res = await fetch("/api/whale-leaderboard");
      if (res.ok) {
        const data = await res.json();
        const wallets: SmartWallet[] = data.whales?.slice(0, 15).map((w: any) => ({
          address: w.address || w.wallet || "",
          shortAddress: w.shortWallet || (w.address || w.wallet)?.slice(0, 8) + "..." || "Unknown",
          pnl: typeof w.pnl === "number" ? w.pnl : 0,
          pnlPercent: typeof w.pnlPercent === "number" ? w.pnlPercent : 0,
          winRate: typeof w.winRate === "number" ? w.winRate : 0,
          totalTrades: typeof w.totalTrades === "number" ? w.totalTrades : w.txCount || 0,
          risk: w.riskScore || "Medium",
          chain: w.chain || "SOL",
          avgTradeSize: typeof w.avgTradeSize === "number" ? w.avgTradeSize : 0,
          profitFactor: typeof w.profitFactor === "number" ? w.profitFactor : 1,
          isRecommended: w.isRecommended || false,
          recommendReason: w.recommendReason || "",
        })) || [];
        setSmartWallets(wallets);
        
        const recommended: RecommendedWallet[] = data.recommended?.map((w: any) => ({
          wallet: w.wallet || "",
          shortWallet: w.shortWallet || "",
          chain: w.chain || "SOL",
          pnlPercent: w.pnlPercent || 0,
          winRate: w.winRate || 0,
          riskScore: w.riskScore || "Medium",
          reason: w.reason || "",
        })) || [];
        setRecommendedWallets(recommended);
      }
    } catch (err) {
      console.error("Failed to load smart wallets:", err);
    } finally {
      setLoadingWallets(false);
    }
  }

  async function saveConfig() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/copytrade/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save");
      }
      
      const data = await res.json();
      setConfig(data.config);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCopyTrading() {
    try {
      const endpoint = status.isRunning ? "/api/copytrade/stop" : "/api/copytrade/start";
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to toggle");
      }
      
      await loadStatus();
    } catch (err: any) {
      setError(err.message);
    }
  }

  function addWallet() {
    if (!newWallet.trim()) return;
    const wallet = newWallet.trim();
    if (!formData.wallets.includes(wallet)) {
      setFormData({ ...formData, wallets: [...formData.wallets, wallet] });
    }
    setNewWallet("");
  }

  function removeWallet(wallet: string) {
    setFormData({ ...formData, wallets: formData.wallets.filter(w => w !== wallet) });
  }

  function addSmartWallet(address: string) {
    if (!formData.wallets.includes(address)) {
      setFormData({ ...formData, wallets: [...formData.wallets, address] });
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="animate-spin text-green-400" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="text-green-400" /> Copy Trading
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            Automatically mirror trades from profitable wallets
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${
            status.isRunning 
              ? "bg-green-500/20 text-green-400 border border-green-500/50" 
              : "bg-gray-800 text-gray-400 border border-gray-700"
          }`}>
            {status.isRunning ? "ACTIVE" : "STOPPED"}
          </div>
          <button
            onClick={toggleCopyTrading}
            disabled={formData.wallets.length === 0}
            data-testid="button-toggle-copytrade"
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all ${
              status.isRunning
                ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50"
                : "bg-green-500 hover:bg-green-400 text-black disabled:opacity-50"
            }`}
          >
            {status.isRunning ? <Square size={16} /> : <Play size={16} />}
            {status.isRunning ? "Stop" : "Start"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
          <div className="text-gray-400 text-sm">Today's Trades</div>
          <div className="text-2xl font-bold text-white mt-1">{status.dailyTrades} / {formData.maxTradesPerDay}</div>
        </div>
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
          <div className="text-gray-400 text-sm">Tracked Wallets</div>
          <div className="text-2xl font-bold text-white mt-1">{formData.wallets.length}</div>
        </div>
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
          <div className="text-gray-400 text-sm">Allocation</div>
          <div className="text-2xl font-bold text-white mt-1">{formData.allocationPercent}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-5">
          <h3 className="text-lg font-bold text-white">Configuration</h3>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-gray-400">Add Wallet to Follow</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newWallet}
                  onChange={(e) => setNewWallet(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addWallet()}
                  placeholder="Enter wallet address..."
                  data-testid="input-wallet-address"
                  className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500"
                />
                <button
                  onClick={addWallet}
                  data-testid="button-add-wallet"
                  className="px-4 py-2 bg-green-500 hover:bg-green-400 text-black rounded-lg font-bold"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            {formData.wallets.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Following ({formData.wallets.length})</label>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {formData.wallets.map((wallet, i) => (
                    <div key={i} className="flex items-center justify-between bg-gray-950 rounded-lg px-3 py-2">
                      <span className="font-mono text-green-400 text-sm truncate flex-1">{wallet}</span>
                      <button
                        onClick={() => removeWallet(wallet)}
                        className="text-gray-500 hover:text-red-400 ml-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Allocation (%)</label>
                <input
                  type="number"
                  value={formData.allocationPercent}
                  onChange={(e) => setFormData({ ...formData, allocationPercent: parseFloat(e.target.value) || 0 })}
                  min={0.1}
                  max={100}
                  step={0.1}
                  data-testid="input-allocation"
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm text-gray-400">Max Trades/Day</label>
                <input
                  type="number"
                  value={formData.maxTradesPerDay}
                  onChange={(e) => setFormData({ ...formData, maxTradesPerDay: parseInt(e.target.value) || 0 })}
                  min={1}
                  max={100}
                  data-testid="input-max-trades"
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-2 text-white"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700 cursor-pointer">
                <span className="text-gray-300">Copy New Launches Only</span>
                <input
                  type="checkbox"
                  checked={formData.copyNewLaunchesOnly}
                  onChange={(e) => setFormData({ ...formData, copyNewLaunchesOnly: e.target.checked })}
                  className="accent-green-500 w-5 h-5"
                />
              </label>
              <label className="flex items-center justify-between p-3 bg-gray-950 rounded-lg border border-gray-700 cursor-pointer">
                <span className="text-gray-300">Skip High-Risk Tokens</span>
                <input
                  type="checkbox"
                  checked={formData.skipHighRisk}
                  onChange={(e) => setFormData({ ...formData, skipHighRisk: e.target.checked })}
                  className="accent-green-500 w-5 h-5"
                />
              </label>
            </div>

            <button
              onClick={saveConfig}
              disabled={saving}
              data-testid="button-save-config"
              className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-black font-bold rounded-lg transition-colors"
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl border border-gray-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-green-400" />
              Wallet Leaderboard
            </h3>
            <button
              onClick={loadSmartWallets}
              disabled={loadingWallets}
              className="text-gray-400 hover:text-white"
            >
              <RefreshCw size={16} className={loadingWallets ? "animate-spin" : ""} />
            </button>
          </div>

          <div className="flex gap-2 border-b border-gray-800 pb-2">
            <button
              onClick={() => setActiveTab("recommended")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === "recommended"
                  ? "bg-green-500/20 text-green-400 border border-green-500/50"
                  : "text-gray-400 hover:text-white"
              }`}
              data-testid="tab-recommended"
            >
              <Star size={14} />
              Recommended ({recommendedWallets.length})
            </button>
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === "all"
                  ? "bg-green-500/20 text-green-400 border border-green-500/50"
                  : "text-gray-400 hover:text-white"
              }`}
              data-testid="tab-all-wallets"
            >
              <Users size={14} />
              All Wallets ({smartWallets.length})
            </button>
          </div>

          {activeTab === "recommended" && (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {recommendedWallets.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <Award size={32} className="mx-auto mb-2 opacity-50" />
                  <p>No recommended wallets found</p>
                  <p className="text-xs mt-1">Analyzing wallet performance...</p>
                </div>
              ) : (
                recommendedWallets.map((wallet, i) => (
                  <div
                    key={i}
                    className="p-4 bg-gradient-to-r from-green-500/10 to-transparent rounded-lg border border-green-500/30 hover:border-green-500/50 transition-colors"
                    data-testid={`recommended-wallet-${i}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Star size={14} className="text-yellow-400" />
                          <span className="font-mono text-green-400 text-sm font-bold">{wallet.shortWallet}</span>
                          <CopyButton text={wallet.wallet} size={12} />
                          <span className="px-1.5 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{wallet.chain}</span>
                          <a
                            href={getExplorerUrl(wallet.wallet, wallet.chain)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-500 hover:text-green-400 transition-colors"
                            title="View on explorer"
                            data-testid={`view-wallet-${i}`}
                          >
                            <ExternalLink size={12} />
                          </a>
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex items-center gap-1">
                            <Percent size={12} className="text-gray-500" />
                            <span className={`text-sm font-bold ${wallet.pnlPercent >= 0 ? "text-green-400" : "text-red-400"}`}>
                              {wallet.pnlPercent >= 0 ? "+" : ""}{wallet.pnlPercent}% PnL
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Target size={12} className="text-gray-500" />
                            <span className="text-sm text-white">{wallet.winRate}% Win</span>
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2 italic">{wallet.reason}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          wallet.riskScore === "Low" ? "bg-green-500/20 text-green-400" :
                          wallet.riskScore === "Medium" ? "bg-yellow-500/20 text-yellow-400" :
                          "bg-red-500/20 text-red-400"
                        }`}>
                          {wallet.riskScore} Risk
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setSelectedWallet({
                                wallet: wallet.wallet,
                                shortWallet: wallet.shortWallet,
                                chain: wallet.chain,
                                pnl: 0,
                                pnlPercent: wallet.pnlPercent,
                                winRate: wallet.winRate,
                                totalTrades: 0,
                                avgTradeSize: 0,
                                profitFactor: 0,
                                risk: wallet.riskScore,
                                isRecommended: true,
                                recommendReason: wallet.reason,
                              });
                              setShowAnalysis(true);
                            }}
                            className="px-3 py-1.5 bg-gray-800 text-white hover:bg-gray-700 rounded text-xs font-bold flex items-center gap-1"
                            data-testid={`analyze-wallet-${i}`}
                          >
                            <BarChart3 size={12} /> Analyze
                          </button>
                          <button
                            onClick={() => addSmartWallet(wallet.wallet)}
                            disabled={formData.wallets.includes(wallet.wallet)}
                            className="px-3 py-1.5 bg-green-500 text-black hover:bg-green-400 disabled:opacity-50 disabled:bg-gray-700 disabled:text-gray-400 rounded text-xs font-bold"
                          >
                            {formData.wallets.includes(wallet.wallet) ? "Following" : "Copy"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "all" && (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {smartWallets.map((wallet, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg border transition-colors ${
                    wallet.isRecommended
                      ? "bg-gradient-to-r from-green-500/5 to-transparent border-green-500/30 hover:border-green-500/50"
                      : "bg-gray-950 border-gray-800 hover:border-gray-700"
                  }`}
                  data-testid={`smart-wallet-${i}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {wallet.isRecommended && <Star size={12} className="text-yellow-400" />}
                        <span className="font-mono text-green-400 text-sm">{wallet.shortAddress}</span>
                        <CopyButton text={wallet.address} size={12} />
                        <span className="px-1.5 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{wallet.chain}</span>
                        <a
                          href={getExplorerUrl(wallet.address, wallet.chain)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-500 hover:text-green-400 transition-colors"
                          title="View on explorer"
                          data-testid={`view-all-wallet-${i}`}
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-xs">
                        <span className={`font-bold ${wallet.pnlPercent >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {wallet.pnlPercent >= 0 ? "+" : ""}{wallet.pnlPercent}% PnL
                        </span>
                        <span className="text-gray-400">Win: {wallet.winRate}%</span>
                        <span className="text-gray-400">{wallet.totalTrades} trades</span>
                        <span className="text-gray-500">Avg: ${(wallet.avgTradeSize / 1000).toFixed(0)}K</span>
                      </div>
                      {wallet.isRecommended && wallet.recommendReason && (
                        <p className="text-xs text-green-400/70 mt-1">{wallet.recommendReason}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        wallet.risk === "Low" ? "bg-green-500/20 text-green-400" :
                        wallet.risk === "Medium" ? "bg-yellow-500/20 text-yellow-400" :
                        "bg-red-500/20 text-red-400"
                      }`}>
                        {wallet.risk}
                      </span>
                      <button
                        onClick={() => {
                          setSelectedWallet({
                            wallet: wallet.address,
                            shortWallet: wallet.shortAddress,
                            chain: wallet.chain,
                            pnl: wallet.pnl,
                            pnlPercent: wallet.pnlPercent,
                            winRate: wallet.winRate,
                            totalTrades: wallet.totalTrades,
                            avgTradeSize: wallet.avgTradeSize,
                            profitFactor: wallet.profitFactor,
                            risk: wallet.risk,
                            isRecommended: wallet.isRecommended,
                            recommendReason: wallet.recommendReason,
                          });
                          setShowAnalysis(true);
                        }}
                        className="px-2 py-1 bg-gray-800 text-white hover:bg-gray-700 rounded text-xs font-medium"
                        data-testid={`analyze-all-wallet-${i}`}
                      >
                        <BarChart3 size={12} />
                      </button>
                      <button
                        onClick={() => addSmartWallet(wallet.address)}
                        disabled={formData.wallets.includes(wallet.address)}
                        className="px-2 py-1 bg-green-500/20 text-green-400 hover:bg-green-500/30 disabled:opacity-50 rounded text-xs font-medium"
                      >
                        {formData.wallets.includes(wallet.address) ? "Added" : "Follow"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAnalysis && selectedWallet && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setShowAnalysis(false)}>
          <div 
            className="bg-gray-900 rounded-xl border border-gray-700 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wallet className="text-green-400" size={24} />
                <div>
                  <h3 className="text-lg font-bold text-white">Wallet Analysis</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-green-400 text-sm">{selectedWallet.shortWallet}</span>
                    <CopyButton text={selectedWallet.wallet} size={14} />
                    <span className="px-1.5 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{selectedWallet.chain}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setShowAnalysis(false)} className="text-gray-500 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                <div className="text-sm text-gray-400 mb-2">Full Wallet Address</div>
                <div className="flex items-center gap-2">
                  <code className="text-green-400 text-xs font-mono break-all flex-1">{selectedWallet.wallet}</code>
                  <CopyButton text={selectedWallet.wallet} size={16} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                  <div className="text-sm text-gray-400">Total PnL</div>
                  <div className={`text-2xl font-bold ${selectedWallet.pnlPercent >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {selectedWallet.pnlPercent >= 0 ? "+" : ""}{selectedWallet.pnlPercent}%
                  </div>
                  {selectedWallet.pnl > 0 && (
                    <div className="text-xs text-gray-500">${selectedWallet.pnl.toLocaleString()}</div>
                  )}
                </div>
                <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                  <div className="text-sm text-gray-400">Win Rate</div>
                  <div className="text-2xl font-bold text-white">{selectedWallet.winRate}%</div>
                </div>
                <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                  <div className="text-sm text-gray-400">Total Trades</div>
                  <div className="text-2xl font-bold text-white">{selectedWallet.totalTrades || "N/A"}</div>
                </div>
                <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                  <div className="text-sm text-gray-400">Avg Trade Size</div>
                  <div className="text-2xl font-bold text-white">
                    {selectedWallet.avgTradeSize > 0 ? `$${(selectedWallet.avgTradeSize / 1000).toFixed(0)}K` : "N/A"}
                  </div>
                </div>
              </div>

              <div className="bg-gray-950 rounded-lg p-4 border border-gray-800">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-400">Risk Level</div>
                    <span className={`text-lg font-bold ${
                      selectedWallet.risk === "Low" ? "text-green-400" :
                      selectedWallet.risk === "Medium" ? "text-yellow-400" :
                      "text-red-400"
                    }`}>
                      {selectedWallet.risk}
                    </span>
                  </div>
                  {selectedWallet.profitFactor > 0 && (
                    <div className="text-right">
                      <div className="text-sm text-gray-400">Profit Factor</div>
                      <span className="text-lg font-bold text-white">{selectedWallet.profitFactor.toFixed(2)}x</span>
                    </div>
                  )}
                </div>
              </div>

              {selectedWallet.isRecommended && (
                <div className="bg-green-500/10 rounded-lg p-4 border border-green-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Star size={16} className="text-yellow-400" />
                    <span className="font-bold text-green-400">Recommended Wallet</span>
                  </div>
                  <p className="text-gray-300 text-sm">{selectedWallet.recommendReason || "This wallet shows consistent profitable trading patterns."}</p>
                </div>
              )}

              <div className="flex gap-3">
                <a
                  href={getExplorerUrl(selectedWallet.wallet, selectedWallet.chain)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink size={16} /> View on Explorer
                </a>
                <button
                  onClick={() => {
                    addSmartWallet(selectedWallet.wallet);
                    setShowAnalysis(false);
                  }}
                  disabled={formData.wallets.includes(selectedWallet.wallet)}
                  className="flex-1 py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 disabled:bg-gray-700 text-black disabled:text-gray-400 font-bold rounded-lg transition-colors"
                >
                  {formData.wallets.includes(selectedWallet.wallet) ? "Already Following" : "Copy This Wallet"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
