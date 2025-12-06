const COINGECKO_API = 'https://api.coingecko.com/api/v3';

export interface CoinGeckoTrendingCoin {
  id: string;
  coin_id: number;
  name: string;
  symbol: string;
  market_cap_rank: number;
  thumb: string;
  small: string;
  large: string;
  slug: string;
  price_btc: number;
  score: number;
  data?: {
    price: number;
    price_btc: string;
    price_change_percentage_24h: { usd: number };
    market_cap: string;
    total_volume: string;
    sparkline: string;
  };
}

export interface CoinGeckoMarketData {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  fully_diluted_valuation: number | null;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number | null;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  last_updated: string;
}

export interface CoinGeckoSimplePrice {
  [coinId: string]: {
    usd: number;
    usd_24h_change?: number;
    usd_24h_vol?: number;
    usd_market_cap?: number;
  };
}

export interface CoinGeckoCoinData {
  id: string;
  symbol: string;
  name: string;
  web_slug: string;
  categories: string[];
  description: { en: string };
  links: {
    homepage: string[];
    blockchain_site: string[];
    official_forum_url: string[];
    chat_url: string[];
    twitter_screen_name: string;
    telegram_channel_identifier: string;
  };
  image: {
    thumb: string;
    small: string;
    large: string;
  };
  market_data: {
    current_price: { usd: number };
    total_value_locked: { usd: number } | null;
    market_cap: { usd: number };
    fully_diluted_valuation: { usd: number };
    total_volume: { usd: number };
    high_24h: { usd: number };
    low_24h: { usd: number };
    price_change_24h: number;
    price_change_percentage_24h: number;
    price_change_percentage_7d: number;
    price_change_percentage_30d: number;
    market_cap_change_24h: number;
    market_cap_change_percentage_24h: number;
    circulating_supply: number;
    total_supply: number;
  };
  community_data: {
    twitter_followers: number;
    telegram_channel_user_count: number;
  };
  developer_data: {
    forks: number;
    stars: number;
    subscribers: number;
    total_issues: number;
    closed_issues: number;
    commit_count_4_weeks: number;
  };
  sentiment_votes_up_percentage: number;
  sentiment_votes_down_percentage: number;
}

class CoinGeckoClient {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private CACHE_DURATION = 120000; // 2 minutes (rate limiting)
  private lastRequest = 0;
  private MIN_REQUEST_INTERVAL = 1500; // 1.5 seconds between requests

  private async fetch(endpoint: string): Promise<any> {
    const cacheKey = endpoint;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    // Rate limiting
    const now = Date.now();
    if (now - this.lastRequest < this.MIN_REQUEST_INTERVAL) {
      await new Promise(resolve => setTimeout(resolve, this.MIN_REQUEST_INTERVAL - (now - this.lastRequest)));
    }
    this.lastRequest = Date.now();

    try {
      const response = await fetch(`${COINGECKO_API}${endpoint}`, {
        headers: {
          'Accept': 'application/json',
        },
      });

      if (response.status === 429) {
        console.warn('CoinGecko rate limit hit, using cache or fallback');
        return cached?.data || null;
      }

      if (!response.ok) {
        console.error(`CoinGecko API error: ${response.status}`);
        return null;
      }

      const data = await response.json();
      this.cache.set(cacheKey, { data, timestamp: Date.now() });
      return data;
    } catch (error) {
      console.error('CoinGecko fetch error:', error);
      return null;
    }
  }

  isEnabled(): boolean {
    return true; // Free API
  }

  async getTrending(): Promise<CoinGeckoTrendingCoin[]> {
    const data = await this.fetch('/search/trending');
    if (!data?.coins) {
      return this.getMockTrending();
    }
    return data.coins.map((c: any) => c.item);
  }

  async getTopByMarketCap(limit: number = 100, page: number = 1): Promise<CoinGeckoMarketData[]> {
    const data = await this.fetch(`/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=${page}&sparkline=false`);
    return data || [];
  }

  async getTopGainers(limit: number = 50): Promise<CoinGeckoMarketData[]> {
    const data = await this.fetch(`/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false&price_change_percentage=24h`);
    if (!data) return [];
    
    return data
      .filter((coin: CoinGeckoMarketData) => coin.price_change_percentage_24h > 0)
      .sort((a: CoinGeckoMarketData, b: CoinGeckoMarketData) => b.price_change_percentage_24h - a.price_change_percentage_24h)
      .slice(0, limit);
  }

  async getTopLosers(limit: number = 50): Promise<CoinGeckoMarketData[]> {
    const data = await this.fetch(`/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1&sparkline=false&price_change_percentage=24h`);
    if (!data) return [];
    
    return data
      .filter((coin: CoinGeckoMarketData) => coin.price_change_percentage_24h < 0)
      .sort((a: CoinGeckoMarketData, b: CoinGeckoMarketData) => a.price_change_percentage_24h - b.price_change_percentage_24h)
      .slice(0, limit);
  }

  async getPrices(coinIds: string[]): Promise<CoinGeckoSimplePrice> {
    if (coinIds.length === 0) return {};
    const ids = coinIds.join(',');
    const data = await this.fetch(`/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`);
    return data || {};
  }

  async getCoinData(coinId: string): Promise<CoinGeckoCoinData | null> {
    const data = await this.fetch(`/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=true&developer_data=true&sparkline=false`);
    return data;
  }

  async searchCoins(query: string): Promise<any[]> {
    const data = await this.fetch(`/search?query=${encodeURIComponent(query)}`);
    return data?.coins || [];
  }

  async getCategoryList(): Promise<any[]> {
    const data = await this.fetch('/coins/categories/list');
    return data || [];
  }

  async getCoinsByCategory(categoryId: string): Promise<CoinGeckoMarketData[]> {
    const data = await this.fetch(`/coins/markets?vs_currency=usd&category=${categoryId}&order=market_cap_desc&per_page=50&page=1&sparkline=false`);
    return data || [];
  }

  async getSolanaCategoryCoins(): Promise<CoinGeckoMarketData[]> {
    return this.getCoinsByCategory('solana-ecosystem');
  }

  async getMemeCategoryCoins(): Promise<CoinGeckoMarketData[]> {
    return this.getCoinsByCategory('meme-token');
  }

  formatCoinData(coin: CoinGeckoMarketData): {
    address: string;
    symbol: string;
    name: string;
    chain: string;
    priceUsd: number;
    priceChange24h: number;
    volume24h: number;
    liquidity: number;
    marketCap: number;
    logo: string;
  } {
    return {
      address: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      chain: 'multi',
      priceUsd: coin.current_price || 0,
      priceChange24h: coin.price_change_percentage_24h || 0,
      volume24h: coin.total_volume || 0,
      liquidity: coin.market_cap || 0,
      marketCap: coin.market_cap || 0,
      logo: coin.image,
    };
  }

  private getMockTrending(): CoinGeckoTrendingCoin[] {
    return [
      {
        id: 'solana',
        coin_id: 5426,
        name: 'Solana',
        symbol: 'SOL',
        market_cap_rank: 5,
        thumb: 'https://assets.coingecko.com/coins/images/4128/thumb/solana.png',
        small: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
        large: 'https://assets.coingecko.com/coins/images/4128/large/solana.png',
        slug: 'solana',
        price_btc: 0.003,
        score: 0,
        data: {
          price: 200,
          price_btc: '0.003',
          price_change_percentage_24h: { usd: 5.2 },
          market_cap: '$95B',
          total_volume: '$3.5B',
          sparkline: '',
        },
      },
      {
        id: 'bonk',
        coin_id: 28600,
        name: 'Bonk',
        symbol: 'BONK',
        market_cap_rank: 65,
        thumb: 'https://assets.coingecko.com/coins/images/28600/thumb/bonk.jpg',
        small: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg',
        large: 'https://assets.coingecko.com/coins/images/28600/large/bonk.jpg',
        slug: 'bonk',
        price_btc: 0.0000000004,
        score: 1,
        data: {
          price: 0.000025,
          price_btc: '0.0000000004',
          price_change_percentage_24h: { usd: 12.5 },
          market_cap: '$1.8B',
          total_volume: '$450M',
          sparkline: '',
        },
      },
      {
        id: 'dogwifcoin',
        coin_id: 33566,
        name: 'dogwifhat',
        symbol: 'WIF',
        market_cap_rank: 42,
        thumb: 'https://assets.coingecko.com/coins/images/33566/thumb/dogwifhat.jpg',
        small: 'https://assets.coingecko.com/coins/images/33566/small/dogwifhat.jpg',
        large: 'https://assets.coingecko.com/coins/images/33566/large/dogwifhat.jpg',
        slug: 'dogwifcoin',
        price_btc: 0.00004,
        score: 2,
        data: {
          price: 2.45,
          price_btc: '0.00004',
          price_change_percentage_24h: { usd: 8.3 },
          market_cap: '$2.4B',
          total_volume: '$580M',
          sparkline: '',
        },
      },
    ];
  }
}

export const coingeckoClient = new CoinGeckoClient();
