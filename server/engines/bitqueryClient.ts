const BITQUERY_API_URL = 'https://graphql.bitquery.io';

export interface BitqueryToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
}

export interface BitqueryTrade {
  block: {
    height: number;
    timestamp: string;
  };
  transaction: {
    hash: string;
    signer: string;
  };
  buyAmount: number;
  sellAmount: number;
  buyToken: BitqueryToken;
  sellToken: BitqueryToken;
  priceUsd: number;
}

export interface BitqueryDexTrade {
  exchange: string;
  pair: string;
  baseToken: BitqueryToken;
  quoteToken: BitqueryToken;
  trades: number;
  volume: number;
  volumeUsd: number;
  priceChange24h: number;
  lastPrice: number;
}

export interface BitqueryWalletActivity {
  address: string;
  totalTrades: number;
  totalVolume: number;
  tokens: string[];
  lastActivity: string;
}

class BitqueryClient {
  private apiKey: string | null = null;

  constructor() {
    this.apiKey = process.env.BITQUERY_API_KEY || null;
  }

  isEnabled(): boolean {
    return this.apiKey !== null;
  }

  private async query(graphqlQuery: string, variables: Record<string, unknown> = {}): Promise<any> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const response = await fetch(BITQUERY_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': this.apiKey,
        },
        body: JSON.stringify({
          query: graphqlQuery,
          variables,
        }),
      });

      if (!response.ok) {
        console.error(`Bitquery API error: ${response.status}`);
        return null;
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Bitquery query error:', error);
      return null;
    }
  }

  async getSolanaTrendingTokens(limit: number = 20): Promise<BitqueryDexTrade[]> {
    const query = `
      query ($limit: Int!, $network: evm_network!) {
        Solana {
          DEXTrades(
            limit: {count: $limit}
            orderBy: {descendingByField: "volumeUsd"}
            where: {Trade: {Dex: {ProtocolName: {in: ["raydium", "orca", "jupiter"]}}}}
          ) {
            Trade {
              Dex {
                ProtocolName
              }
              Buy {
                Currency {
                  Symbol
                  Name
                  MintAddress
                }
                Amount
                AmountInUSD
              }
              Sell {
                Currency {
                  Symbol
                  Name
                  MintAddress
                }
              }
            }
            volumeUsd: sum(of: Trade_Buy_AmountInUSD)
            count
          }
        }
      }
    `;

    const result = await this.query(query, { limit, network: 'solana' });
    
    if (!result?.Solana?.DEXTrades) {
      return this.getMockTrendingTokens();
    }

    return result.Solana.DEXTrades.map((trade: any) => ({
      exchange: trade.Trade?.Dex?.ProtocolName || 'Unknown',
      pair: `${trade.Trade?.Buy?.Currency?.Symbol || 'UNK'}/${trade.Trade?.Sell?.Currency?.Symbol || 'UNK'}`,
      baseToken: {
        address: trade.Trade?.Buy?.Currency?.MintAddress || '',
        symbol: trade.Trade?.Buy?.Currency?.Symbol || 'UNK',
        name: trade.Trade?.Buy?.Currency?.Name || 'Unknown',
        decimals: 9,
      },
      quoteToken: {
        address: trade.Trade?.Sell?.Currency?.MintAddress || '',
        symbol: trade.Trade?.Sell?.Currency?.Symbol || 'UNK',
        name: trade.Trade?.Sell?.Currency?.Name || 'Unknown',
        decimals: 9,
      },
      trades: trade.count || 0,
      volume: trade.volumeUsd || 0,
      volumeUsd: trade.volumeUsd || 0,
      priceChange24h: 0,
      lastPrice: 0,
    }));
  }

  async getEthereumTrendingTokens(limit: number = 20): Promise<BitqueryDexTrade[]> {
    const query = `
      query ($limit: Int!) {
        EVM(network: eth) {
          DEXTrades(
            limit: {count: $limit}
            orderBy: {descendingByField: "volumeUsd"}
            where: {Trade: {Dex: {ProtocolName: {in: ["uniswap_v3", "uniswap_v2", "sushiswap"]}}}}
          ) {
            Trade {
              Dex {
                ProtocolName
              }
              Buy {
                Currency {
                  Symbol
                  Name
                  SmartContract
                }
                Amount
                AmountInUSD
              }
              Sell {
                Currency {
                  Symbol
                  Name
                  SmartContract
                }
              }
            }
            volumeUsd: sum(of: Trade_Buy_AmountInUSD)
            count
          }
        }
      }
    `;

    const result = await this.query(query, { limit });
    
    if (!result?.EVM?.DEXTrades) {
      return this.getMockEthTrendingTokens();
    }

    return result.EVM.DEXTrades.map((trade: any) => ({
      exchange: trade.Trade?.Dex?.ProtocolName || 'Unknown',
      pair: `${trade.Trade?.Buy?.Currency?.Symbol || 'UNK'}/${trade.Trade?.Sell?.Currency?.Symbol || 'UNK'}`,
      baseToken: {
        address: trade.Trade?.Buy?.Currency?.SmartContract || '',
        symbol: trade.Trade?.Buy?.Currency?.Symbol || 'UNK',
        name: trade.Trade?.Buy?.Currency?.Name || 'Unknown',
        decimals: 18,
      },
      quoteToken: {
        address: trade.Trade?.Sell?.Currency?.SmartContract || '',
        symbol: trade.Trade?.Sell?.Currency?.Symbol || 'UNK',
        name: trade.Trade?.Sell?.Currency?.Name || 'Unknown',
        decimals: 18,
      },
      trades: trade.count || 0,
      volume: trade.volumeUsd || 0,
      volumeUsd: trade.volumeUsd || 0,
      priceChange24h: 0,
      lastPrice: 0,
    }));
  }

  async getWalletTrades(address: string, chain: string = 'solana', limit: number = 50): Promise<BitqueryTrade[]> {
    if (chain === 'solana') {
      const query = `
        query ($address: String!, $limit: Int!) {
          Solana {
            DEXTrades(
              limit: {count: $limit}
              orderBy: {descending: Block_Time}
              where: {Transaction: {Signer: {is: $address}}}
            ) {
              Block {
                Time
                Height
              }
              Transaction {
                Signature
                Signer
              }
              Trade {
                Buy {
                  Amount
                  Currency {
                    Symbol
                    Name
                    MintAddress
                  }
                  AmountInUSD
                }
                Sell {
                  Amount
                  Currency {
                    Symbol
                    Name
                    MintAddress
                  }
                }
              }
            }
          }
        }
      `;

      const result = await this.query(query, { address, limit });
      
      if (!result?.Solana?.DEXTrades) {
        return [];
      }

      return result.Solana.DEXTrades.map((trade: any) => ({
        block: {
          height: trade.Block?.Height || 0,
          timestamp: trade.Block?.Time || new Date().toISOString(),
        },
        transaction: {
          hash: trade.Transaction?.Signature || '',
          signer: trade.Transaction?.Signer || address,
        },
        buyAmount: trade.Trade?.Buy?.Amount || 0,
        sellAmount: trade.Trade?.Sell?.Amount || 0,
        buyToken: {
          address: trade.Trade?.Buy?.Currency?.MintAddress || '',
          symbol: trade.Trade?.Buy?.Currency?.Symbol || 'UNK',
          name: trade.Trade?.Buy?.Currency?.Name || 'Unknown',
          decimals: 9,
        },
        sellToken: {
          address: trade.Trade?.Sell?.Currency?.MintAddress || '',
          symbol: trade.Trade?.Sell?.Currency?.Symbol || 'UNK',
          name: trade.Trade?.Sell?.Currency?.Name || 'Unknown',
          decimals: 9,
        },
        priceUsd: trade.Trade?.Buy?.AmountInUSD || 0,
      }));
    }

    return [];
  }

  async getNewListings(chain: string = 'solana', hours: number = 24): Promise<BitqueryDexTrade[]> {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    
    const query = `
      query ($since: DateTime!) {
        Solana {
          DEXTrades(
            limit: {count: 50}
            orderBy: {descending: Block_Time}
            where: {
              Block: {Time: {after: $since}}
              Trade: {Dex: {ProtocolName: {in: ["raydium", "orca"]}}}
            }
          ) {
            Trade {
              Dex {
                ProtocolName
              }
              Buy {
                Currency {
                  Symbol
                  Name
                  MintAddress
                }
                Amount
                AmountInUSD
              }
            }
            volumeUsd: sum(of: Trade_Buy_AmountInUSD)
            count
          }
        }
      }
    `;

    const result = await this.query(query, { since });
    
    if (!result?.Solana?.DEXTrades) {
      return [];
    }

    return result.Solana.DEXTrades.map((trade: any) => ({
      exchange: trade.Trade?.Dex?.ProtocolName || 'Unknown',
      pair: `${trade.Trade?.Buy?.Currency?.Symbol || 'NEW'}/SOL`,
      baseToken: {
        address: trade.Trade?.Buy?.Currency?.MintAddress || '',
        symbol: trade.Trade?.Buy?.Currency?.Symbol || 'NEW',
        name: trade.Trade?.Buy?.Currency?.Name || 'New Token',
        decimals: 9,
      },
      quoteToken: {
        address: 'So11111111111111111111111111111111111111112',
        symbol: 'SOL',
        name: 'Solana',
        decimals: 9,
      },
      trades: trade.count || 0,
      volume: trade.volumeUsd || 0,
      volumeUsd: trade.volumeUsd || 0,
      priceChange24h: 0,
      lastPrice: 0,
    }));
  }

  private getMockTrendingTokens(): BitqueryDexTrade[] {
    return [
      {
        exchange: 'Raydium',
        pair: 'BONK/SOL',
        baseToken: { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', decimals: 5 },
        quoteToken: { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9 },
        trades: 45230,
        volume: 8500000,
        volumeUsd: 8500000,
        priceChange24h: 15.2,
        lastPrice: 0.00002534,
      },
      {
        exchange: 'Orca',
        pair: 'WIF/SOL',
        baseToken: { address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', symbol: 'WIF', name: 'dogwifhat', decimals: 6 },
        quoteToken: { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9 },
        trades: 32150,
        volume: 6200000,
        volumeUsd: 6200000,
        priceChange24h: 8.7,
        lastPrice: 2.45,
      },
      {
        exchange: 'Jupiter',
        pair: 'JUP/SOL',
        baseToken: { address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', decimals: 6 },
        quoteToken: { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9 },
        trades: 28900,
        volume: 5400000,
        volumeUsd: 5400000,
        priceChange24h: 4.3,
        lastPrice: 1.12,
      },
      {
        exchange: 'Raydium',
        pair: 'PYTH/SOL',
        baseToken: { address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3', symbol: 'PYTH', name: 'Pyth Network', decimals: 6 },
        quoteToken: { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9 },
        trades: 19500,
        volume: 3800000,
        volumeUsd: 3800000,
        priceChange24h: 2.1,
        lastPrice: 0.42,
      },
      {
        exchange: 'Orca',
        pair: 'RAY/SOL',
        baseToken: { address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', symbol: 'RAY', name: 'Raydium', decimals: 6 },
        quoteToken: { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9 },
        trades: 15800,
        volume: 2900000,
        volumeUsd: 2900000,
        priceChange24h: -1.5,
        lastPrice: 4.85,
      },
    ];
  }

  private getMockEthTrendingTokens(): BitqueryDexTrade[] {
    return [
      {
        exchange: 'Uniswap V3',
        pair: 'PEPE/WETH',
        baseToken: { address: '0x6982508145454Ce325dDbE47a25d4ec3d2311933', symbol: 'PEPE', name: 'Pepe', decimals: 18 },
        quoteToken: { address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', symbol: 'WETH', name: 'Wrapped Ether', decimals: 18 },
        trades: 52300,
        volume: 12500000,
        volumeUsd: 12500000,
        priceChange24h: 22.5,
        lastPrice: 0.00001234,
      },
      {
        exchange: 'Uniswap V2',
        pair: 'SHIB/WETH',
        baseToken: { address: '0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE', symbol: 'SHIB', name: 'Shiba Inu', decimals: 18 },
        quoteToken: { address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', symbol: 'WETH', name: 'Wrapped Ether', decimals: 18 },
        trades: 38900,
        volume: 8900000,
        volumeUsd: 8900000,
        priceChange24h: 5.8,
        lastPrice: 0.00002456,
      },
      {
        exchange: 'Uniswap V3',
        pair: 'LINK/WETH',
        baseToken: { address: '0x514910771AF9Ca656af840dff83E8264EcF986CA', symbol: 'LINK', name: 'Chainlink', decimals: 18 },
        quoteToken: { address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', symbol: 'WETH', name: 'Wrapped Ether', decimals: 18 },
        trades: 28400,
        volume: 7200000,
        volumeUsd: 7200000,
        priceChange24h: 3.2,
        lastPrice: 15.78,
      },
    ];
  }
}

export const bitqueryClient = new BitqueryClient();
