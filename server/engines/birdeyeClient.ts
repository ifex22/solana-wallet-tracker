const BIRDEYE_API_KEY = process.env.BIRDEYE_API_KEY || '';
const BIRDEYE_BASE_URL = 'https://public-api.birdeye.so';

export interface BirdeyeTokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  liquidity: number;
  price: number;
  priceChange24h: number;
  volume24h: number;
  mc?: number;
}

export interface BirdeyeTradeInfo {
  txHash: string;
  blockTime: number;
  source: string;
  owner: string;
  from: {
    symbol: string;
    address: string;
    amount: number;
    uiAmount: number;
    decimals: number;
  };
  to: {
    symbol: string;
    address: string;
    amount: number;
    uiAmount: number;
    decimals: number;
  };
  side: 'buy' | 'sell';
  volumeUSD: number;
}

export interface BirdeyeWalletPortfolio {
  wallet: string;
  totalUsd: number;
  items: Array<{
    address: string;
    symbol: string;
    name: string;
    decimals: number;
    balance: number;
    uiAmount: number;
    priceUsd: number;
    valueUsd: number;
    logoURI?: string;
  }>;
}

export interface BirdeyeTrendingToken {
  address: string;
  symbol: string;
  name: string;
  logoURI?: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  rank: number;
}

const tokenCache = new Map<string, BirdeyeTokenInfo>();
const CACHE_DURATION = 60000; // 1 minute cache
let lastCacheTime = 0;

export class BirdeyeClient {
  private apiKey: string;
  private enabled: boolean;

  constructor() {
    this.apiKey = BIRDEYE_API_KEY;
    this.enabled = !!this.apiKey;
    if (!this.enabled) {
      console.log('[Birdeye] API key not configured - using fallback data');
    } else {
      console.log('[Birdeye] API key configured - real Solana analytics enabled');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getHeaders(): Record<string, string> {
    return {
      'X-API-KEY': this.apiKey,
      'x-chain': 'solana',
      'Content-Type': 'application/json',
    };
  }

  async getTokenPrice(tokenAddress: string): Promise<{ price: number; priceChange24h: number } | null> {
    if (!this.enabled) return null;

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/price?address=${tokenAddress}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Price fetch error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      if (data.success && data.data) {
        return {
          price: data.data.value || 0,
          priceChange24h: data.data.priceChange24h || 0,
        };
      }
    } catch (error) {
      console.error('[Birdeye] Price error:', error);
    }
    return null;
  }

  async getMultiTokenPrices(addresses: string[]): Promise<Map<string, number>> {
    const prices = new Map<string, number>();
    if (!this.enabled || addresses.length === 0) return prices;

    try {
      const addressList = addresses.slice(0, 100).join(',');
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/multi_price?list_address=${addressList}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Multi-price fetch error:', response.status);
        return prices;
      }

      const data = await response.json() as any;
      if (data.success && data.data) {
        for (const [addr, info] of Object.entries(data.data)) {
          if (typeof info === 'object' && info !== null && 'value' in info) {
            prices.set(addr, (info as any).value || 0);
          }
        }
      }
    } catch (error) {
      console.error('[Birdeye] Multi-price error:', error);
    }
    return prices;
  }

  async getTokenInfo(tokenAddress: string): Promise<BirdeyeTokenInfo | null> {
    if (tokenCache.has(tokenAddress) && Date.now() - lastCacheTime < CACHE_DURATION) {
      return tokenCache.get(tokenAddress)!;
    }

    if (!this.enabled) {
      return this.generateFallbackTokenInfo(tokenAddress);
    }

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/token_overview?address=${tokenAddress}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Token info error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      if (data.success && data.data) {
        const info: BirdeyeTokenInfo = {
          address: tokenAddress,
          symbol: data.data.symbol || 'UNKNOWN',
          name: data.data.name || 'Unknown Token',
          decimals: data.data.decimals || 9,
          logoURI: data.data.logoURI,
          liquidity: data.data.liquidity || 0,
          price: data.data.price || 0,
          priceChange24h: data.data.priceChange24h || 0,
          volume24h: data.data.v24hUSD || 0,
          mc: data.data.mc,
        };
        tokenCache.set(tokenAddress, info);
        lastCacheTime = Date.now();
        return info;
      }
    } catch (error) {
      console.error('[Birdeye] Token info error:', error);
    }
    return null;
  }

  async getTrendingTokens(limit: number = 20): Promise<BirdeyeTrendingToken[]> {
    if (!this.enabled) {
      return this.generateFallbackTrendingTokens(limit);
    }

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/token_trending?sort_by=rank&sort_type=asc&offset=0&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Trending tokens error:', response.status);
        return this.generateFallbackTrendingTokens(limit);
      }

      const data = await response.json() as any;
      if (data.success && data.data?.tokens) {
        return data.data.tokens.map((t: any, index: number) => ({
          address: t.address,
          symbol: t.symbol || 'UNKNOWN',
          name: t.name || 'Unknown',
          logoURI: t.logoURI,
          price: t.price || 0,
          priceChange24h: t.priceChange24h || 0,
          volume24h: t.v24hUSD || 0,
          liquidity: t.liquidity || 0,
          rank: index + 1,
        }));
      }
    } catch (error) {
      console.error('[Birdeye] Trending tokens error:', error);
    }
    return this.generateFallbackTrendingTokens(limit);
  }

  async getTokenTrades(tokenAddress: string, limit: number = 50): Promise<BirdeyeTradeInfo[]> {
    if (!this.enabled) return [];

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/txs/token?address=${tokenAddress}&tx_type=swap&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Token trades error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      if (data.success && data.data?.items) {
        return data.data.items.map((tx: any) => ({
          txHash: tx.txHash,
          blockTime: tx.blockTime,
          source: tx.source || 'unknown',
          owner: tx.owner,
          from: tx.from,
          to: tx.to,
          side: tx.side || 'buy',
          volumeUSD: tx.volumeUSD || 0,
        }));
      }
    } catch (error) {
      console.error('[Birdeye] Token trades error:', error);
    }
    return [];
  }

  async getWalletPortfolio(walletAddress: string): Promise<BirdeyeWalletPortfolio | null> {
    if (!this.enabled) {
      return this.generateFallbackPortfolio(walletAddress);
    }

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/v1/wallet/token_list?wallet=${walletAddress}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] Wallet portfolio error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      if (data.success && data.data) {
        let totalUsd = 0;
        const items = data.data.items?.map((item: any) => {
          const valueUsd = (item.uiAmount || 0) * (item.priceUsd || 0);
          totalUsd += valueUsd;
          return {
            address: item.address,
            symbol: item.symbol || 'UNKNOWN',
            name: item.name || 'Unknown Token',
            decimals: item.decimals || 9,
            balance: item.balance || 0,
            uiAmount: item.uiAmount || 0,
            priceUsd: item.priceUsd || 0,
            valueUsd,
            logoURI: item.logoURI,
          };
        }) || [];

        return {
          wallet: walletAddress,
          totalUsd,
          items: items.sort((a: any, b: any) => b.valueUsd - a.valueUsd),
        };
      }
    } catch (error) {
      console.error('[Birdeye] Wallet portfolio error:', error);
    }
    return null;
  }

  async getNewListings(limit: number = 20): Promise<BirdeyeTokenInfo[]> {
    if (!this.enabled) return [];

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/token_list?sort_by=createdAt&sort_type=desc&offset=0&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] New listings error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      if (data.success && data.data?.tokens) {
        return data.data.tokens.map((t: any) => ({
          address: t.address,
          symbol: t.symbol || 'NEW',
          name: t.name || 'New Token',
          decimals: t.decimals || 9,
          logoURI: t.logoURI,
          liquidity: t.liquidity || 0,
          price: t.price || 0,
          priceChange24h: 0,
          volume24h: t.v24hUSD || 0,
          mc: t.mc,
        }));
      }
    } catch (error) {
      console.error('[Birdeye] New listings error:', error);
    }
    return [];
  }

  async getOHLCV(tokenAddress: string, timeframe: string = '1H', limit: number = 100): Promise<Array<{
    timestamp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>> {
    if (!this.enabled) return [];

    try {
      const response = await fetch(
        `${BIRDEYE_BASE_URL}/defi/ohlcv?address=${tokenAddress}&type=${timeframe}&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Birdeye] OHLCV error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      if (data.success && data.data?.items) {
        return data.data.items.map((item: any) => ({
          timestamp: item.unixTime,
          open: item.o,
          high: item.h,
          low: item.l,
          close: item.c,
          volume: item.v,
        }));
      }
    } catch (error) {
      console.error('[Birdeye] OHLCV error:', error);
    }
    return [];
  }

  private generateFallbackTokenInfo(address: string): BirdeyeTokenInfo {
    const knownTokens: Record<string, Partial<BirdeyeTokenInfo>> = {
      'So11111111111111111111111111111111111111112': { symbol: 'SOL', name: 'Solana', price: 200, liquidity: 500000000 },
      'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263': { symbol: 'BONK', name: 'Bonk', price: 0.000025, liquidity: 50000000 },
      'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm': { symbol: 'WIF', name: 'dogwifhat', price: 2.5, liquidity: 80000000 },
      'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN': { symbol: 'JUP', name: 'Jupiter', price: 1.2, liquidity: 100000000 },
    };

    const known = knownTokens[address];
    return {
      address,
      symbol: known?.symbol || 'UNKNOWN',
      name: known?.name || 'Unknown Token',
      decimals: 9,
      liquidity: known?.liquidity || 0,
      price: known?.price || 0,
      priceChange24h: 0,
      volume24h: 0,
    };
  }

  private generateFallbackTrendingTokens(limit: number): BirdeyeTrendingToken[] {
    const fallbackTokens = [
      { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', price: 0.000025, volume24h: 45000000, liquidity: 50000000 },
      { address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', symbol: 'WIF', name: 'dogwifhat', price: 2.5, volume24h: 120000000, liquidity: 80000000 },
      { address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', price: 1.2, volume24h: 85000000, liquidity: 100000000 },
      { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', price: 1.0, volume24h: 500000000, liquidity: 2000000000 },
      { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether', price: 1.0, volume24h: 400000000, liquidity: 1500000000 },
      { address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade SOL', price: 220, volume24h: 25000000, liquidity: 300000000 },
    ];

    return fallbackTokens.slice(0, limit).map((t, i) => ({
      ...t,
      priceChange24h: (Math.random() - 0.5) * 20,
      rank: i + 1,
    }));
  }

  private generateFallbackPortfolio(walletAddress: string): BirdeyeWalletPortfolio {
    return {
      wallet: walletAddress,
      totalUsd: 0,
      items: [],
    };
  }
}

export const birdeyeClient = new BirdeyeClient();
