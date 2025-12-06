import React, { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import "chart.js/auto";
import { Database, Wifi, WifiOff, Activity, TrendingUp, TrendingDown, RefreshCw, Zap, Shield } from "lucide-react";

interface DataSource {
  name: string;
  enabled: boolean;
  lastCheck: string;
  healthy: boolean;
}

interface TokenBalance {
  address: string;
  symbol: string;
  name: string;
  balance: number;
  valueUsd: number;
  priceUsd: number;
  priceChange24h?: number;
  logo?: string;
}

interface WalletData {
  address: string;
  chain: string;
  nativeBalance: number;
  nativeSymbol: string;
  nativeValueUsd: number;
  tokens: TokenBalance[];
  totalValueUsd: number;
  nftCount: number;
  transactionCount: number;
  sources: string[];
}

interface MarketData {
  trendingTokens: Array<{
    address: string;
    symbol: string;
    name: string;
    chain: string;
    priceUsd: number;
    priceChange24h: number;
    volume24h: number;
    liquidity: number;
    logo?: string;
    sources: string[];
  }>;
  topGainers: Array<{
    symbol: string;
    priceChange24h: number;
    chain: string;
  }>;
  topLosers: Array<{
    symbol: string;
    priceChange24h: number;
    chain: string;
  }>;
  updatedAt: string;
  sources: string[];
}

interface NetworkStatus {
  solana: { slot: number; healthy: boolean } | null;
  ethereum: { block: number; healthy: boolean } | null;
}

export default function Dashboard() {
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<"solana" | "ethereum">("solana");
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [enabledCount, setEnabledCount] = useState(0);
  const [marketData, setMarketData] = useState<MarketData | null>(null);
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDataSources();
    loadMarketData();
    loadNetworkStatus();
    const interval = setInterval(() => {
      loadNetworkStatus();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  async function loadDataSources() {
    try {
      const res = await fetch("/api/data/sources");
      const data = await res.json();
      setDataSources(data.sources || []);
      setEnabledCount(data.enabledCount || 0);
    } catch (e) {
      console.error("Failed to load data sources:", e);
    }
  }

  async function loadMarketData() {
    setLoadingMarket(true);
    try {
      const res = await fetch("/api/data/market");
      const data = await res.json();
      setMarketData(data);
    } catch (e) {
      console.error("Failed to load market data:", e);
    } finally {
      setLoadingMarket(false);
    }
  }

  async function loadNetworkStatus() {
    try {
      const res = await fetch("/api/data/network-status");
      const data = await res.json();
      setNetworkStatus(data);
    } catch (e) {
      console.error("Failed to load network status:", e);
    }
  }

  async function loadWallet() {
    if (!address.trim()) {
      setError("Please enter a wallet address");
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const res = await fetch(`/api/data/wallet/${address}?chain=${chain}`);
      if (!res.ok) {
        throw new Error("Failed to fetch wallet data");
      }
      const data = await res.json();
      setWalletData(data);
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Failed to load wallet data");
    } finally {
      setLoading(false);
    }
  }

  function formatNumber(num: number, decimals: number = 2): string {
    if (num >= 1000000) {
      return `$${(num / 1000000).toFixed(decimals)}M`;
    } else if (num >= 1000) {
      return `$${(num / 1000).toFixed(decimals)}K`;
    }
    return `$${num.toFixed(decimals)}`;
  }

  return (
    <div className="p-4 md:p-6 text-gray-200 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3" data-testid="dashboard-title">
            <Database className="w-8 h-8 text-cyan-400" />
            Multi-Source Wallet Tracker
          </h2>
          <p className="text-gray-400 mt-1">
            Aggregated data from {enabledCount} blockchain data providers
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => { loadDataSources(); loadMarketData(); loadNetworkStatus(); }}
            className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 transition-colors"
            data-testid="button-refresh-all"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {dataSources.map((source) => (
          <div 
            key={source.name}
            className={`p-3 rounded-lg border ${
              source.enabled 
                ? source.healthy 
                  ? 'border-green-500/30 bg-green-500/10' 
                  : 'border-yellow-500/30 bg-yellow-500/10'
                : 'border-gray-600 bg-gray-800/50'
            }`}
            data-testid={`source-${source.name.toLowerCase()}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium truncate">{source.name}</span>
              {source.enabled ? (
                source.healthy ? (
                  <Wifi className="w-4 h-4 text-green-400" />
                ) : (
                  <Activity className="w-4 h-4 text-yellow-400" />
                )
              ) : (
                <WifiOff className="w-4 h-4 text-gray-500" />
              )}
            </div>
            <span className={`text-xs ${source.enabled ? 'text-green-400' : 'text-gray-500'}`}>
              {source.enabled ? 'Connected' : 'Not configured'}
            </span>
          </div>
        ))}
      </div>

      {networkStatus && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gradient-to-r from-purple-900/30 to-purple-800/20 rounded-lg p-4 border border-purple-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-purple-500 animate-pulse" />
                <span className="font-medium">Solana Network</span>
              </div>
              {networkStatus.solana ? (
                <span className="text-green-400 text-sm flex items-center gap-1">
                  <Shield className="w-4 h-4" /> Healthy
                </span>
              ) : (
                <span className="text-gray-500 text-sm">Unavailable</span>
              )}
            </div>
            {networkStatus.solana && (
              <p className="text-gray-400 text-sm mt-2">
                Latest Slot: <span className="text-purple-300 font-mono">{networkStatus.solana.slot.toLocaleString()}</span>
              </p>
            )}
          </div>
          
          <div className="bg-gradient-to-r from-blue-900/30 to-blue-800/20 rounded-lg p-4 border border-blue-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                <span className="font-medium">Ethereum Network</span>
              </div>
              {networkStatus.ethereum ? (
                <span className="text-green-400 text-sm flex items-center gap-1">
                  <Shield className="w-4 h-4" /> Healthy
                </span>
              ) : (
                <span className="text-gray-500 text-sm">Unavailable</span>
              )}
            </div>
            {networkStatus.ethereum && (
              <p className="text-gray-400 text-sm mt-2">
                Latest Block: <span className="text-blue-300 font-mono">{networkStatus.ethereum.block.toLocaleString()}</span>
              </p>
            )}
          </div>
        </div>
      )}

      <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-400" />
          Track Any Wallet
        </h3>
        
        <div className="flex flex-col md:flex-row gap-3">
          <select
            value={chain}
            onChange={(e) => setChain(e.target.value as "solana" | "ethereum")}
            className="bg-gray-900 border border-gray-600 p-3 rounded-lg w-full md:w-40 focus:border-cyan-500 focus:outline-none"
            data-testid="select-chain"
          >
            <option value="solana">Solana</option>
            <option value="ethereum">Ethereum</option>
          </select>
          
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={chain === "solana" ? "Enter Solana address..." : "Enter Ethereum address (0x...)"}
            className="flex-1 bg-gray-900 border border-gray-600 p-3 rounded-lg focus:border-cyan-500 focus:outline-none"
            data-testid="input-wallet-address"
          />
          
          <button 
            onClick={loadWallet} 
            disabled={loading}
            className="bg-gradient-to-r from-cyan-500 to-green-500 text-black font-bold px-6 py-3 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            data-testid="button-track-wallet"
          >
            {loading ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                Loading...
              </>
            ) : (
              "Track Wallet"
            )}
          </button>
        </div>
        
        {error && (
          <p className="text-red-400 mt-3 text-sm" data-testid="text-error">{error}</p>
        )}
      </div>

      {walletData && (
        <div className="space-y-4">
          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold">Wallet Overview</h3>
                <p className="text-gray-400 text-sm font-mono break-all">{walletData.address}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {walletData.sources.map((source) => (
                  <span 
                    key={source} 
                    className="px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded text-xs"
                    data-testid={`badge-source-${source.toLowerCase()}`}
                  >
                    {source}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-green-900/30 to-green-800/20 rounded-lg p-4 border border-green-500/30">
              <p className="text-gray-400 text-sm">Total Value</p>
              <p className="text-2xl font-bold text-green-400" data-testid="text-total-value">
                {formatNumber(walletData.totalValueUsd)}
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/20 rounded-lg p-4 border border-purple-500/30">
              <p className="text-gray-400 text-sm">{walletData.nativeSymbol} Balance</p>
              <p className="text-2xl font-bold text-purple-400" data-testid="text-native-balance">
                {walletData.nativeBalance.toFixed(4)}
              </p>
              <p className="text-gray-500 text-xs">{formatNumber(walletData.nativeValueUsd)}</p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 rounded-lg p-4 border border-blue-500/30">
              <p className="text-gray-400 text-sm">Token Holdings</p>
              <p className="text-2xl font-bold text-blue-400" data-testid="text-token-count">
                {walletData.tokens.length}
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-orange-900/30 to-orange-800/20 rounded-lg p-4 border border-orange-500/30">
              <p className="text-gray-400 text-sm">NFTs</p>
              <p className="text-2xl font-bold text-orange-400" data-testid="text-nft-count">
                {walletData.nftCount}
              </p>
            </div>
          </div>

          {walletData.tokens.length > 0 && (
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <h3 className="text-lg font-semibold mb-4">Token Holdings</h3>
              
              <div className="h-64 mb-6">
                <Bar
                  data={{
                    labels: walletData.tokens.slice(0, 8).map((t) => t.symbol || t.address.slice(0, 6)),
                    datasets: [
                      {
                        label: "Value (USD)",
                        data: walletData.tokens.slice(0, 8).map((t) => t.valueUsd),
                        backgroundColor: "rgba(34,211,238,0.6)",
                        borderColor: "rgba(34,211,238,1)",
                        borderWidth: 1,
                      },
                    ],
                  }}
                  options={{
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { labels: { color: "#e5e7eb" } },
                    },
                    scales: {
                      y: {
                        ticks: { color: "#9ca3af" },
                        grid: { color: "#374151" },
                      },
                      x: {
                        ticks: { color: "#9ca3af" },
                        grid: { display: false },
                      },
                    },
                  }}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-2 text-gray-400">Token</th>
                      <th className="text-right py-2 text-gray-400">Balance</th>
                      <th className="text-right py-2 text-gray-400">Price</th>
                      <th className="text-right py-2 text-gray-400">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {walletData.tokens.slice(0, 10).map((token, i) => (
                      <tr key={i} className="border-b border-gray-800">
                        <td className="py-2">
                          <div className="flex items-center gap-2">
                            {token.logo && (
                              <img src={token.logo} alt={token.symbol} className="w-6 h-6 rounded-full" />
                            )}
                            <div>
                              <p className="font-medium">{token.symbol}</p>
                              <p className="text-gray-500 text-xs truncate max-w-[120px]">{token.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-right py-2 font-mono">
                          {token.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                        </td>
                        <td className="text-right py-2">
                          ${token.priceUsd.toFixed(token.priceUsd < 0.01 ? 8 : 4)}
                        </td>
                        <td className="text-right py-2 text-green-400">
                          ${token.valueUsd.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {marketData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-800/50 rounded-lg p-4 border border-green-500/30">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-green-400">
              <TrendingUp className="w-5 h-5" />
              Top Gainers (24h)
            </h3>
            <div className="space-y-2">
              {marketData.topGainers.slice(0, 5).map((token, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-700/50">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-5">{i + 1}.</span>
                    <span className="font-medium">{token.symbol}</span>
                    <span className="text-xs text-gray-500">{token.chain}</span>
                  </div>
                  <span className="text-green-400 font-bold">
                    +{token.priceChange24h.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-lg p-4 border border-red-500/30">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-red-400">
              <TrendingDown className="w-5 h-5" />
              Top Losers (24h)
            </h3>
            <div className="space-y-2">
              {marketData.topLosers.slice(0, 5).map((token, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-700/50">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 w-5">{i + 1}.</span>
                    <span className="font-medium">{token.symbol}</span>
                    <span className="text-xs text-gray-500">{token.chain}</span>
                  </div>
                  <span className="text-red-400 font-bold">
                    {token.priceChange24h.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {marketData && marketData.trendingTokens.length > 0 && (
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              Trending Tokens
            </h3>
            <div className="flex gap-2">
              {marketData.sources.map((source) => (
                <span key={source} className="px-2 py-1 bg-gray-700 rounded text-xs text-gray-300">
                  {source}
                </span>
              ))}
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-2 text-gray-400">Token</th>
                  <th className="text-left py-2 text-gray-400">Chain</th>
                  <th className="text-right py-2 text-gray-400">Price</th>
                  <th className="text-right py-2 text-gray-400">24h Change</th>
                  <th className="text-right py-2 text-gray-400">Volume</th>
                  <th className="text-right py-2 text-gray-400">Liquidity</th>
                </tr>
              </thead>
              <tbody>
                {marketData.trendingTokens.slice(0, 10).map((token, i) => (
                  <tr key={i} className="border-b border-gray-800 hover:bg-gray-700/30">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        {token.logo && (
                          <img src={token.logo} alt={token.symbol} className="w-6 h-6 rounded-full" />
                        )}
                        <div>
                          <p className="font-medium">{token.symbol}</p>
                          <p className="text-gray-500 text-xs truncate max-w-[120px]">{token.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-1 bg-gray-700 rounded text-xs uppercase">
                        {token.chain}
                      </span>
                    </td>
                    <td className="text-right py-3 font-mono">
                      ${token.priceUsd < 0.0001 ? token.priceUsd.toExponential(2) : token.priceUsd.toFixed(6)}
                    </td>
                    <td className={`text-right py-3 font-bold ${token.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(1)}%
                    </td>
                    <td className="text-right py-3">
                      {formatNumber(token.volume24h, 1)}
                    </td>
                    <td className="text-right py-3">
                      {formatNumber(token.liquidity, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <p className="text-gray-500 text-xs mt-4">
            Last updated: {new Date(marketData.updatedAt).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
