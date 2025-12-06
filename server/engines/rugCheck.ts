import { storage } from "../storage";
import type { InsertRugCheckCache } from "@shared/schema";

export interface RugCheckResult {
  isHoneypot: boolean;
  lpLocked: boolean;
  buyTax: number;
  sellTax: number;
  ownershipRenounced: boolean;
  devWalletPercent: number;
  safetyScore: number;
  isSafe: boolean;
  warnings: string[];
}

// Simulated rug check - in production, integrate with Honeypot.is, GoPlus, etc.
export async function performRugCheck(tokenAddress: string, chain: string): Promise<RugCheckResult> {
  // Check cache first
  const cached = await storage.getRugCheckCache(tokenAddress, chain);
  
  if (cached) {
    const age = Date.now() - cached.cachedAt.getTime();
    if (age < 5 * 60 * 1000) { // Cache valid for 5 minutes
      return {
        isHoneypot: cached.isHoneypot,
        lpLocked: cached.lpLocked,
        buyTax: cached.buyTax || 0,
        sellTax: cached.sellTax || 0,
        ownershipRenounced: cached.ownershipRenounced || false,
        devWalletPercent: cached.devWalletPercent || 0,
        safetyScore: cached.safetyScore,
        isSafe: cached.safetyScore >= 70,
        warnings: generateWarnings(cached),
      };
    }
  }

  // Simulate API call to rug check services
  const result = await simulateRugCheckAPI(tokenAddress, chain);

  // Cache the result
  const cacheData: InsertRugCheckCache = {
    tokenAddress,
    chain,
    isHoneypot: result.isHoneypot,
    lpLocked: result.lpLocked,
    buyTax: result.buyTax,
    sellTax: result.sellTax,
    ownershipRenounced: result.ownershipRenounced,
    devWalletPercent: result.devWalletPercent,
    safetyScore: result.safetyScore,
    metadata: { checkedAt: new Date().toISOString() },
  };

  await storage.setRugCheckCache(cacheData);

  return result;
}

async function simulateRugCheckAPI(tokenAddress: string, chain: string): Promise<RugCheckResult> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 100));

  // Generate realistic-looking rug check results
  const random = Math.random();
  
  const isHoneypot = random < 0.05; // 5% chance
  const lpLocked = random > 0.3; // 70% chance
  const buyTax = Math.random() * 10; // 0-10%
  const sellTax = Math.random() * 15; // 0-15%
  const ownershipRenounced = random > 0.4; // 60% chance
  const devWalletPercent = Math.random() * 30; // 0-30%

  // Calculate safety score
  let safetyScore = 100;
  if (isHoneypot) safetyScore -= 100;
  if (!lpLocked) safetyScore -= 30;
  if (buyTax > 5) safetyScore -= (buyTax - 5) * 5;
  if (sellTax > 5) safetyScore -= (sellTax - 5) * 5;
  if (!ownershipRenounced) safetyScore -= 20;
  if (devWalletPercent > 10) safetyScore -= (devWalletPercent - 10) * 2;

  safetyScore = Math.max(0, Math.min(100, safetyScore));

  const warnings: string[] = [];
  if (isHoneypot) warnings.push("HONEYPOT DETECTED - DO NOT BUY");
  if (!lpLocked) warnings.push("Liquidity not locked");
  if (buyTax > 10) warnings.push(`High buy tax: ${buyTax.toFixed(1)}%`);
  if (sellTax > 10) warnings.push(`High sell tax: ${sellTax.toFixed(1)}%`);
  if (!ownershipRenounced) warnings.push("Ownership not renounced");
  if (devWalletPercent > 15) warnings.push(`High dev wallet: ${devWalletPercent.toFixed(1)}%`);

  return {
    isHoneypot,
    lpLocked,
    buyTax,
    sellTax,
    ownershipRenounced,
    devWalletPercent,
    safetyScore,
    isSafe: safetyScore >= 70,
    warnings,
  };
}

function generateWarnings(cached: any): string[] {
  const warnings: string[] = [];
  if (cached.isHoneypot) warnings.push("HONEYPOT DETECTED - DO NOT BUY");
  if (!cached.lpLocked) warnings.push("Liquidity not locked");
  if (cached.buyTax && cached.buyTax > 10) warnings.push(`High buy tax: ${cached.buyTax.toFixed(1)}%`);
  if (cached.sellTax && cached.sellTax > 10) warnings.push(`High sell tax: ${cached.sellTax.toFixed(1)}%`);
  if (!cached.ownershipRenounced) warnings.push("Ownership not renounced");
  if (cached.devWalletPercent && cached.devWalletPercent > 15) warnings.push(`High dev wallet: ${cached.devWalletPercent.toFixed(1)}%`);
  return warnings;
}

// In production, integrate with:
// - GoPlus Security API: https://gopluslabs.io/
// - Honeypot.is API
// - RugDoc
// - Token Sniffer
