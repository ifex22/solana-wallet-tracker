const DEFINED_API = 'https://graph.defined.fi/graphql';

export interface DefinedToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  networkId: number;
  imageSmallUrl: string | null;
  imageLargeUrl: string | null;
  totalSupply: string;
  circulatingSupply: string | null;
  marketCap: string | null;
  price: number;
  priceChange24: number;
  volume24: number;
  liquidity: string;
  holders: number | null;
}

export interface DefinedPair {
  address: string;
  networkId: number;
  exchangeId: string;
  token0: DefinedToken;
  token1: DefinedToken;
  price: number;
  priceChange24: number;
  priceChange1: number;
  volume24: number;
  liquidity: string;
  txnCount24: number;
  buyCount24: number;
  sellCount24: number;
  createdAt: number;
}

export interface DefinedWalletStats {
  address: string;
  networkId: number;
  totalValueUsd: number;
  tokenCount: number;
  nftCount: number;
  transactions24h: number;
}

class DefinedClient {
  private apiKey: string | null = null;
  private cache = new Map<string, { data: any; timestamp: number }>();
  private CACHE_DURATION = 60000; // 1 minute

  constructor() {
    this.apiKey = process.env.DEFINED_API_KEY || null;
  }

  isEnabled(): boolean {
    return this.apiKey !== null;
  }

  private async query(graphqlQuery: string, variables: Record<string, unknown> = {}): Promise<any> {
    const cacheKey = JSON.stringify({ query: graphqlQuery, variables });
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    if (!this.apiKey) {
      return this.getMockData(graphqlQuery);
    }

    try {
      const response = await fetch(DEFINED_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': this.apiKey,
        },
        body: JSON.stringify({
          query: graphqlQuery,
          variables,
        }),
      });

      if (!response.ok) {
        console.error(`Defined API error: ${response.status}`);
        return this.getMockData(graphqlQuery);
      }

      const data = await response.json();
      this.cache.set(cacheKey, { data: data.data, timestamp: Date.now() });
      return data.data;
    } catch (error) {
      console.error('Defined query error:', error);
      return this.getMockData(graphqlQuery);
    }
  }

  async getTrendingTokens(networkId: number = 1399811149, limit: number = 20): Promise<DefinedToken[]> {
    const query = `
      query GetTrendingTokens($networkId: Int!, $limit: Int!) {
        listTopTokens(
          networkFilter: [$networkId]
          limit: $limit
          resolution: "1D"
        ) {
          address
          symbol
          name
          decimals
          networkId
          imageSmallUrl
          imageLargeUrl
          price
          priceChange24
          volume24
          liquidity
          marketCap
        }
      }
    `;

    const data = await this.query(query, { networkId, limit });
    return data?.listTopTokens || this.getMockTrendingTokens(networkId);
  }

  async getNewPairs(networkId: number = 1399811149, limit: number = 20): Promise<DefinedPair[]> {
    const query = `
      query GetNewPairs($networkId: Int!, $limit: Int!) {
        listPairsWithMetadataForNetwork(
          networkId: $networkId
          limit: $limit
          orderBy: "createdAt"
          orderDirection: "DESC"
        ) {
          address
          networkId
          exchangeId
          token0 {
            address
            symbol
            name
            decimals
          }
          token1 {
            address
            symbol
            name
            decimals
          }
          price
          priceChange24
          volume24
          liquidity
          txnCount24
          createdAt
        }
      }
    `;

    const data = await this.query(query, { networkId, limit });
    return data?.listPairsWithMetadataForNetwork || [];
  }

  async getTopGainers(networkId: number = 1399811149, limit: number = 20): Promise<DefinedToken[]> {
    const query = `
      query GetTopGainers($networkId: Int!, $limit: Int!) {
        listTopTokens(
          networkFilter: [$networkId]
          limit: $limit
          resolution: "1D"
          sortBy: "priceChange24"
          sortDirection: "DESC"
        ) {
          address
          symbol
          name
          decimals
          networkId
          price
          priceChange24
          volume24
          liquidity
        }
      }
    `;

    const data = await this.query(query, { networkId, limit });
    return data?.listTopTokens || [];
  }

  async getTopLosers(networkId: number = 1399811149, limit: number = 20): Promise<DefinedToken[]> {
    const query = `
      query GetTopLosers($networkId: Int!, $limit: Int!) {
        listTopTokens(
          networkFilter: [$networkId]
          limit: $limit
          resolution: "1D"
          sortBy: "priceChange24"
          sortDirection: "ASC"
        ) {
          address
          symbol
          name
          decimals
          networkId
          price
          priceChange24
          volume24
          liquidity
        }
      }
    `;

    const data = await this.query(query, { networkId, limit });
    return data?.listTopTokens || [];
  }

  async getTokenInfo(tokenAddress: string, networkId: number = 1399811149): Promise<DefinedToken | null> {
    const query = `
      query GetTokenInfo($tokenAddress: String!, $networkId: Int!) {
        getTokenInfo(address: $tokenAddress, networkId: $networkId) {
          address
          symbol
          name
          decimals
          networkId
          imageSmallUrl
          imageLargeUrl
          totalSupply
          circulatingSupply
          marketCap
          price
          priceChange24
          volume24
          liquidity
          holders
        }
      }
    `;

    const data = await this.query(query, { tokenAddress, networkId });
    return data?.getTokenInfo || null;
  }

  async searchTokens(query: string, networkId?: number): Promise<DefinedToken[]> {
    const gqlQuery = `
      query SearchTokens($query: String!, $networkId: Int) {
        searchTokens(
          search: $query
          networkFilter: ${networkId ? `[$networkId]` : 'null'}
          limit: 20
        ) {
          address
          symbol
          name
          decimals
          networkId
          price
          priceChange24
          volume24
          liquidity
        }
      }
    `;

    const data = await this.query(gqlQuery, { query, networkId });
    return data?.searchTokens || [];
  }

  getNetworkId(chain: string): number {
    const networks: Record<string, number> = {
      'solana': 1399811149,
      'ethereum': 1,
      'eth': 1,
      'bsc': 56,
      'polygon': 137,
      'arbitrum': 42161,
      'base': 8453,
      'avalanche': 43114,
    };
    return networks[chain.toLowerCase()] || 1;
  }

  formatTokenData(token: DefinedToken): {
    address: string;
    symbol: string;
    name: string;
    chain: string;
    priceUsd: number;
    priceChange24h: number;
    volume24h: number;
    liquidity: number;
    marketCap: number;
    logo: string | null;
  } {
    return {
      address: token.address,
      symbol: token.symbol,
      name: token.name,
      chain: token.networkId === 1399811149 ? 'solana' : 'ethereum',
      priceUsd: token.price || 0,
      priceChange24h: token.priceChange24 || 0,
      volume24h: token.volume24 || 0,
      liquidity: parseFloat(token.liquidity || '0'),
      marketCap: parseFloat(token.marketCap || '0'),
      logo: token.imageSmallUrl || token.imageLargeUrl,
    };
  }

  private getMockData(query: string): any {
    if (query.includes('listTopTokens') || query.includes('GetTrendingTokens')) {
      return { listTopTokens: this.getMockTrendingTokens(1399811149) };
    }
    return null;
  }

  private getMockTrendingTokens(networkId: number): DefinedToken[] {
    if (networkId === 1399811149) {
      return [
        {
          address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
          symbol: 'BONK',
          name: 'Bonk',
          decimals: 5,
          networkId: 1399811149,
          imageSmallUrl: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg',
          imageLargeUrl: 'https://assets.coingecko.com/coins/images/28600/large/bonk.jpg',
          totalSupply: '100000000000000',
          circulatingSupply: '69000000000000',
          marketCap: '1800000000',
          price: 0.000025,
          priceChange24: 12.5,
          volume24: 450000000,
          liquidity: '25000000',
          holders: 850000,
        },
        {
          address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
          symbol: 'WIF',
          name: 'dogwifhat',
          decimals: 6,
          networkId: 1399811149,
          imageSmallUrl: 'https://assets.coingecko.com/coins/images/33566/small/dogwifhat.jpg',
          imageLargeUrl: 'https://assets.coingecko.com/coins/images/33566/large/dogwifhat.jpg',
          totalSupply: '998900000',
          circulatingSupply: '998900000',
          marketCap: '2400000000',
          price: 2.45,
          priceChange24: 8.3,
          volume24: 580000000,
          liquidity: '45000000',
          holders: 220000,
        },
        {
          address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
          symbol: 'JUP',
          name: 'Jupiter',
          decimals: 6,
          networkId: 1399811149,
          imageSmallUrl: null,
          imageLargeUrl: null,
          totalSupply: '10000000000',
          circulatingSupply: '1350000000',
          marketCap: '1500000000',
          price: 1.12,
          priceChange24: 4.5,
          volume24: 320000000,
          liquidity: '38000000',
          holders: 180000,
        },
        {
          address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
          symbol: 'PYTH',
          name: 'Pyth Network',
          decimals: 6,
          networkId: 1399811149,
          imageSmallUrl: null,
          imageLargeUrl: null,
          totalSupply: '10000000000',
          circulatingSupply: '3600000000',
          marketCap: '1500000000',
          price: 0.42,
          priceChange24: 2.1,
          volume24: 125000000,
          liquidity: '22000000',
          holders: 95000,
        },
        {
          address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
          symbol: 'RAY',
          name: 'Raydium',
          decimals: 6,
          networkId: 1399811149,
          imageSmallUrl: null,
          imageLargeUrl: null,
          totalSupply: '555000000',
          circulatingSupply: '280000000',
          marketCap: '1350000000',
          price: 4.85,
          priceChange24: -1.5,
          volume24: 95000000,
          liquidity: '28000000',
          holders: 75000,
        },
      ];
    }
    
    return [
      {
        address: '0x6982508145454Ce325dDbE47a25d4ec3d2311933',
        symbol: 'PEPE',
        name: 'Pepe',
        decimals: 18,
        networkId: 1,
        imageSmallUrl: 'https://assets.coingecko.com/coins/images/29850/small/pepe-token.jpeg',
        imageLargeUrl: 'https://assets.coingecko.com/coins/images/29850/large/pepe-token.jpeg',
        totalSupply: '420690000000000',
        circulatingSupply: '420690000000000',
        marketCap: '5200000000',
        price: 0.00001234,
        priceChange24: 22.5,
        volume24: 850000000,
        liquidity: '65000000',
        holders: 250000,
      },
    ];
  }
}

export const definedClient = new DefinedClient();
