// Ported from the provided snippet to client-side TS

const RPC = "https://api.mainnet-beta.solana.com";
const JUP = "https://price.jup.ag/v6/price";

export interface TokenAccount {
  mint: string;
  amount: number;
  decimals: number;
  priceUsd?: number;
  valueUsd?: number;
}

export interface Portfolio {
  address: string;
  sol: number;
  solPriceUsd?: number;
  solValueUsd?: number;
  tokens: TokenAccount[];
  totalValueUsd?: number;
}

async function rpc(method: string, params: any[]) {
  const r = await fetch(RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params,
    }),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j.result;
}

async function getPrices(ids: string[]): Promise<Record<string, { price: number }>> {
  if (ids.length === 0) return {};
  
  // Jupiter API limit is usually 100 ids, batching might be needed for huge wallets but sticking to simple fetch for now
  const chunks = [];
  const chunkSize = 100;
  for (let i = 0; i < ids.length; i += chunkSize) {
    chunks.push(ids.slice(i, i + chunkSize));
  }

  let allPrices = {};

  for (const chunk of chunks) {
    try {
      const url = `${JUP}?ids=${encodeURIComponent(chunk.join(","))}`;
      const r = await fetch(url);
      const j = await r.json();
      if (j.data) {
        allPrices = { ...allPrices, ...j.data };
      }
    } catch (e) {
      console.error("Failed to fetch prices for chunk", chunk, e);
    }
  }
  
  return allPrices;
}

export async function getPortfolio(address: string): Promise<Portfolio> {
  const bal = await rpc("getBalance", [address]);
  const sol = (bal.value || 0) / 1e9;

  // Fetch SPL tokens
  const tok = await rpc("getTokenAccountsByOwner", [
    address,
    { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
    { encoding: "jsonParsed" },
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let tokens: any[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (tok.value || []).forEach((v: any) => {
    try {
      const info = v.account.data.parsed.info;
      const ta = info.tokenAmount;
      const amt = Number(ta.uiAmount || 0);
      if (amt > 0) {
        tokens.push({
          mint: info.mint,
          amount: amt,
          decimals: ta.decimals,
        });
      }
    } catch {}
  });

  // Price lookup via Jupiter
  const ids = ["SOL", ...tokens.map((t) => t.mint)];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prices: Record<string, any> = {};

  try {
    const r = await fetch(JUP + "?ids=" + encodeURIComponent(ids.join(",")));
    const j = await r.json();
    prices = j.data || {};
  } catch {
    prices = {};
  }

  const solPrice = prices.SOL?.price || 0;
  const solValue = sol * solPrice;
  let total = solValue;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tokens = tokens.map((t: any) => {
    const p = prices[t.mint]?.price || 0;
    const v = t.amount * p;
    total += v;
    // Map to interface expected by UI (priceUsd, valueUsd)
    return { 
      ...t, 
      priceUsd: p, 
      valueUsd: v 
    };
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tokens.sort((a: any, b: any) => (b.valueUsd || 0) - (a.valueUsd || 0));

  return {
    address,
    sol,
    solPriceUsd: solPrice,
    solValueUsd: solValue,
    totalValueUsd: total,
    tokens,
  };
}

export async function trendingTokens() {
  const ids = ["SOL", "JUP", "BONK", "WIF", "RAY"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prices: Record<string, any> = {};

  try {
    const r = await fetch(JUP + "?ids=" + encodeURIComponent(ids.join(",")));
    const j = await r.json();
    prices = j.data || {};
  } catch {
    prices = {};
  }

  return ids.map((id) => ({
    id,
    price: prices[id]?.price || 0,
  }));
}

// --- WHALE & FEED ENGINE ---

export interface WhaleStats {
  wallet: string;
  txs: number;
  lastSlot: number;
  activityScore: number;
  rank?: number;
}

export interface FeedItem {
  signer: string;
  sig: string;
  slot: number;
}

/* --------------------------- BLOCK SCANNERS --------------------------- */

async function scanRecentBlocks(slots = 20): Promise<WhaleStats[]> {
  const slot = await rpc("getSlot", []);
  const start = slot - slots;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stats: Record<string, any> = {};

  for (let s = slot; s >= start; s--) {
    let block;
    try {
      block = await rpc("getBlock", [s, { maxSupportedTransactionVersion: 0 }]);
    } catch {
      continue;
    }

    if (!block || !block.transactions) continue;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const tx of block.transactions) {
      try {
        const signer = tx.transaction.message.accountKeys[0];
        if (!stats[signer]) stats[signer] = { txs: 0, lastSlot: s };
        stats[signer].txs++;
        stats[signer].lastSlot = s;
      } catch {}
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return Object.entries(stats).map(([wallet, v]: any) => ({
    wallet,
    txs: v.txs,
    lastSlot: v.lastSlot,
    activityScore: v.txs,
  }));
}

/* --------------------------- WHALE LEADERBOARD --------------------------- */

export async function getWhaleLeaderboard(): Promise<WhaleStats[]> {
  const list = await scanRecentBlocks(25);
  list.sort((a, b) => b.activityScore - a.activityScore);
  return list.slice(0, 20).map((w, i) => ({ ...w, rank: i + 1 }));
}

/* --------------------------- TRENDING WALLETS --------------------------- */

export async function trendingWallets() {
  const list = await scanRecentBlocks(25);
  list.sort((a, b) => b.lastSlot - a.lastSlot);
  return list.slice(0, 20);
}

/* --------------------------- MEME ENGINE --------------------------- */

export interface MemeToken {
  id: string;
  price: number;
  score: number;
}

export async function getMemeTrends(): Promise<MemeToken[]> {
  const ids = ["BONK", "WIF"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prices: Record<string, any> = {};

  try {
    const r = await fetch(JUP + "?ids=" + ids.join(","));
    const j = await r.json();
    prices = j.data || {};
  } catch {}

  return ids.map((id) => ({
    id,
    price: prices[id]?.price || 0,
    score: Math.random() * 100,
  }));
}

/* --------------------------- REAL-TIME FEED --------------------------- */

export async function getRealtimeFeed(): Promise<FeedItem[]> {
  const slot = await rpc("getSlot", []);
  let block;

  try {
    block = await rpc("getBlock", [slot, { maxSupportedTransactionVersion: 0 }]);
  } catch {
    return [];
  }

  if (!block || !block.transactions) return [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return block.transactions
    .map((tx: any) => ({
      signer: tx.transaction.message.accountKeys[0],
      sig: tx.transaction.signatures[0],
      slot,
    }))
    .slice(0, 40);
}

// --- WHALE ALERTS ---

export interface WhaleAlert {
  wallet: string;
  activityScore: number;
  message: string;
  level: "CRITICAL" | "HIGH";
}

export async function getWhaleAlerts(): Promise<WhaleAlert[]> {
  const whales = await getWhaleLeaderboard();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return whales
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((w: any) => w.activityScore >= 4) // high activity
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((w: any) => ({
      wallet: w.wallet,
      activityScore: w.activityScore,
      message: `High activity detected: ${w.wallet}`,
      level: w.activityScore >= 8 ? "CRITICAL" : "HIGH"
    }));
}

// --- COPY TRADE ENGINE ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function evaluateCopyTrade(whale: any, settings: any) {
  const result = {
    wallet: whale.wallet,
    txs: whale.txs,
    activityScore: whale.activityScore,
    follow: false,
    reason: "",
    sizeUsd: 0,
    strategy: settings.name || "Copy Trade",
  };

  // Require minimum activity score
  if (whale.activityScore < settings.minActivity) {
    result.reason = "Low activity";
    return result;
  }

  // Position sizing
  let size = settings.portfolioUsd * (settings.percentPerTrade / 100);
  if (size > settings.maxTradeUsd) size = settings.maxTradeUsd;

  result.sizeUsd = size;
  result.follow = true;
  result.reason = "PASS";

  return result;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tradeQueue: any[] = [];

export interface CopySignal {
  follow: boolean;
  wallet: string;
  reason: string;
  sizeUsd: number;
  strategy: string;
  id?: string;
  status?: string;
  createdAt?: number;
}

export async function generateCopySignals(): Promise<{ signals: CopySignal[], queue: CopySignal[] }> {
  const whales = await getWhaleLeaderboard();
  
  const settings = {
    name: "Aggressive Whale Mirror",
    portfolioUsd: 1000,
    percentPerTrade: 10,
    maxTradeUsd: 300,
    minActivity: 5, // Higher threshold for demo
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const signals: any[] = [];

  for (const w of whales.slice(0, 10)) {
    const r = evaluateCopyTrade(w, settings);
    if (r.follow) {
      tradeQueue.push({
        ...r,
        id: "T" + Math.random().toString(36).slice(2, 9),
        status: "READY",
        createdAt: Date.now(),
      });
    }
    signals.push(r);
  }
  
  return { settings, signals, queue: tradeQueue.slice(-20) };
}

export function generateCSV(data: Portfolio) {
  const rows = ["type,mint,amount,decimals,price_usd,value_usd"];
  rows.push(`SOL,SOL,${data.sol},9,${data.solPriceUsd || 0},${data.solValueUsd || 0}`);
  data.tokens.forEach((t) => {
    rows.push(`TOKEN,${t.mint},${t.amount},${t.decimals},${t.priceUsd || 0},${t.valueUsd || 0}`);
  });
  return rows.join("\n");
}

export function downloadCSV(data: Portfolio) {
  const csvContent = generateCSV(data);
  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `portfolio-${data.address.slice(0, 8)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
