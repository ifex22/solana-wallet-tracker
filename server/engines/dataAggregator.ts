import { heliusClient } from './heliusClient';
import { birdeyeClient, type BirdeyeTokenInfo, type BirdeyeTrendingToken } from './birdeyeClient';
import { moralisClient, type MoralisWalletStats } from './moralisClient';
import { alchemyClient } from './alchemyClient';
import { quicknodeClient } from './quicknodeClient';
import { bitqueryClient } from './bitqueryClient';
import { geckoTerminalClient } from './geckoTerminalClient';
import { coingeckoClient } from './coingeckoClient';
import { definedClient } from './definedClient';

export interface AggregatedWalletData {
  address: string;
  chain: string;
  nativeBalance: number;
  nativeSymbol: string;
  nativeValueUsd: number;
  tokens: Array<{
    address: string;
    symbol: string;
    name: string;
    balance: number;
    valueUsd: number;
    priceUsd: number;
    priceChange24h?: number;
    logo?: string;
  }>;
  totalValueUsd: number;
  nftCount: number;
  transactionCount: number;
  lastActivity?: Date;
  sources: string[];
}

export interface AggregatedTokenData {
  address: string;
  symbol: string;
  name: string;
  chain: string;
  priceUsd: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  marketCap?: number;
  holders?: number;
  logo?: string;
  sources: string[];
}

export interface AggregatedMarketData {
  trendingTokens: AggregatedTokenData[];
  newListings: AggregatedTokenData[];
  topGainers: AggregatedTokenData[];
  topLosers: AggregatedTokenData[];
  updatedAt: Date;
  sources: string[];
}

export interface DataSourceStatus {
  name: string;
  enabled: boolean;
  lastCheck: Date;
  healthy: boolean;
}

const nativePrices: Record<string, number> = {
  ETH: 3500,
  SOL: 200,
  BNB: 600,
  MATIC: 0.8,
  AVAX: 35,
  ARB: 1.2,
  BASE: 3500,
};

const walletCache = new Map<string, { data: AggregatedWalletData; timestamp: number }>();
const tokenCache = new Map<string, { data: AggregatedTokenData; timestamp: number }>();
const WALLET_CACHE_DURATION = 30000; // 30 seconds
const TOKEN_CACHE_DURATION = 60000; // 1 minute

export class DataAggregator {
  private sources: DataSourceStatus[] = [];

  constructor() {
    this.initializeSources();
  }

  private initializeSources() {
    this.sources = [
      { name: 'Helius', enabled: heliusClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'Birdeye', enabled: birdeyeClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'Moralis', enabled: moralisClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'Alchemy', enabled: alchemyClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'QuickNode', enabled: quicknodeClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'DexScreener', enabled: true, lastCheck: new Date(), healthy: true },
      { name: 'Jupiter', enabled: true, lastCheck: new Date(), healthy: true },
      { name: 'Bitquery', enabled: bitqueryClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'GeckoTerminal', enabled: geckoTerminalClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'CoinGecko', enabled: coingeckoClient.isEnabled(), lastCheck: new Date(), healthy: true },
      { name: 'Defined', enabled: definedClient.isEnabled(), lastCheck: new Date(), healthy: true },
    ];
  }

  getDataSources(): DataSourceStatus[] {
    return this.sources;
  }

  getEnabledSourceCount(): number {
    return this.sources.filter(s => s.enabled).length;
  }

  async getWalletData(walletAddress: string, chain: string = 'solana'): Promise<AggregatedWalletData> {
    const cacheKey = `${walletAddress}_${chain}`;
    const cached = walletCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < WALLET_CACHE_DURATION) {
      return cached.data;
    }

    const isSolana = chain.toLowerCase() === 'solana' || chain.toLowerCase() === 'sol';
    const sources: string[] = [];
    let nativeBalance = 0;
    let nativeSymbol = isSolana ? 'SOL' : 'ETH';
    const tokens: AggregatedWalletData['tokens'] = [];
    let nftCount = 0;
    let transactionCount = 0;

    const fetchPromises: Promise<void>[] = [];

    if (isSolana) {
      if (heliusClient.isEnabled()) {
        fetchPromises.push(
          heliusClient.getWalletBalance(walletAddress).then(balance => {
            if (balance) {
              nativeBalance = Math.max(nativeBalance, balance.sol);
              sources.push('Helius');
            }
          }).catch(() => {})
        );

        fetchPromises.push(
          heliusClient.getWalletTransactions(walletAddress, 100).then(txs => {
            transactionCount = Math.max(transactionCount, txs.length);
          }).catch(() => {})
        );
      }

      if (birdeyeClient.isEnabled()) {
        fetchPromises.push(
          birdeyeClient.getWalletPortfolio(walletAddress).then(portfolio => {
            if (portfolio) {
              for (const item of portfolio.items) {
                const existing = tokens.find(t => t.address === item.address);
                if (!existing) {
                  tokens.push({
                    address: item.address,
                    symbol: item.symbol,
                    name: item.name,
                    balance: item.uiAmount,
                    valueUsd: item.valueUsd,
                    priceUsd: item.priceUsd,
                    logo: item.logoURI,
                  });
                }
              }
              sources.push('Birdeye');
            }
          }).catch(() => {})
        );
      }

      if (alchemyClient.isEnabled()) {
        fetchPromises.push(
          alchemyClient.getSolanaBalance(walletAddress).then(balance => {
            if (balance) {
              nativeBalance = Math.max(nativeBalance, balance.sol);
              if (!sources.includes('Alchemy')) sources.push('Alchemy');
            }
          }).catch(() => {})
        );

        fetchPromises.push(
          alchemyClient.getSolanaTokenBalances(walletAddress).then(balances => {
            for (const token of balances) {
              const existing = tokens.find(t => t.address === token.mint);
              if (!existing && token.uiAmount > 0) {
                tokens.push({
                  address: token.mint,
                  symbol: 'UNKNOWN',
                  name: 'Unknown Token',
                  balance: token.uiAmount,
                  valueUsd: 0,
                  priceUsd: 0,
                });
              }
            }
          }).catch(() => {})
        );
      }

      if (quicknodeClient.isEnabled()) {
        fetchPromises.push(
          quicknodeClient.getSolBalance(walletAddress).then(balance => {
            if (balance) {
              nativeBalance = Math.max(nativeBalance, balance.sol);
              if (!sources.includes('QuickNode')) sources.push('QuickNode');
            }
          }).catch(() => {})
        );

        fetchPromises.push(
          quicknodeClient.getSolanaTokenAccounts(walletAddress).then(accounts => {
            for (const account of accounts) {
              const existing = tokens.find(t => t.address === account.mint);
              if (!existing && account.uiAmount > 0) {
                tokens.push({
                  address: account.mint,
                  symbol: 'UNKNOWN',
                  name: 'Unknown Token',
                  balance: account.uiAmount,
                  valueUsd: 0,
                  priceUsd: 0,
                });
              }
            }
          }).catch(() => {})
        );
      }
    } else {
      if (moralisClient.isEnabled()) {
        fetchPromises.push(
          moralisClient.getWalletStats(walletAddress, chain).then(stats => {
            if (stats) {
              nativeBalance = parseFloat(stats.nativeBalance.balanceFormatted);
              for (const token of stats.tokenBalances) {
                const existing = tokens.find(t => t.address === token.tokenAddress);
                if (!existing) {
                  tokens.push({
                    address: token.tokenAddress,
                    symbol: token.symbol,
                    name: token.name,
                    balance: parseFloat(token.balanceFormatted),
                    valueUsd: token.usdValue || 0,
                    priceUsd: token.usdPrice || 0,
                    logo: token.logo,
                  });
                }
              }
              nftCount = stats.nftCount;
              sources.push('Moralis');
            }
          }).catch(() => {})
        );
      }

      if (alchemyClient.isEnabled()) {
        fetchPromises.push(
          alchemyClient.getEthBalance(walletAddress).then(balance => {
            if (balance) {
              nativeBalance = Math.max(nativeBalance, balance.eth);
              if (!sources.includes('Alchemy')) sources.push('Alchemy');
            }
          }).catch(() => {})
        );

        fetchPromises.push(
          alchemyClient.getTokenBalances(walletAddress).then(balances => {
            for (const token of balances) {
              const existing = tokens.find(t => t.address.toLowerCase() === token.contractAddress.toLowerCase());
              if (!existing) {
                const balance = parseInt(token.tokenBalance, 16) / Math.pow(10, token.decimals || 18);
                if (balance > 0) {
                  tokens.push({
                    address: token.contractAddress,
                    symbol: token.symbol || 'UNKNOWN',
                    name: token.name || 'Unknown Token',
                    balance,
                    valueUsd: 0,
                    priceUsd: 0,
                    logo: token.logo,
                  });
                }
              }
            }
          }).catch(() => {})
        );

        fetchPromises.push(
          alchemyClient.getNFTs(walletAddress).then(nfts => {
            nftCount = Math.max(nftCount, nfts.length);
          }).catch(() => {})
        );
      }

      if (quicknodeClient.isEnabled()) {
        fetchPromises.push(
          quicknodeClient.getEthBalance(walletAddress).then(balance => {
            if (balance) {
              nativeBalance = Math.max(nativeBalance, balance.eth);
              if (!sources.includes('QuickNode')) sources.push('QuickNode');
            }
          }).catch(() => {})
        );
      }
    }

    await Promise.all(fetchPromises);

    const nativePrice = nativePrices[nativeSymbol] || 1;
    const nativeValueUsd = nativeBalance * nativePrice;

    let totalValueUsd = nativeValueUsd;
    for (const token of tokens) {
      totalValueUsd += token.valueUsd;
    }

    if (sources.length === 0) {
      sources.push('Fallback');
    }

    const result: AggregatedWalletData = {
      address: walletAddress,
      chain,
      nativeBalance,
      nativeSymbol,
      nativeValueUsd,
      tokens: tokens.sort((a, b) => b.valueUsd - a.valueUsd),
      totalValueUsd,
      nftCount,
      transactionCount,
      sources,
    };

    walletCache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
  }

  async getTokenData(tokenAddress: string, chain: string = 'solana'): Promise<AggregatedTokenData> {
    const cacheKey = `${tokenAddress}_${chain}`;
    const cached = tokenCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < TOKEN_CACHE_DURATION) {
      return cached.data;
    }

    const isSolana = chain.toLowerCase() === 'solana' || chain.toLowerCase() === 'sol';
    const sources: string[] = [];
    
    let tokenData: AggregatedTokenData = {
      address: tokenAddress,
      symbol: 'UNKNOWN',
      name: 'Unknown Token',
      chain,
      priceUsd: 0,
      priceChange24h: 0,
      volume24h: 0,
      liquidity: 0,
      sources: [],
    };

    const fetchPromises: Promise<void>[] = [];

    if (isSolana && birdeyeClient.isEnabled()) {
      fetchPromises.push(
        birdeyeClient.getTokenInfo(tokenAddress).then(info => {
          if (info) {
            tokenData.symbol = info.symbol;
            tokenData.name = info.name;
            tokenData.priceUsd = info.price;
            tokenData.priceChange24h = info.priceChange24h;
            tokenData.volume24h = info.volume24h;
            tokenData.liquidity = info.liquidity;
            tokenData.marketCap = info.mc;
            tokenData.logo = info.logoURI;
            sources.push('Birdeye');
          }
        }).catch(() => {})
      );
    }

    if (isSolana && heliusClient.isEnabled()) {
      fetchPromises.push(
        heliusClient.getTokenInfo(tokenAddress).then(info => {
          if (info) {
            if (tokenData.symbol === 'UNKNOWN') {
              tokenData.symbol = info.symbol;
              tokenData.name = info.name;
            }
            if (tokenData.priceUsd === 0 && info.priceUsd > 0) {
              tokenData.priceUsd = info.priceUsd;
            }
            sources.push('Helius');
          }
        }).catch(() => {})
      );
    }

    if (!isSolana && moralisClient.isEnabled()) {
      fetchPromises.push(
        moralisClient.getTokenPrice(tokenAddress, chain).then(price => {
          if (price) {
            tokenData.symbol = price.tokenSymbol;
            tokenData.name = price.tokenName;
            tokenData.priceUsd = price.usdPrice;
            tokenData.priceChange24h = parseFloat(price['24hrPercentChange']);
            sources.push('Moralis');
          }
        }).catch(() => {})
      );
    }

    if (!isSolana && alchemyClient.isEnabled()) {
      fetchPromises.push(
        alchemyClient.getTokenMetadata(tokenAddress).then(metadata => {
          if (metadata) {
            if (tokenData.symbol === 'UNKNOWN') {
              tokenData.symbol = metadata.symbol;
              tokenData.name = metadata.name;
            }
            tokenData.logo = metadata.logo;
            sources.push('Alchemy');
          }
        }).catch(() => {})
      );
    }

    fetchPromises.push(
      fetch(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`)
        .then(res => res.json())
        .then((data: any) => {
          if (data.pairs && data.pairs.length > 0) {
            const pair = data.pairs[0];
            if (tokenData.priceUsd === 0 && pair.priceUsd) {
              tokenData.priceUsd = parseFloat(pair.priceUsd);
            }
            if (tokenData.volume24h === 0 && pair.volume?.h24) {
              tokenData.volume24h = pair.volume.h24;
            }
            if (tokenData.liquidity === 0 && pair.liquidity?.usd) {
              tokenData.liquidity = pair.liquidity.usd;
            }
            if (tokenData.symbol === 'UNKNOWN' && pair.baseToken?.symbol) {
              tokenData.symbol = pair.baseToken.symbol;
              tokenData.name = pair.baseToken.name || tokenData.name;
            }
            sources.push('DexScreener');
          }
        }).catch(() => {})
    );

    await Promise.all(fetchPromises);

    tokenData.sources = Array.from(new Set(sources));
    if (tokenData.sources.length === 0) {
      tokenData.sources.push('Fallback');
    }

    tokenCache.set(cacheKey, { data: tokenData, timestamp: Date.now() });
    return tokenData;
  }

  async getMarketData(): Promise<AggregatedMarketData> {
    const sources: string[] = [];
    const trendingTokens: AggregatedTokenData[] = [];
    const newListings: AggregatedTokenData[] = [];

    const fetchPromises: Promise<void>[] = [];

    // Birdeye - Solana token analytics
    if (birdeyeClient.isEnabled()) {
      fetchPromises.push(
        birdeyeClient.getTrendingTokens(20).then(tokens => {
          for (const token of tokens) {
            trendingTokens.push({
              address: token.address,
              symbol: token.symbol,
              name: token.name,
              chain: 'solana',
              priceUsd: token.price,
              priceChange24h: token.priceChange24h,
              volume24h: token.volume24h,
              liquidity: token.liquidity,
              logo: token.logoURI,
              sources: ['Birdeye'],
            });
          }
          sources.push('Birdeye');
        }).catch(() => {})
      );

      fetchPromises.push(
        birdeyeClient.getNewListings(10).then(tokens => {
          for (const token of tokens) {
            newListings.push({
              address: token.address,
              symbol: token.symbol,
              name: token.name,
              chain: 'solana',
              priceUsd: token.price,
              priceChange24h: token.priceChange24h,
              volume24h: token.volume24h,
              liquidity: token.liquidity,
              logo: token.logoURI,
              sources: ['Birdeye'],
            });
          }
        }).catch(() => {})
      );
    }

    // DexScreener - Multi-chain token boosts
    fetchPromises.push(
      fetch('https://api.dexscreener.com/token-boosts/latest/v1')
        .then(res => res.json())
        .then(async (boosts: any[]) => {
          for (const boost of boosts.slice(0, 10)) {
            if (!boost.tokenAddress) continue;
            
            const existing = trendingTokens.find(t => t.address === boost.tokenAddress);
            if (existing) continue;

            try {
              const pairRes = await fetch(`https://api.dexscreener.com/token-pairs/v1/${boost.chainId}/${boost.tokenAddress}`);
              const pairs = await pairRes.json();
              if (Array.isArray(pairs) && pairs.length > 0) {
                const pair = pairs[0];
                trendingTokens.push({
                  address: boost.tokenAddress,
                  symbol: pair.baseToken?.symbol || 'UNKNOWN',
                  name: pair.baseToken?.name || 'Unknown',
                  chain: boost.chainId || 'unknown',
                  priceUsd: parseFloat(pair.priceUsd || '0'),
                  priceChange24h: pair.priceChange?.h24 || 0,
                  volume24h: pair.volume?.h24 || 0,
                  liquidity: pair.liquidity?.usd || 0,
                  sources: ['DexScreener'],
                });
              }
            } catch {}
          }
          sources.push('DexScreener');
        }).catch(() => {})
    );

    // GeckoTerminal - Multi-chain DEX analytics (free API)
    fetchPromises.push(
      geckoTerminalClient.getTrendingPools('solana').then(pools => {
        for (const pool of pools.slice(0, 10)) {
          const formatted = geckoTerminalClient.formatPoolData(pool, 'solana');
          const existing = trendingTokens.find(t => t.address === formatted.address);
          if (!existing) {
            trendingTokens.push({
              address: formatted.address,
              symbol: formatted.symbol,
              name: formatted.name,
              chain: 'solana',
              priceUsd: formatted.priceUsd,
              priceChange24h: formatted.priceChange24h,
              volume24h: formatted.volume24h,
              liquidity: formatted.liquidity,
              sources: ['GeckoTerminal'],
            });
          }
        }
        sources.push('GeckoTerminal');
      }).catch(() => {})
    );

    // GeckoTerminal - Ethereum trending
    fetchPromises.push(
      geckoTerminalClient.getTrendingPools('eth').then(pools => {
        for (const pool of pools.slice(0, 8)) {
          const formatted = geckoTerminalClient.formatPoolData(pool, 'ethereum');
          const existing = trendingTokens.find(t => t.address === formatted.address);
          if (!existing) {
            trendingTokens.push({
              address: formatted.address,
              symbol: formatted.symbol,
              name: formatted.name,
              chain: 'ethereum',
              priceUsd: formatted.priceUsd,
              priceChange24h: formatted.priceChange24h,
              volume24h: formatted.volume24h,
              liquidity: formatted.liquidity,
              sources: ['GeckoTerminal'],
            });
          }
        }
      }).catch(() => {})
    );

    // GeckoTerminal - New Pools
    fetchPromises.push(
      geckoTerminalClient.getNewPools('solana').then(pools => {
        for (const pool of pools.slice(0, 10)) {
          const formatted = geckoTerminalClient.formatPoolData(pool, 'solana');
          newListings.push({
            address: formatted.address,
            symbol: formatted.symbol,
            name: formatted.name,
            chain: 'solana',
            priceUsd: formatted.priceUsd,
            priceChange24h: formatted.priceChange24h,
            volume24h: formatted.volume24h,
            liquidity: formatted.liquidity,
            sources: ['GeckoTerminal'],
          });
        }
      }).catch(() => {})
    );

    // CoinGecko - Global trending (free API with rate limits)
    fetchPromises.push(
      coingeckoClient.getTrending().then(coins => {
        for (const coin of coins.slice(0, 7)) {
          const existing = trendingTokens.find(t => 
            t.symbol.toLowerCase() === coin.symbol.toLowerCase()
          );
          if (!existing && coin.data) {
            trendingTokens.push({
              address: coin.id,
              symbol: coin.symbol.toUpperCase(),
              name: coin.name,
              chain: 'multi',
              priceUsd: coin.data.price || 0,
              priceChange24h: coin.data.price_change_percentage_24h?.usd || 0,
              volume24h: parseFloat(coin.data.total_volume?.replace(/[^0-9.]/g, '') || '0'),
              liquidity: parseFloat(coin.data.market_cap?.replace(/[^0-9.]/g, '') || '0'),
              logo: coin.large,
              sources: ['CoinGecko'],
            });
          }
        }
        sources.push('CoinGecko');
      }).catch(() => {})
    );

    // Bitquery - Solana DEX trades (if API key available)
    if (bitqueryClient.isEnabled()) {
      fetchPromises.push(
        bitqueryClient.getSolanaTrendingTokens(10).then(trades => {
          for (const trade of trades) {
            const existing = trendingTokens.find(t => t.address === trade.baseToken.address);
            if (!existing && trade.baseToken.address) {
              trendingTokens.push({
                address: trade.baseToken.address,
                symbol: trade.baseToken.symbol,
                name: trade.baseToken.name,
                chain: 'solana',
                priceUsd: trade.lastPrice,
                priceChange24h: trade.priceChange24h,
                volume24h: trade.volumeUsd,
                liquidity: trade.volumeUsd * 0.1,
                sources: ['Bitquery'],
              });
            }
          }
          sources.push('Bitquery');
        }).catch(() => {})
      );

      fetchPromises.push(
        bitqueryClient.getEthereumTrendingTokens(8).then(trades => {
          for (const trade of trades) {
            const existing = trendingTokens.find(t => t.address.toLowerCase() === trade.baseToken.address.toLowerCase());
            if (!existing && trade.baseToken.address) {
              trendingTokens.push({
                address: trade.baseToken.address,
                symbol: trade.baseToken.symbol,
                name: trade.baseToken.name,
                chain: 'ethereum',
                priceUsd: trade.lastPrice,
                priceChange24h: trade.priceChange24h,
                volume24h: trade.volumeUsd,
                liquidity: trade.volumeUsd * 0.1,
                sources: ['Bitquery'],
              });
            }
          }
        }).catch(() => {})
      );
    }

    // Defined.fi - DEX analytics (if API key available)
    if (definedClient.isEnabled()) {
      fetchPromises.push(
        definedClient.getTrendingTokens(1399811149, 10).then(tokens => {
          for (const token of tokens) {
            const formatted = definedClient.formatTokenData(token);
            const existing = trendingTokens.find(t => t.address === formatted.address);
            if (!existing) {
              trendingTokens.push({
                address: formatted.address,
                symbol: formatted.symbol,
                name: formatted.name,
                chain: 'solana',
                priceUsd: formatted.priceUsd,
                priceChange24h: formatted.priceChange24h,
                volume24h: formatted.volume24h,
                liquidity: formatted.liquidity,
                logo: formatted.logo || undefined,
                sources: ['Defined'],
              });
            }
          }
          sources.push('Defined');
        }).catch(() => {})
      );
    }

    await Promise.all(fetchPromises);

    // Deduplicate by address, merge sources
    const tokenMap = new Map<string, AggregatedTokenData>();
    for (const token of trendingTokens) {
      const key = token.address.toLowerCase();
      if (tokenMap.has(key)) {
        const existing = tokenMap.get(key)!;
        existing.sources = Array.from(new Set([...existing.sources, ...token.sources]));
        // Use higher volume/liquidity values
        if (token.volume24h > existing.volume24h) {
          existing.volume24h = token.volume24h;
        }
        if (token.liquidity > existing.liquidity) {
          existing.liquidity = token.liquidity;
        }
      } else {
        tokenMap.set(key, { ...token });
      }
    }

    const dedupedTokens = Array.from(tokenMap.values());

    const topGainers = [...dedupedTokens]
      .filter(t => t.priceChange24h > 0)
      .sort((a, b) => b.priceChange24h - a.priceChange24h)
      .slice(0, 10);

    const topLosers = [...dedupedTokens]
      .filter(t => t.priceChange24h < 0)
      .sort((a, b) => a.priceChange24h - b.priceChange24h)
      .slice(0, 10);

    return {
      trendingTokens: dedupedTokens
        .sort((a, b) => b.volume24h - a.volume24h)
        .slice(0, 30),
      newListings: newListings.slice(0, 15),
      topGainers,
      topLosers,
      updatedAt: new Date(),
      sources: Array.from(new Set(sources)),
    };
  }

  async getPriorityFees(): Promise<{
    solana: { low: number; medium: number; high: number; extreme: number } | null;
    ethereum: { low: number; medium: number; high: number } | null;
  }> {
    const [solanaFees, ethGas] = await Promise.all([
      quicknodeClient.getSolanaPriorityFees(),
      quicknodeClient.getEthGasPrice(),
    ]);

    return {
      solana: solanaFees,
      ethereum: ethGas ? {
        low: Math.floor(ethGas.gwei * 0.8),
        medium: Math.floor(ethGas.gwei),
        high: Math.floor(ethGas.gwei * 1.3),
      } : null,
    };
  }

  async getNetworkStatus(): Promise<{
    solana: { slot: number; healthy: boolean } | null;
    ethereum: { block: number; healthy: boolean } | null;
  }> {
    const [solSlot, ethBlock] = await Promise.all([
      quicknodeClient.getLatestBlockNumber('sol'),
      quicknodeClient.getLatestBlockNumber('eth'),
    ]);

    return {
      solana: solSlot ? { slot: solSlot, healthy: true } : null,
      ethereum: ethBlock ? { block: ethBlock, healthy: true } : null,
    };
  }

  clearCache(): void {
    walletCache.clear();
    tokenCache.clear();
  }
}

export const dataAggregator = new DataAggregator();
