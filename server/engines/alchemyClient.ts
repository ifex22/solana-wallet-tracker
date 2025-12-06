const ALCHEMY_API_KEY = process.env.ALCHEMY_API_KEY || '';
const ALCHEMY_ETH_URL = `https://eth-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;
const ALCHEMY_SOL_URL = `https://solana-mainnet.g.alchemy.com/v2/${ALCHEMY_API_KEY}`;

export interface AlchemyTokenBalance {
  contractAddress: string;
  tokenBalance: string;
  name?: string;
  symbol?: string;
  decimals?: number;
  logo?: string;
}

export interface AlchemyNFT {
  contract: {
    address: string;
    name?: string;
    symbol?: string;
    tokenType: string;
  };
  tokenId: string;
  tokenType: string;
  title?: string;
  description?: string;
  tokenUri?: {
    gateway: string;
    raw: string;
  };
  media: Array<{
    gateway: string;
    thumbnail?: string;
    raw: string;
    format?: string;
  }>;
  balance?: string;
}

export interface AlchemyTransaction {
  hash: string;
  blockNumber: string;
  from: string;
  to: string | null;
  value: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  gas: string;
  input: string;
  nonce: string;
  asset: string;
  category: string;
  rawContract?: {
    value: string;
    address?: string;
    decimal?: string;
  };
}

export interface AlchemyAssetTransfer {
  blockNum: string;
  hash: string;
  from: string;
  to: string;
  value: number;
  erc721TokenId?: string;
  erc1155Metadata?: any;
  asset: string;
  category: 'external' | 'internal' | 'erc20' | 'erc721' | 'erc1155' | 'specialnft';
  rawContract: {
    value: string;
    address?: string;
    decimal?: string;
  };
}

export interface AlchemyTokenMetadata {
  name: string;
  symbol: string;
  decimals: number;
  logo?: string;
}

export interface AlchemySolanaBalance {
  lamports: number;
  sol: number;
}

export interface AlchemySolanaTokenBalance {
  mint: string;
  amount: string;
  decimals: number;
  uiAmount: number;
}

const tokenMetadataCache = new Map<string, AlchemyTokenMetadata>();
const CACHE_DURATION = 300000; // 5 minutes

export class AlchemyClient {
  private apiKey: string;
  private enabled: boolean;

  constructor() {
    this.apiKey = ALCHEMY_API_KEY;
    this.enabled = !!this.apiKey;
    if (!this.enabled) {
      console.log('[Alchemy] API key not configured - using fallback data');
    } else {
      console.log('[Alchemy] API key configured - Ethereum/Solana data enabled');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async getEthBalance(walletAddress: string): Promise<{ wei: string; eth: number } | null> {
    if (!this.enabled) {
      return { wei: '0', eth: 0 };
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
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
        console.error('[Alchemy] ETH balance error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const wei = data.result || '0x0';
      const eth = parseInt(wei, 16) / 1e18;
      return { wei, eth };
    } catch (error) {
      console.error('[Alchemy] ETH balance error:', error);
      return null;
    }
  }

  async getTokenBalances(walletAddress: string): Promise<AlchemyTokenBalance[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'alchemy_getTokenBalances',
          params: [walletAddress, 'erc20'],
        }),
      });

      if (!response.ok) {
        console.error('[Alchemy] Token balances error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      const balances = data.result?.tokenBalances || [];

      const enrichedBalances: AlchemyTokenBalance[] = [];
      for (const balance of balances.slice(0, 50)) {
        if (balance.tokenBalance === '0x0' || balance.tokenBalance === '0x') continue;
        
        const metadata = await this.getTokenMetadata(balance.contractAddress);
        enrichedBalances.push({
          contractAddress: balance.contractAddress,
          tokenBalance: balance.tokenBalance,
          name: metadata?.name,
          symbol: metadata?.symbol,
          decimals: metadata?.decimals,
          logo: metadata?.logo,
        });
      }

      return enrichedBalances;
    } catch (error) {
      console.error('[Alchemy] Token balances error:', error);
      return [];
    }
  }

  async getTokenMetadata(contractAddress: string): Promise<AlchemyTokenMetadata | null> {
    if (tokenMetadataCache.has(contractAddress)) {
      return tokenMetadataCache.get(contractAddress)!;
    }

    if (!this.enabled) {
      return null;
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'alchemy_getTokenMetadata',
          params: [contractAddress],
        }),
      });

      if (!response.ok) {
        console.error('[Alchemy] Token metadata error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      if (data.result) {
        const metadata: AlchemyTokenMetadata = {
          name: data.result.name || 'Unknown',
          symbol: data.result.symbol || 'UNKNOWN',
          decimals: data.result.decimals || 18,
          logo: data.result.logo,
        };
        tokenMetadataCache.set(contractAddress, metadata);
        return metadata;
      }
    } catch (error) {
      console.error('[Alchemy] Token metadata error:', error);
    }
    return null;
  }

  async getNFTs(walletAddress: string): Promise<AlchemyNFT[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const response = await fetch(
        `${ALCHEMY_ETH_URL.replace('/v2/', '/nft/v3/')}/getNFTsForOwner?owner=${walletAddress}&withMetadata=true&pageSize=50`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) {
        console.error('[Alchemy] NFTs error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.ownedNfts || []).map((nft: any) => ({
        contract: {
          address: nft.contract?.address || '',
          name: nft.contract?.name,
          symbol: nft.contract?.symbol,
          tokenType: nft.contract?.tokenType || 'ERC721',
        },
        tokenId: nft.tokenId,
        tokenType: nft.tokenType || 'ERC721',
        title: nft.title || nft.name,
        description: nft.description,
        tokenUri: nft.tokenUri,
        media: nft.media || [],
        balance: nft.balance,
      }));
    } catch (error) {
      console.error('[Alchemy] NFTs error:', error);
      return [];
    }
  }

  async getAssetTransfers(
    walletAddress: string,
    direction: 'from' | 'to' = 'from',
    categories: string[] = ['external', 'erc20']
  ): Promise<AlchemyAssetTransfer[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const params: any = {
        category: categories,
        withMetadata: true,
        maxCount: '0x64', // 100
        order: 'desc',
      };

      if (direction === 'from') {
        params.fromAddress = walletAddress;
      } else {
        params.toAddress = walletAddress;
      }

      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'alchemy_getAssetTransfers',
          params: [params],
        }),
      });

      if (!response.ok) {
        console.error('[Alchemy] Asset transfers error:', response.status);
        return [];
      }

      const data = await response.json() as any;
      return (data.result?.transfers || []).map((transfer: any) => ({
        blockNum: transfer.blockNum,
        hash: transfer.hash,
        from: transfer.from,
        to: transfer.to,
        value: transfer.value || 0,
        erc721TokenId: transfer.erc721TokenId,
        erc1155Metadata: transfer.erc1155Metadata,
        asset: transfer.asset || 'ETH',
        category: transfer.category,
        rawContract: transfer.rawContract || {},
      }));
    } catch (error) {
      console.error('[Alchemy] Asset transfers error:', error);
      return [];
    }
  }

  async getSolanaBalance(walletAddress: string): Promise<AlchemySolanaBalance | null> {
    if (!this.enabled) {
      return { lamports: 0, sol: 0 };
    }

    try {
      const response = await fetch(ALCHEMY_SOL_URL, {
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
        console.error('[Alchemy] Solana balance error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      const lamports = data.result?.value || 0;
      return {
        lamports,
        sol: lamports / 1e9,
      };
    } catch (error) {
      console.error('[Alchemy] Solana balance error:', error);
      return null;
    }
  }

  async getSolanaTokenBalances(walletAddress: string): Promise<AlchemySolanaTokenBalance[]> {
    if (!this.enabled) {
      return [];
    }

    try {
      const response = await fetch(ALCHEMY_SOL_URL, {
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
        console.error('[Alchemy] Solana token balances error:', response.status);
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
      }).filter((t: AlchemySolanaTokenBalance) => t.uiAmount > 0);
    } catch (error) {
      console.error('[Alchemy] Solana token balances error:', error);
      return [];
    }
  }

  async getLatestBlock(): Promise<number | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_blockNumber',
          params: [],
        }),
      });

      if (!response.ok) {
        console.error('[Alchemy] Block number error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      return parseInt(data.result, 16);
    } catch (error) {
      console.error('[Alchemy] Block number error:', error);
      return null;
    }
  }

  async getTransactionReceipt(txHash: string): Promise<any | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getTransactionReceipt',
          params: [txHash],
        }),
      });

      if (!response.ok) {
        console.error('[Alchemy] Transaction receipt error:', response.status);
        return null;
      }

      const data = await response.json() as any;
      return data.result;
    } catch (error) {
      console.error('[Alchemy] Transaction receipt error:', error);
      return null;
    }
  }

  async isContractAddress(address: string): Promise<boolean> {
    if (!this.enabled) {
      return false;
    }

    try {
      const response = await fetch(ALCHEMY_ETH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getCode',
          params: [address, 'latest'],
        }),
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json() as any;
      return data.result && data.result !== '0x';
    } catch (error) {
      return false;
    }
  }

  async getFloorPrice(contractAddress: string): Promise<{ floorPrice: number; priceCurrency: string } | null> {
    if (!this.enabled) {
      return null;
    }

    try {
      const response = await fetch(
        `${ALCHEMY_ETH_URL.replace('/v2/', '/nft/v3/')}/getFloorPrice?contractAddress=${contractAddress}`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) {
        return null;
      }

      const data = await response.json() as any;
      const openSea = data.openSea;
      if (openSea && openSea.floorPrice) {
        return {
          floorPrice: openSea.floorPrice,
          priceCurrency: openSea.priceCurrency || 'ETH',
        };
      }
    } catch (error) {
      console.error('[Alchemy] Floor price error:', error);
    }
    return null;
  }
}

export const alchemyClient = new AlchemyClient();
