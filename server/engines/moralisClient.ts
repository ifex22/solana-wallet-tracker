const MORALIS_API_KEY = process.env.MORALIS_API_KEY || '';
const MORALIS_BASE_URL = 'https://deep-index.moralis.io/api/v2.2';

export interface MoralisTokenBalance {
  tokenAddress: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
  balanceFormatted: string;
  usdPrice: number | null;
  usdValue: number | null;
  logo?: string;
  thumbnail?: string;
  possibleSpam: boolean;
}

export interface MoralisNativeBalance {
  balance: string;
  balanceFormatted: string;
  usdPrice: number;
  usdValue: number;
}

export interface MoralisTransaction {
  hash: string;
  nonce: string;
  transactionIndex: string;
  fromAddress: string;
  toAddress: string;
  value: string;
  gas: string;
  gasPrice: string;
  input: string;
  receiptCumulativeGasUsed: string;
  receiptGasUsed: string;
  receiptStatus: string;
  blockTimestamp: string;
  blockNumber: string;
  blockHash: string;
}

export interface MoralisTokenTransfer {
  transactionHash: string;
  address: string;
  blockTimestamp: string;
  blockNumber: string;
  blockHash: string;
  toAddress: string;
  fromAddress: string;
  value: string;
  valueFormatted: string;
  tokenName: string;
  tokenSymbol: string;
  tokenLogo?: string;
  tokenDecimals: string;
  possibleSpam: boolean;
}

export interface MoralisWalletStats {
  wallet: string;
  chain: string;
  nativeBalance: MoralisNativeBalance;
  tokenBalances: MoralisTokenBalance[];
  totalValueUsd: number;
  tokenCount: number;
  nftCount: number;
}

export interface MoralisTokenPrice {
  tokenAddress: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimals: string;
  usdPrice: number;
  usdPriceFormatted: string;
  '24hrPercentChange': string;
  exchangeName: string;
  exchangeAddress: string;
}

const CHAIN_IDS: Record<string, string> = {
  ethereum: '0x1',
  bsc: '0x38',
  polygon: '0x89',
  arbitrum: '0xa4b1',
  optimism: '0xa',
  base: '0x2105',
  avalanche: '0xa86a',
};

const walletStatsCache = new Map<string, { data: MoralisWalletStats; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

export class MoralisClient {
  private apiKey: string;
  private enabled: boolean;

  constructor() {
    this.apiKey = MORALIS_API_KEY;
    this.enabled = !!this.apiKey;
    if (!this.enabled) {
      console.log('[Moralis] API key not configured - using fallback data');
    } else {
      console.log('[Moralis] API key configured - multi-chain analytics enabled');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private getHeaders(): Record<string, string> {
    return {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
    };
  }

  private getChainId(chain: string): string {
    return CHAIN_IDS[chain.toLowerCase()] || '0x1';
  }

  async getNativeBalance(walletAddress: string, chain: string = 'ethereum'): Promise<MoralisNativeBalance | null> {
    if (!this.enabled) {
      return this.generateFallbackNativeBalance(chain);
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/${walletAddress}/balance?chain=${chainId}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Native balance error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const balanceWei = BigInt(data.balance || '0');
      const balanceFormatted = Number(balanceWei) / 1e18;
      const nativePrice = await this.getNativePrice(chain);

      return {
        balance: data.balance,
        balanceFormatted: balanceFormatted.toFixed(6),
        usdPrice: nativePrice,
        usdValue: balanceFormatted * nativePrice,
      };
    } catch (error) {
      console.error('[Moralis] Native balance error:', error);
      return null;
    }
  }

  async getTokenBalances(walletAddress: string, chain: string = 'ethereum'): Promise<MoralisTokenBalance[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/${walletAddress}/erc20?chain=${chainId}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Token balances error:', response.status);
        return [];
      }

      const data = await response.json() as any[];
      return data.map(token => ({
        tokenAddress: token.token_address,
        name: token.name || 'Unknown',
        symbol: token.symbol || 'UNKNOWN',
        decimals: parseInt(token.decimals) || 18,
        balance: token.balance,
        balanceFormatted: (Number(BigInt(token.balance)) / Math.pow(10, parseInt(token.decimals) || 18)).toFixed(4),
        usdPrice: token.usd_price || null,
        usdValue: token.usd_value || null,
        logo: token.logo,
        thumbnail: token.thumbnail,
        possibleSpam: token.possible_spam || false,
      })).filter(t => !t.possibleSpam);
    } catch (error) {
      console.error('[Moralis] Token balances error:', error);
      return [];
    }
  }

  async getWalletTransactions(walletAddress: string, chain: string = 'ethereum', limit: number = 50): Promise<MoralisTransaction[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/${walletAddress}?chain=${chainId}&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Transactions error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result || []).map((tx: any) => ({
        hash: tx.hash,
        nonce: tx.nonce,
        transactionIndex: tx.transaction_index,
        fromAddress: tx.from_address,
        toAddress: tx.to_address,
        value: tx.value,
        gas: tx.gas,
        gasPrice: tx.gas_price,
        input: tx.input,
        receiptCumulativeGasUsed: tx.receipt_cumulative_gas_used,
        receiptGasUsed: tx.receipt_gas_used,
        receiptStatus: tx.receipt_status,
        blockTimestamp: tx.block_timestamp,
        blockNumber: tx.block_number,
        blockHash: tx.block_hash,
      }));
    } catch (error) {
      console.error('[Moralis] Transactions error:', error);
      return [];
    }
  }

  async getTokenTransfers(walletAddress: string, chain: string = 'ethereum', limit: number = 50): Promise<MoralisTokenTransfer[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/${walletAddress}/erc20/transfers?chain=${chainId}&limit=${limit}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Token transfers error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result || []).map((transfer: any) => ({
        transactionHash: transfer.transaction_hash,
        address: transfer.address,
        blockTimestamp: transfer.block_timestamp,
        blockNumber: transfer.block_number,
        blockHash: transfer.block_hash,
        toAddress: transfer.to_address,
        fromAddress: transfer.from_address,
        value: transfer.value,
        valueFormatted: transfer.value_decimal || '0',
        tokenName: transfer.token_name || 'Unknown',
        tokenSymbol: transfer.token_symbol || 'UNKNOWN',
        tokenLogo: transfer.token_logo,
        tokenDecimals: transfer.token_decimals || '18',
        possibleSpam: transfer.possible_spam || false,
      })).filter((t: MoralisTokenTransfer) => !t.possibleSpam);
    } catch (error) {
      console.error('[Moralis] Token transfers error:', error);
      return [];
    }
  }

  async getTokenPrice(tokenAddress: string, chain: string = 'ethereum'): Promise<MoralisTokenPrice | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/erc20/${tokenAddress}/price?chain=${chainId}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Token price error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      return {
        tokenAddress: data.tokenAddress || tokenAddress,
        tokenName: data.tokenName || 'Unknown',
        tokenSymbol: data.tokenSymbol || 'UNKNOWN',
        tokenDecimals: data.tokenDecimals || '18',
        usdPrice: data.usdPrice || 0,
        usdPriceFormatted: data.usdPriceFormatted || '0',
        '24hrPercentChange': data['24hrPercentChange'] || '0',
        exchangeName: data.exchangeName || 'Unknown',
        exchangeAddress: data.exchangeAddress || '',
      };
    } catch (error) {
      console.error('[Moralis] Token price error:', error);
      return null;
    }
  }

  async getWalletNetWorth(walletAddress: string, chains: string[] = ['ethereum', 'bsc', 'polygon', 'arbitrum', 'base']): Promise<{
    totalValueUsd: number;
    chainBreakdown: Array<{ chain: string; valueUsd: number }>;
  }> {
    if (!this.enabled) {
      return { totalValueUsd: 0, chainBreakdown: [] };
    }

    try {
      const response = await fetch(
        `${MORALIS_BASE_URL}/wallets/${walletAddress}/net-worth?chains=${chains.join(',')}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Net worth error:', response.status);
        return { totalValueUsd: 0, chainBreakdown: [] };
      }

      const data = await response.json() as any;
      return {
        totalValueUsd: data.total_networth_usd || 0,
        chainBreakdown: (data.chains || []).map((c: any) => ({
          chain: c.chain || 'unknown',
          valueUsd: c.networth_usd || 0,
        })),
      };
    } catch (error) {
      console.error('[Moralis] Net worth error:', error);
      return { totalValueUsd: 0, chainBreakdown: [] };
    }
  }

  async getWalletStats(walletAddress: string, chain: string = 'ethereum'): Promise<MoralisWalletStats | null> {
    const cacheKey = `${walletAddress}_${chain}`;
    const cached = walletStatsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    if (!this.enabled) {
      return this.generateFallbackWalletStats(walletAddress, chain);
    }

    try {
      const [nativeBalance, tokenBalances] = await Promise.all([
        this.getNativeBalance(walletAddress, chain),
        this.getTokenBalances(walletAddress, chain),
      ]);

      let totalValueUsd = nativeBalance?.usdValue || 0;
      for (const token of tokenBalances) {
        if (token.usdValue) {
          totalValueUsd += token.usdValue;
        }
      }

      const stats: MoralisWalletStats = {
        wallet: walletAddress,
        chain,
        nativeBalance: nativeBalance || this.generateFallbackNativeBalance(chain)!,
        tokenBalances,
        totalValueUsd,
        tokenCount: tokenBalances.length,
        nftCount: 0,
      };

      walletStatsCache.set(cacheKey, { data: stats, timestamp: Date.now() });
      return stats;
    } catch (error) {
      console.error('[Moralis] Wallet stats error:', error);
      return null;
    }
  }

  async getTopERC20Holders(tokenAddress: string, chain: string = 'ethereum'): Promise<Array<{
    address: string;
    balance: string;
    balanceFormatted: string;
    percentOfTotal: number;
  }>> {
    if (!this.enabled) {
      return [];
    }

    try {
      const chainId = this.getChainId(chain);
      const response = await fetch(
        `${MORALIS_BASE_URL}/erc20/${tokenAddress}/owners?chain=${chainId}&limit=20`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        console.error('[Moralis] Token holders error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result || []).map((holder: any) => ({
        address: holder.owner_address,
        balance: holder.balance,
        balanceFormatted: holder.balance_formatted || '0',
        percentOfTotal: parseFloat(holder.percentage_relative_to_total_supply || '0'),
      }));
    } catch (error) {
      console.error('[Moralis] Token holders error:', error);
      return [];
    }
  }

  private async getNativePrice(chain: string): Promise<number> {
    const prices: Record<string, number> = {
      ethereum: 3500,
      bsc: 600,
      polygon: 0.8,
      arbitrum: 3500,
      optimism: 3500,
      base: 3500,
      avalanche: 35,
    };
    return prices[chain.toLowerCase()] || 1;
  }

  private generateFallbackNativeBalance(chain: string): MoralisNativeBalance {
    const prices: Record<string, number> = {
      ethereum: 3500,
      bsc: 600,
      polygon: 0.8,
      arbitrum: 3500,
      base: 3500,
    };
    return {
      balance: '0',
      balanceFormatted: '0',
      usdPrice: prices[chain.toLowerCase()] || 1,
      usdValue: 0,
    };
  }

  private generateFallbackWalletStats(walletAddress: string, chain: string): MoralisWalletStats {
    return {
      wallet: walletAddress,
      chain,
      nativeBalance: this.generateFallbackNativeBalance(chain),
      tokenBalances: [],
      totalValueUsd: 0,
      tokenCount: 0,
      nftCount: 0,
    };
  }
}

export const moralisClient = new MoralisClient();
