const GECKO_TERMINAL_API = 'https://api.geckoterminal.com/api/v2';

export interface GeckoTerminalPool {
  id: string;
  type: string;
  attributes: {
    name: string;
    address: string;
    base_token_price_usd: string;
    quote_token_price_usd: string;
    base_token_price_native_currency: string;
    quote_token_price_native_currency: string;
    base_token_price_quote_token: string;
    pool_created_at: string;
    reserve_in_usd: string;
    fdv_usd: string;
    market_cap_usd: string | null;
    price_change_percentage: {
      h1: string;
      h6: string;
      h24: string;
    };
    transactions: {
      h1: { buys: number; sells: number; buyers: number; sellers: number };
      h24: { buys: number; sells: number; buyers: number; sellers: number };
    };
    volume_usd: {
      h1: string;
      h6: string;
      h24: string;
    };
  };
  relationships?: {
    base_token: { data: { id: string; type: string } };
    quote_token: { data: { id: string; type: string } };
    dex: { data: { id: string; type: string } };
  };
}

export interface GeckoTerminalToken {
  id: string;
  type: string;
  attributes: {
    address: string;
    name: string;
    symbol: string;
    decimals: number;
    image_url: string | null;
    coingecko_coin_id: string | null;
    total_supply: string;
    price_usd: string;
    fdv_usd: string;
    total_reserve_in_usd: string;
    volume_usd: {
      h24: string;
    };
    market_cap_usd: string | null;
  };
}

export interface GeckoTerminalTrendingPool {
  pool: GeckoTerminalPool;
  network: string;
  dex: string;
}

class GeckoTerminalClient {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private CACHE_DURATION = 60000; // 1 minute

  private async fetch(endpoint: string): Promise<any> {
    const cacheKey = endpoint;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await fetch(`${GECKO_TERMINAL_API}${endpoint}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.error(`GeckoTerminal API error: ${response.status}`);
        return null;
      }

      const data = await response.json();
      this.cache.set(cacheKey, { data, timestamp: Date.now() });
      return data;
    } catch (error) {
      console.error('GeckoTerminal fetch error:', error);
      return null;
    }
  }

  isEnabled(): boolean {
    return true; // Free API, always enabled
  }

  async getTrendingPools(network: string = 'solana', page: number = 1): Promise<GeckoTerminalPool[]> {
    const data = await this.fetch(`/networks/${network}/trending_pools?page=${page}`);
    return data?.data || [];
  }

  async getNewPools(network: string = 'solana', page: number = 1): Promise<GeckoTerminalPool[]> {
    const data = await this.fetch(`/networks/${network}/new_pools?page=${page}`);
    return data?.data || [];
  }

  async getTopPools(network: string = 'solana', page: number = 1): Promise<GeckoTerminalPool[]> {
    const data = await this.fetch(`/networks/${network}/pools?page=${page}&sort=h24_volume_usd_desc`);
    return data?.data || [];
  }

  async getPoolInfo(network: string, poolAddress: string): Promise<GeckoTerminalPool | null> {
    const data = await this.fetch(`/networks/${network}/pools/${poolAddress}`);
    return data?.data || null;
  }

  async getTokenInfo(network: string, tokenAddress: string): Promise<GeckoTerminalToken | null> {
    const data = await this.fetch(`/networks/${network}/tokens/${tokenAddress}`);
    return data?.data || null;
  }

  async getTokenPools(network: string, tokenAddress: string): Promise<GeckoTerminalPool[]> {
    const data = await this.fetch(`/networks/${network}/tokens/${tokenAddress}/pools?page=1`);
    return data?.data || [];
  }

  async getMultiNetworkTrending(): Promise<GeckoTerminalTrendingPool[]> {
    const networks = ['solana', 'eth', 'bsc', 'arbitrum', 'base'];
    const results: GeckoTerminalTrendingPool[] = [];

    const promises = networks.map(async (network) => {
      const pools = await this.getTrendingPools(network);
      return pools.slice(0, 5).map(pool => ({
        pool,
        network,
        dex: pool.relationships?.dex?.data?.id || 'unknown',
      }));
    });

    const allPools = await Promise.all(promises);
    for (const networkPools of allPools) {
      results.push(...networkPools);
    }

    return results.sort((a, b) => {
      const volumeA = parseFloat(a.pool.attributes?.volume_usd?.h24 || '0');
      const volumeB = parseFloat(b.pool.attributes?.volume_usd?.h24 || '0');
      return volumeB - volumeA;
    });
  }

  async getOHLCV(network: string, poolAddress: string, timeframe: string = 'hour', limit: number = 100): Promise<any[]> {
    const data = await this.fetch(`/networks/${network}/pools/${poolAddress}/ohlcv/${timeframe}?limit=${limit}`);
    return data?.data?.attributes?.ohlcv_list || [];
  }

  async searchPools(query: string, network?: string): Promise<GeckoTerminalPool[]> {
    const networkParam = network ? `&network=${network}` : '';
    const data = await this.fetch(`/search/pools?query=${encodeURIComponent(query)}${networkParam}`);
    return data?.data || [];
  }

  formatPoolData(pool: GeckoTerminalPool, network: string): {
    address: string;
    symbol: string;
    name: string;
    chain: string;
    priceUsd: number;
    priceChange24h: number;
    volume24h: number;
    liquidity: number;
    marketCap: number;
    trades24h: number;
  } {
    const attrs = pool.attributes;
    return {
      address: attrs.address,
      symbol: attrs.name.split('/')[0]?.trim() || 'UNK',
      name: attrs.name,
      chain: network,
      priceUsd: parseFloat(attrs.base_token_price_usd || '0'),
      priceChange24h: parseFloat(attrs.price_change_percentage?.h24 || '0'),
      volume24h: parseFloat(attrs.volume_usd?.h24 || '0'),
      liquidity: parseFloat(attrs.reserve_in_usd || '0'),
      marketCap: parseFloat(attrs.market_cap_usd || attrs.fdv_usd || '0'),
      trades24h: (attrs.transactions?.h24?.buys || 0) + (attrs.transactions?.h24?.sells || 0),
    };
  }
}

export const geckoTerminalClient = new GeckoTerminalClient();
