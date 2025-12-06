import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Trophy,
  Activity,
  PieChart,
  RefreshCw,
  ExternalLink,
  Copy,
  CheckCircle,
  XCircle,
  Clock,
  Target
} from "lucide-react";

interface WalletAnalysis {
  address: string;
  chain: string;
  summary: {
    totalValueUsd: number;
    nativeBalance: number;
    nativeSymbol: string;
    nativeValueUsd: number;
    tokenCount: number;
    nftCount: number;
    transactionCount: number;
  };
  classification: {
    walletType: string;
    riskLevel: string;
    diversificationScore: string;
  };
  topHoldings: Array<{
    symbol: string;
    name: string;
    balance: number;
    valueUsd: number;
    priceUsd: number;
    priceChange24h: number;
    logo?: string;
  }>;
  portfolioDistribution: Array<{
    symbol: string;
    percentage: number;
    valueUsd: number;
  }>;
  sources: string[];
  analyzedAt: string;
}

interface WhaleEntry {
  wallet: string;
  shortWallet: string;
  token: string;
  tokenSymbol: string;
  chain: string;
  action: string;
  valueUsd: number;
  timestamp: string;
  txHash: string;
  pnl: number;
  pnlPercent: number;
  winRate: number;
  totalTrades: number;
  riskScore: 'Low' | 'Medium' | 'High';
  isRecommended: boolean;
  recommendReason: string;
}

interface WhaleAlert {
  type: string;
  wallet: string;
  shortWallet: string;
  token: string;
  tokenSymbol: string;
  chain: string;
  valueUsd: number;
  severity: 'medium' | 'high' | 'critical';
  message: string;
  timestamp: string;
  txHash: string;
}

export default function WhalesPage() {
  const [activeTab, setActiveTab] = useState("leaderboard");
  const [searchAddress, setSearchAddress] = useState("");
  const [selectedChain, setSelectedChain] = useState("solana");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [walletAnalysis, setWalletAnalysis] = useState<WalletAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<{ whales: WhaleEntry[]; recommended: any[] } | null>(null);
  const [alerts, setAlerts] = useState<{ alerts: WhaleAlert[] } | null>(null);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  useEffect(() => {
    loadLeaderboard();
    loadAlerts();
  }, []);

  async function loadLeaderboard() {
    setIsLoadingLeaderboard(true);
    try {
      const response = await fetch('/api/whale-leaderboard');
      if (response.ok) {
        const result = await response.json();
        setLeaderboard(result);
      }
    } catch (error) {
      console.error("Failed to load leaderboard:", error);
    } finally {
      setIsLoadingLeaderboard(false);
    }
  }

  async function loadAlerts() {
    setIsLoadingAlerts(true);
    try {
      const response = await fetch('/api/whale-alerts');
      if (response.ok) {
        const result = await response.json();
        setAlerts(result);
      }
    } catch (error) {
      console.error("Failed to load alerts:", error);
    } finally {
      setIsLoadingAlerts(false);
    }
  }

  async function analyzeWallet() {
    if (!searchAddress.trim()) return;
    
    setIsAnalyzing(true);
    setAnalysisError(null);
    setWalletAnalysis(null);
    
    try {
      const response = await fetch(`/api/data/wallet-analysis/${searchAddress}?chain=${selectedChain}`);
      if (!response.ok) {
        throw new Error("Failed to analyze wallet");
      }
      const data = await response.json();
      setWalletAnalysis(data);
      setActiveTab("analysis");
    } catch (error: any) {
      setAnalysisError(error.message || "Failed to analyze wallet");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedAddress(text);
    setTimeout(() => setCopiedAddress(null), 2000);
  }

  function formatValue(value: number): string {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(2)}K`;
    return `$${value.toFixed(2)}`;
  }

  function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toFixed(4);
  }

  function getSeverityColor(severity: string): string {
    switch (severity) {
      case 'critical': return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'high': return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
      default: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
    }
  }

  function getRiskColor(risk: string): string {
    switch (risk) {
      case 'Low': return 'bg-green-500/20 text-green-400';
      case 'Medium': return 'bg-yellow-500/20 text-yellow-400';
      case 'High': return 'bg-red-500/20 text-red-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  }

  function getWalletTypeColor(type: string): string {
    switch (type) {
      case 'Whale': return 'bg-purple-500/20 text-purple-400';
      case 'Large Holder': return 'bg-blue-500/20 text-blue-400';
      case 'Active Trader': return 'bg-cyan-500/20 text-cyan-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
              <Activity className="w-7 h-7 text-cyan-400" />
              Whale Tracker
            </h1>
            <p className="text-gray-400 mt-1">Monitor whale activity and analyze wallets</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex gap-2">
              <select
                value={selectedChain}
                onChange={(e) => setSelectedChain(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm"
                data-testid="select-chain"
              >
                <option value="solana">Solana</option>
                <option value="ethereum">Ethereum</option>
                <option value="bsc">BSC</option>
                <option value="base">Base</option>
              </select>
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <Input
                  placeholder="Enter wallet address..."
                  value={searchAddress}
                  onChange={(e) => setSearchAddress(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && analyzeWallet()}
                  className="pl-9 bg-gray-800 border-gray-700 text-white min-w-[280px]"
                  data-testid="input-wallet-address"
                />
              </div>
            </div>
            <Button 
              onClick={analyzeWallet}
              disabled={isAnalyzing || !searchAddress.trim()}
              className="bg-cyan-600 hover:bg-cyan-700"
              data-testid="button-analyze"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4 mr-2" />
                  Analyze
                </>
              )}
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-gray-800 border border-gray-700">
            <TabsTrigger value="leaderboard" className="data-[state=active]:bg-cyan-600" data-testid="tab-leaderboard">
              <Trophy className="w-4 h-4 mr-2" />
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="alerts" className="data-[state=active]:bg-cyan-600" data-testid="tab-alerts">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="analysis" className="data-[state=active]:bg-cyan-600" data-testid="tab-analysis">
              <PieChart className="w-4 h-4 mr-2" />
              Analysis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="leaderboard" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-white">Top Whales</h2>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={loadLeaderboard}
                disabled={isLoadingLeaderboard}
                className="border-gray-700"
                data-testid="button-refresh-leaderboard"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingLeaderboard ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            {leaderboard?.recommended && leaderboard.recommended.length > 0 && (
              <Card className="bg-gradient-to-r from-cyan-900/30 to-purple-900/30 border-cyan-700/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-cyan-400">
                    <Target className="w-4 h-4" />
                    Recommended to Follow
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {leaderboard.recommended.map((whale, i) => (
                      <div 
                        key={i}
                        className="bg-gray-800/60 rounded-lg px-3 py-2 flex items-center gap-2 cursor-pointer hover:bg-gray-700/60 transition-colors"
                        onClick={() => {
                          setSearchAddress(whale.wallet);
                          setSelectedChain(whale.chain === 'SOL' ? 'solana' : 'ethereum');
                        }}
                        data-testid={`recommended-whale-${i}`}
                      >
                        <span className="text-white font-mono text-sm">{whale.shortWallet}</span>
                        <Badge className={getRiskColor(whale.riskScore)}>{whale.riskScore} Risk</Badge>
                        <span className="text-green-400 text-sm">+{whale.pnlPercent}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="bg-gray-900 border-gray-800">
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2 p-4">
                    {isLoadingLeaderboard ? (
                      <div className="flex items-center justify-center py-12">
                        <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
                      </div>
                    ) : leaderboard?.whales && leaderboard.whales.length > 0 ? (
                      leaderboard.whales.map((whale, i) => (
                        <div 
                          key={i}
                          className="bg-gray-800/50 rounded-lg p-4 hover:bg-gray-800 transition-colors border border-gray-700/50"
                          data-testid={`whale-entry-${i}`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                                #{i + 1}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span 
                                    className="font-mono text-white cursor-pointer hover:text-cyan-400"
                                    onClick={() => {
                                      setSearchAddress(whale.wallet);
                                      analyzeWallet();
                                    }}
                                  >
                                    {whale.shortWallet}
                                  </span>
                                  <button
                                    onClick={() => copyToClipboard(whale.wallet)}
                                    className="text-gray-500 hover:text-white"
                                    data-testid={`copy-wallet-${i}`}
                                  >
                                    {copiedAddress === whale.wallet ? (
                                      <CheckCircle className="w-4 h-4 text-green-400" />
                                    ) : (
                                      <Copy className="w-4 h-4" />
                                    )}
                                  </button>
                                  <Badge className="bg-gray-700 text-gray-300">{whale.chain}</Badge>
                                  {whale.isRecommended && (
                                    <Badge className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/50">
                                      Recommended
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-sm text-gray-400 mt-1">
                                  {whale.action === 'buy' ? (
                                    <span className="text-green-400">Bought</span>
                                  ) : (
                                    <span className="text-red-400">Sold</span>
                                  )}{' '}
                                  {formatValue(whale.valueUsd)} of {whale.tokenSymbol}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-3 text-sm">
                              <div className="text-center">
                                <div className={whale.pnlPercent >= 0 ? 'text-green-400' : 'text-red-400'}>
                                  {whale.pnlPercent >= 0 ? '+' : ''}{whale.pnlPercent}%
                                </div>
                                <div className="text-gray-500 text-xs">PnL</div>
                              </div>
                              <div className="text-center">
                                <div className="text-white">{whale.winRate}%</div>
                                <div className="text-gray-500 text-xs">Win Rate</div>
                              </div>
                              <div className="text-center">
                                <div className="text-white">{whale.totalTrades}</div>
                                <div className="text-gray-500 text-xs">Trades</div>
                              </div>
                              <Badge className={getRiskColor(whale.riskScore)}>{whale.riskScore}</Badge>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 text-gray-400">
                        No whale data available. Click Refresh to load.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-white">Live Alerts</h2>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={loadAlerts}
                disabled={isLoadingAlerts}
                className="border-gray-700"
                data-testid="button-refresh-alerts"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isLoadingAlerts ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            <Card className="bg-gray-900 border-gray-800">
              <CardContent className="p-0">
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2 p-4">
                    {isLoadingAlerts ? (
                      <div className="flex items-center justify-center py-12">
                        <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
                      </div>
                    ) : alerts?.alerts && alerts.alerts.length > 0 ? (
                      alerts.alerts.map((alert, i) => (
                        <div 
                          key={i}
                          className={`rounded-lg p-4 border ${getSeverityColor(alert.severity)}`}
                          data-testid={`alert-entry-${i}`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                {alert.type.includes('buy') ? (
                                  <TrendingUp className="w-4 h-4 text-green-400" />
                                ) : alert.type.includes('sell') ? (
                                  <TrendingDown className="w-4 h-4 text-red-400" />
                                ) : (
                                  <Activity className="w-4 h-4 text-yellow-400" />
                                )}
                                <Badge className={getSeverityColor(alert.severity)}>
                                  {alert.severity.toUpperCase()}
                                </Badge>
                                <Badge className="bg-gray-700 text-gray-300">{alert.chain}</Badge>
                              </div>
                              <p className="text-white">{alert.message}</p>
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {new Date(alert.timestamp).toLocaleTimeString()}
                                </span>
                                <span className="font-mono">{alert.shortWallet}</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-white">{formatValue(alert.valueUsd)}</div>
                              <a 
                                href={`https://solscan.io/tx/${alert.txHash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cyan-400 hover:text-cyan-300 text-sm flex items-center gap-1 justify-end"
                              >
                                View TX <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 text-gray-400">
                        No alerts available. Click Refresh to load.
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analysis" className="space-y-4">
            {analysisError && (
              <Card className="bg-red-900/20 border-red-700/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <XCircle className="w-5 h-5 text-red-400" />
                  <span className="text-red-400">{analysisError}</span>
                </CardContent>
              </Card>
            )}

            {walletAnalysis ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="bg-gray-900 border-gray-800 lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wallet className="w-5 h-5 text-cyan-400" />
                      Wallet Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="text-sm bg-gray-800 px-3 py-1 rounded font-mono text-gray-300">
                        {walletAnalysis.address.slice(0, 8)}...{walletAnalysis.address.slice(-8)}
                      </code>
                      <button
                        onClick={() => copyToClipboard(walletAnalysis.address)}
                        className="text-gray-500 hover:text-white"
                      >
                        {copiedAddress === walletAnalysis.address ? (
                          <CheckCircle className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <Badge className={getWalletTypeColor(walletAnalysis.classification.walletType)}>
                        {walletAnalysis.classification.walletType}
                      </Badge>
                      <Badge className={getRiskColor(walletAnalysis.classification.riskLevel)}>
                        {walletAnalysis.classification.riskLevel} Risk
                      </Badge>
                      <Badge className="bg-gray-700 text-gray-300">
                        {walletAnalysis.classification.diversificationScore}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-gray-800 rounded-lg p-3">
                        <div className="text-2xl font-bold text-white">
                          {formatValue(walletAnalysis.summary.totalValueUsd)}
                        </div>
                        <div className="text-gray-400 text-sm">Total Value</div>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <div className="text-2xl font-bold text-white">
                          {formatNumber(walletAnalysis.summary.nativeBalance)} {walletAnalysis.summary.nativeSymbol}
                        </div>
                        <div className="text-gray-400 text-sm">Native Balance</div>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <div className="text-2xl font-bold text-white">
                          {walletAnalysis.summary.tokenCount}
                        </div>
                        <div className="text-gray-400 text-sm">Tokens</div>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <div className="text-2xl font-bold text-white">
                          {walletAnalysis.summary.nftCount}
                        </div>
                        <div className="text-gray-400 text-sm">NFTs</div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-white font-semibold mb-3">Portfolio Distribution</h3>
                      <div className="space-y-2">
                        {walletAnalysis.portfolioDistribution.map((item, i) => (
                          <div key={i} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-white">{item.symbol}</span>
                              <span className="text-gray-400">{item.percentage}% ({formatValue(item.valueUsd)})</span>
                            </div>
                            <Progress value={item.percentage} className="h-2" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span>Data from:</span>
                      {walletAnalysis.sources.map((source, i) => (
                        <Badge key={i} variant="outline" className="text-xs border-gray-700">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                      Top Holdings
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-3">
                        {walletAnalysis.topHoldings.length > 0 ? (
                          walletAnalysis.topHoldings.map((token, i) => (
                            <div 
                              key={i} 
                              className="bg-gray-800 rounded-lg p-3 flex items-center justify-between"
                              data-testid={`holding-${i}`}
                            >
                              <div className="flex items-center gap-3">
                                {token.logo ? (
                                  <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                                    {token.symbol.slice(0, 2)}
                                  </div>
                                )}
                                <div>
                                  <div className="text-white font-medium">{token.symbol}</div>
                                  <div className="text-gray-400 text-xs">{formatNumber(token.balance)}</div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-white">{formatValue(token.valueUsd)}</div>
                                <div className={`text-xs ${token.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                  {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(2)}%
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-gray-400">
                            No token holdings found
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card className="bg-gray-900 border-gray-800">
                <CardContent className="py-16 text-center">
                  <Wallet className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Wallet Analyzed</h3>
                  <p className="text-gray-400 mb-4">
                    Enter a wallet address above and click Analyze to view detailed portfolio information
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 text-sm text-gray-500">
                    <span>Supported chains:</span>
                    <Badge variant="outline" className="border-gray-700">Solana</Badge>
                    <Badge variant="outline" className="border-gray-700">Ethereum</Badge>
                    <Badge variant="outline" className="border-gray-700">BSC</Badge>
                    <Badge variant="outline" className="border-gray-700">Base</Badge>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
