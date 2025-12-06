import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  RefreshCw, 
  Zap,
  Database,
  ExternalLink,
  Clock,
  BarChart3,
  Sparkles
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion, AnimatePresence } from "framer-motion";

interface TokenData {
  address: string;
  symbol: string;
  name: string;
  chain: string;
  priceUsd: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  marketCap?: number;
  logo?: string;
  sources: string[];
}

interface MarketData {
  trendingTokens: TokenData[];
  newListings: TokenData[];
  topGainers: TokenData[];
  topLosers: TokenData[];
  updatedAt: string;
  sources: string[];
}

interface DataSourceStatus {
  name: string;
  enabled: boolean;
  lastCheck: string;
  healthy: boolean;
}

const SOURCE_COLORS: Record<string, string> = {
  'Birdeye': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'DexScreener': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'GeckoTerminal': 'bg-green-500/20 text-green-400 border-green-500/30',
  'CoinGecko': 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  'Bitquery': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Defined': 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  'Helius': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'Moralis': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Alchemy': 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  'QuickNode': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Jupiter': 'bg-teal-500/20 text-teal-400 border-teal-500/30',
};

const CHAIN_COLORS: Record<string, string> = {
  'solana': 'bg-purple-500/20 text-purple-300',
  'ethereum': 'bg-blue-500/20 text-blue-300',
  'eth': 'bg-blue-500/20 text-blue-300',
  'bsc': 'bg-yellow-500/20 text-yellow-300',
  'arbitrum': 'bg-blue-600/20 text-blue-300',
  'base': 'bg-blue-400/20 text-blue-300',
  'multi': 'bg-gray-500/20 text-gray-300',
};

function formatPrice(price: number): string {
  if (price === 0) return '$0';
  if (price < 0.00001) return `$${price.toExponential(2)}`;
  if (price < 0.01) return `$${price.toFixed(6)}`;
  if (price < 1) return `$${price.toFixed(4)}`;
  if (price < 1000) return `$${price.toFixed(2)}`;
  return `$${(price / 1000).toFixed(1)}K`;
}

function formatVolume(volume: number): string {
  if (volume === 0) return '$0';
  if (volume >= 1_000_000_000) return `$${(volume / 1_000_000_000).toFixed(2)}B`;
  if (volume >= 1_000_000) return `$${(volume / 1_000_000).toFixed(2)}M`;
  if (volume >= 1_000) return `$${(volume / 1_000).toFixed(1)}K`;
  return `$${volume.toFixed(0)}`;
}

function TokenCard({ token, index }: { token: TokenData; index: number }) {
  const isPositive = token.priceChange24h >= 0;
  
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border hover:border-primary/30 transition-all group"
      data-testid={`card-token-${token.symbol}`}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-bold text-muted-foreground">
          {index + 1}
        </div>
        {token.logo ? (
          <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center text-xs font-bold">
            {token.symbol.slice(0, 2)}
          </div>
        )}
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold">{token.symbol}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded ${CHAIN_COLORS[token.chain] || CHAIN_COLORS.multi}`}>
              {token.chain.toUpperCase()}
            </span>
          </div>
          <div className="text-xs text-muted-foreground truncate max-w-[150px]">{token.name}</div>
        </div>
      </div>
      
      <div className="text-right">
        <div className="font-mono text-sm">{formatPrice(token.priceUsd)}</div>
        <div className={`text-xs font-medium ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? '+' : ''}{token.priceChange24h.toFixed(2)}%
        </div>
      </div>
      
      <div className="hidden md:block text-right">
        <div className="text-xs text-muted-foreground">Vol 24h</div>
        <div className="text-sm font-medium">{formatVolume(token.volume24h)}</div>
      </div>
      
      <div className="hidden lg:flex gap-1 flex-wrap max-w-[150px]">
        {token.sources.map(source => (
          <span 
            key={source} 
            className={`text-[10px] px-1.5 py-0.5 rounded border ${SOURCE_COLORS[source] || 'bg-gray-500/20 text-gray-400'}`}
          >
            {source}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function TokenTable({ tokens, title, icon: Icon }: { tokens: TokenData[]; title: string; icon: React.ElementType }) {
  if (!tokens || tokens.length === 0) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            No data available
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Icon className="w-5 h-5 text-primary" />
          {title}
          <Badge variant="secondary" className="ml-2">{tokens.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 max-h-[500px] overflow-y-auto">
        {tokens.map((token, i) => (
          <TokenCard key={`${token.address}-${i}`} token={token} index={i} />
        ))}
      </CardContent>
    </Card>
  );
}

function DataSourcesPanel({ sources }: { sources: DataSourceStatus[] }) {
  const enabledCount = sources.filter(s => s.enabled).length;
  
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Database className="w-5 h-5 text-primary" />
          Data Sources
          <Badge variant="outline" className="ml-2">{enabledCount}/{sources.length} Active</Badge>
        </CardTitle>
        <CardDescription>
          Real-time data aggregated from multiple blockchain analytics providers
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {sources.map(source => (
            <div 
              key={source.name}
              className={`p-3 rounded-lg border ${source.enabled ? 'border-green-500/30 bg-green-500/5' : 'border-border bg-muted/20 opacity-50'}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm font-medium ${SOURCE_COLORS[source.name]?.split(' ')[1] || 'text-foreground'}`}>
                  {source.name}
                </span>
                <div className={`w-2 h-2 rounded-full ${source.enabled && source.healthy ? 'bg-green-400 animate-pulse' : source.enabled ? 'bg-yellow-400' : 'bg-gray-500'}`} />
              </div>
              <div className="text-xs text-muted-foreground">
                {source.enabled ? 'Connected' : 'API Key Required'}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

async function fetchMarketData(): Promise<MarketData> {
  const res = await fetch('/api/data/market');
  if (!res.ok) throw new Error('Failed to fetch market data');
  return res.json();
}

async function fetchDataSources(): Promise<DataSourceStatus[]> {
  const res = await fetch('/api/data/sources');
  if (!res.ok) throw new Error('Failed to fetch data sources');
  const data = await res.json();
  return data.sources;
}

export default function FeedPage() {
  const [activeTab, setActiveTab] = useState("trending");
  
  const { data: marketData, isLoading: loadingMarket, refetch: refetchMarket, error: marketError } = useQuery({
    queryKey: ['marketData'],
    queryFn: fetchMarketData,
    refetchInterval: 60000, // Refresh every minute
    staleTime: 30000,
  });
  
  const { data: sources, isLoading: loadingSources, refetch: refetchSources } = useQuery({
    queryKey: ['dataSources'],
    queryFn: fetchDataSources,
    staleTime: 60000,
  });

  const handleRefresh = () => {
    refetchMarket();
    refetchSources();
  };

  const isLoading = loadingMarket || loadingSources;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-7 h-7 text-primary" />
            Multi-Source Feed
          </h1>
          <p className="text-muted-foreground mt-1">
            Real-time market data aggregated from {sources?.filter(s => s.enabled).length || 0}+ blockchain data providers
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {marketData && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-full">
              <Clock className="w-3.5 h-3.5" />
              Updated: {new Date(marketData.updatedAt).toLocaleTimeString()}
            </div>
          )}
          <Button 
            onClick={handleRefresh} 
            disabled={isLoading}
            variant="outline"
            size="sm"
            className="gap-2"
            data-testid="button-refresh-feed"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Active Sources Badges */}
      {marketData?.sources && marketData.sources.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Active sources:</span>
          {marketData.sources.map(source => (
            <Badge 
              key={source} 
              variant="outline"
              className={SOURCE_COLORS[source] || 'bg-gray-500/20'}
            >
              {source}
            </Badge>
          ))}
        </div>
      )}

      {/* Data Sources Panel */}
      {sources && <DataSourcesPanel sources={sources} />}

      {/* Error State */}
      {marketError && (
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="py-4">
            <div className="flex items-center gap-3 text-red-400">
              <Zap className="w-5 h-5" />
              <span>Failed to load market data. Please try refreshing.</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs for different views */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-4">
          <TabsTrigger value="trending" className="gap-2" data-testid="tab-trending">
            <Sparkles className="w-4 h-4" />
            Trending
          </TabsTrigger>
          <TabsTrigger value="gainers" className="gap-2" data-testid="tab-gainers">
            <TrendingUp className="w-4 h-4" />
            Gainers
          </TabsTrigger>
          <TabsTrigger value="losers" className="gap-2" data-testid="tab-losers">
            <TrendingDown className="w-4 h-4" />
            Losers
          </TabsTrigger>
          <TabsTrigger value="new" className="gap-2" data-testid="tab-new">
            <Zap className="w-4 h-4" />
            New
          </TabsTrigger>
        </TabsList>

        <AnimatePresence mode="wait">
          <TabsContent value="trending" className="mt-0">
            <TokenTable 
              tokens={marketData?.trendingTokens || []} 
              title="Trending Tokens" 
              icon={Sparkles}
            />
          </TabsContent>

          <TabsContent value="gainers" className="mt-0">
            <TokenTable 
              tokens={marketData?.topGainers || []} 
              title="Top Gainers (24h)" 
              icon={TrendingUp}
            />
          </TabsContent>

          <TabsContent value="losers" className="mt-0">
            <TokenTable 
              tokens={marketData?.topLosers || []} 
              title="Top Losers (24h)" 
              icon={TrendingDown}
            />
          </TabsContent>

          <TabsContent value="new" className="mt-0">
            <TokenTable 
              tokens={marketData?.newListings || []} 
              title="New Listings" 
              icon={Zap}
            />
          </TabsContent>
        </AnimatePresence>
      </Tabs>

      {/* Stats Grid */}
      {marketData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <BarChart3 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{marketData.trendingTokens.length}</div>
                  <div className="text-xs text-muted-foreground">Trending Tokens</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <TrendingUp className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-400">{marketData.topGainers.length}</div>
                  <div className="text-xs text-muted-foreground">Top Gainers</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <TrendingDown className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-red-400">{marketData.topLosers.length}</div>
                  <div className="text-xs text-muted-foreground">Top Losers</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-yellow-500/10">
                  <Zap className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-400">{marketData.newListings.length}</div>
                  <div className="text-xs text-muted-foreground">New Listings</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
