const QUICKNODE_ETH_URL = process.env.QUICKNODE_ETH_URL || '';
const QUICKNODE_SOL_URL = process.env.QUICKNODE_SOL_URL || '';
const QUICKNODE_API_KEY = process.env.QUICKNODE_API_KEY || '';

export interface QuickNodeTokenBalance {
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
  balanceUsd: number;
}

export interface QuickNodeTransaction {
  hash: string;
  blockNumber: number;
  timestamp: number;
  from: string;
  to: string;
  value: string;
  gasPrice: string;
  gasUsed: string;
  status: boolean;
}

export interface QuickNodePriorityFee {
  low: number;
  medium: number;
  high: number;
  extreme: number;
}

export interface QuickNodeSolanaTransaction {
  signature: string;
  slot: number;
  blockTime: number;
  err: any | null;
  memo: string | null;
}

const priceCache = new Map<string, { price: number; timestamp: number }>();
const PRICE_CACHE_DURATION = 30000; // 30 seconds

export class QuickNodeClient {
  private ethUrl: string;
  private solUrl: string;
  private enabled: boolean;

  constructor() {
    this.ethUrl = QUICKNODE_ETH_URL;
    this.solUrl = QUICKNODE_SOL_URL;
    this.enabled = !!(this.ethUrl || this.solUrl);
    if (!this.enabled) {
      console.log('[QuickNode] RPC URLs not configured - using fallback data');
    } else {
      console.log('[QuickNode] RPC configured - node services enabled');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async getEthBalance(walletAddress: string): Promise<{ wei: string; eth: number } | null> {
    if (!this.ethUrl) {
      return { wei: '0', eth: 0 };
    }

    try {
      const response = await fetch(this.ethUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getBalance',
          params: [walletAddress, 'latest'],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] ETH balance error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const wei = data.result || '0x0';
      const eth = parseInt(wei, 16) / 1e18;
      return { wei, eth };
    } catch (error) {
      console.error('[QuickNode] ETH balance error:', error);
      return null;
    }
  }

  async getSolBalance(walletAddress: string): Promise<{ lamports: number; sol: number } | null> {
    if (!this.solUrl) {
      return { lamports: 0, sol: 0 };
    }

    try {
      const response = await fetch(this.solUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getBalance',
          params: [walletAddress],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] SOL balance error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const lamports = data.result?.value || 0;
      return {
        lamports,
        sol: lamports / 1e9,
      };
    } catch (error) {
      console.error('[QuickNode] SOL balance error:', error);
      return null;
    }
  }

  async getSolanaPriorityFees(): Promise<QuickNodePriorityFee | null> {
    if (!this.solUrl) {
      return { low: 1000, medium: 10000, high: 100000, extreme: 1000000 };
    }

    try {
      const response = await fetch(this.solUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getRecentPrioritizationFees',
          params: [],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] Priority fees error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const fees = data.result || [];
      
      if (fees.length === 0) {
        return { low: 1000, medium: 10000, high: 100000, extreme: 1000000 };
      }

      const sortedFees = fees.map((f: any) => f.prioritizationFee).sort((a: number, b: number) => a - b);
      const len = sortedFees.length;
      
      return {
        low: sortedFees[Math.floor(len * 0.25)] || 1000,
        medium: sortedFees[Math.floor(len * 0.5)] || 10000,
        high: sortedFees[Math.floor(len * 0.75)] || 100000,
        extreme: sortedFees[Math.floor(len * 0.95)] || 1000000,
      };
    } catch (error) {
      console.error('[QuickNode] Priority fees error:', error);
      return null;
    }
  }

  async getRecentSolanaTransactions(walletAddress: string, limit: number = 20): Promise<QuickNodeSolanaTransaction[]> {
    if (!this.solUrl) {
      return [];
    }

    try {
      const response = await fetch(this.solUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSignaturesForAddress',
          params: [walletAddress, { limit }],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] Solana transactions error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result || []).map((tx: any) => ({
        signature: tx.signature,
        slot: tx.slot,
        blockTime: tx.blockTime,
        err: tx.err,
        memo: tx.memo,
      }));
    } catch (error) {
      console.error('[QuickNode] Solana transactions error:', error);
      return [];
    }
  }

  async getLatestBlockNumber(chain: 'eth' | 'sol' = 'eth'): Promise<number | null> {
    const url = chain === 'eth' ? this.ethUrl : this.solUrl;
    if (!url) {
      return null;
    }

    try {
      if (chain === 'eth') {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'eth_blockNumber',
            params: [],
          }),
        });

        if (!response.ok) return null;
        const data = await response.json() as any;
        return parseInt(data.result, 16);
      } else {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getSlot',
            params: [],
          }),
        });

        if (!response.ok) return null;
        const data = await response.json() as any;
        return data.result;
      }
    } catch (error) {
      console.error('[QuickNode] Block number error:', error);
      return null;
    }
  }

  async getSolanaTokenAccounts(walletAddress: string): Promise<Array<{
    mint: string;
    amount: string;
    decimals: number;
    uiAmount: number;
  }>> {
    if (!this.solUrl) {
      return [];
    }

    try {
      const response = await fetch(this.solUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getTokenAccountsByOwner',
          params: [
            walletAddress,
            { programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA' },
            { encoding: 'jsonParsed' },
          ],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] Token accounts error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result?.value || []).map((account: any) => {
        const info = account.account?.data?.parsed?.info;
        return {
          mint: info?.mint || '',
          amount: info?.tokenAmount?.amount || '0',
          decimals: info?.tokenAmount?.decimals || 0,
          uiAmount: info?.tokenAmount?.uiAmount || 0,
        };
      }).filter((t: any) => t.uiAmount > 0);
    } catch (error) {
      console.error('[QuickNode] Token accounts error:', error);
      return [];
    }
  }

  async getEthGasPrice(): Promise<{ wei: string; gwei: number } | null> {
    if (!this.ethUrl) {
      return { wei: '0', gwei: 0 };
    }

    try {
      const response = await fetch(this.ethUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_gasPrice',
          params: [],
        }),
      });

      if (!response.ok) {
        console.error('[QuickNode] Gas price error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const wei = data.result || '0x0';
      const gwei = parseInt(wei, 16) / 1e9;
      return { wei, gwei };
    } catch (error) {
      console.error('[QuickNode] Gas price error:', error);
      return null;
    }
  }

  async getTokenPrice(tokenSymbol: string): Promise<number | null> {
    const cacheKey = tokenSymbol.toUpperCase();
    const cached = priceCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < PRICE_CACHE_DURATION) {
      return cached.price;
    }

    try {
      const response = await fetch(`https://price.jup.ag/v6/price?ids=${tokenSymbol}`);
      if (!response.ok) {
        return null;
      }

      const data = await response.json() as any;
      const price = data.data?.[tokenSymbol]?.price || null;
      if (price) {
        priceCache.set(cacheKey, { price, timestamp: Date.now() });
      }
      return price;
    } catch (error) {
      console.error('[QuickNode] Token price error:', error);
      return null;
    }
  }

  async getMultipleTokenPrices(symbols: string[]): Promise<Map<string, number>> {
    const prices = new Map<string, number>();
    
    try {
      const ids = symbols.join(',');
      const response = await fetch(`https://price.jup.ag/v6/price?ids=${ids}`);
      if (!response.ok) {
        return prices;
      }

      const data = await response.json() as any;
      for (const symbol of symbols) {
        const price = data.data?.[symbol]?.price;
        if (price) {
          prices.set(symbol, price);
          priceCache.set(symbol.toUpperCase(), { price, timestamp: Date.now() });
        }
      }
    } catch (error) {
      console.error('[QuickNode] Multiple token prices error:', error);
    }
    return prices;
  }

  async getSolanaSlotInfo(): Promise<{
    slot: number;
    parent: number;
    root: number;
  } | null> {
    if (!this.solUrl) {
      return null;
    }

    try {
      const response = await fetch(this.solUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSlot',
          params: [{ commitment: 'finalized' }],
        }),
      });

      if (!response.ok) {
        return null;
      }

      const slotData = await response.json() as any;
      const slot = slotData.result;

      return {
        slot,
        parent: slot - 1,
        root: slot - 32,
      };
    } catch (error) {
      console.error('[QuickNode] Slot info error:', error);
      return null;
    }
  }

  async getTransactionDetails(txHash: string, chain: 'eth' | 'sol' = 'eth'): Promise<any | null> {
    const url = chain === 'eth' ? this.ethUrl : this.solUrl;
    if (!url) {
      return null;
    }

    try {
      if (chain === 'eth') {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'eth_getTransactionByHash',
            params: [txHash],
          }),
        });

        if (!response.ok) return null;
        const data = await response.json() as any;
        return data.result;
      } else {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getTransaction',
            params: [txHash, { encoding: 'jsonParsed', commitment: 'confirmed' }],
          }),
        });

        if (!response.ok) return null;
        const data = await response.json() as any;
        return data.result;
      }
    } catch (error) {
      console.error('[QuickNode] Transaction details error:', error);
      return null;
    }
  }
}

export const quicknodeClient = new QuickNodeClient();
