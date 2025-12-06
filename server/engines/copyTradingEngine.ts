import { Connection, PublicKey } from "@solana/web3.js";
import { storage } from "../storage";
import { performRugCheck } from "./rugCheck";
import { sniperEngine } from "./sniperEngine";
import type { InsertTradeLog, CopyTradeConfig } from "@shared/schema";

export interface WalletActivity {
  walletAddress: string;
  token: string;
  action: "buy" | "sell";
  amount: number;
  timestamp: Date;
}

export class CopyTradingEngine {
  private activeUsers = new Set<string>();
  private solanaConnection: Connection;
  private tradeCounters = new Map<string, number>(); // userId -> daily trade count

  constructor() {
    const endpoint = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
    this.solanaConnection = new Connection(endpoint, "confirmed");
  }

  async startCopyTrading(userId: string) {
    if (this.activeUsers.has(userId)) {
      throw new Error("Copy trading already running");
    }

    const config = await storage.getCopyTradeConfig(userId);
    if (!config || !config.enabled || config.wallets.length === 0) {
      throw new Error("Copy trading not configured or no wallets added");
    }

    this.activeUsers.add(userId);
    this.tradeCounters.set(userId, 0);
    
    // In production, this would:
    // 1. Subscribe to wallet activities via WebSocket
    // 2. Monitor transactions from tracked wallets
    // 3. Execute copy trades when conditions are met
    
    return { status: "started", userId, watchedWallets: config.wallets.length };
  }

  async stopCopyTrading(userId: string) {
    this.activeUsers.delete(userId);
    this.tradeCounters.delete(userId);
    return { status: "stopped", userId };
  }

  async processCopyTrade(
    userId: string,
    activity: WalletActivity,
    config: CopyTradeConfig
  ): Promise<boolean> {
    try {
      // Check daily trade limit
      const dailyCount = this.tradeCounters.get(userId) || 0;
      if (dailyCount >= config.maxTradesPerDay) {
        console.log(`User ${userId} reached daily trade limit`);
        return false;
      }

      // Skip if configured to copy only new launches
      if (config.copyNewLaunchesOnly) {
        // In production, check if token was launched in last X hours
        const isNewLaunch = await this.isNewTokenLaunch(activity.token);
        if (!isNewLaunch) {
          console.log(`Skipping non-new token: ${activity.token}`);
          return false;
        }
      }

      // Perform rug check if configured
      if (config.skipHighRisk && activity.action === "buy") {
        const rugCheck = await performRugCheck(activity.token, "solana");
        if (!rugCheck.isSafe) {
          console.log(`Skipping high-risk token: ${activity.token}`);
          
          // Log skipped trade
          const tradeLog: InsertTradeLog = {
            userId,
            type: "copy-trade",
            action: activity.action,
            token: activity.token,
            chain: "solana",
            amount: 0,
            status: "failed",
            error: `Skipped: ${rugCheck.warnings.join(", ")}`,
            metadata: { walletCopied: activity.walletAddress },
          };
          await storage.createTradeLog(tradeLog);
          
          return false;
        }
      }

      // Calculate trade amount based on allocation percentage
      const tradeAmount = (config.allocationPercent / 100) * 1.0; // Assume 1 SOL base allocation

      // Execute the copy trade using sniper engine
      const sniperConfig = await storage.getSniperConfig(userId);
      if (!sniperConfig) {
        throw new Error("Sniper config not found");
      }

      // Override amount with copy trade allocation
      const modifiedConfig = { ...sniperConfig, amountSol: tradeAmount };
      
      const result = await sniperEngine.executeTrade(
        userId,
        activity.token,
        "solana",
        activity.action,
        modifiedConfig
      );

      if (result.status === "success") {
        // Increment daily counter
        this.tradeCounters.set(userId, dailyCount + 1);
        
        // Update trade log to mark as copy trade
        console.log(`Copy trade executed for user ${userId}: ${activity.action} ${activity.token}`);
        return true;
      }

      return false;

    } catch (error: any) {
      console.error(`Copy trade failed for user ${userId}:`, error.message);
      
      // Log failed copy trade
      const tradeLog: InsertTradeLog = {
        userId,
        type: "copy-trade",
        action: activity.action,
        token: activity.token,
        chain: "solana",
        amount: 0,
        status: "failed",
        error: error.message,
        metadata: { walletCopied: activity.walletAddress },
      };
      await storage.createTradeLog(tradeLog);
      
      return false;
    }
  }

  private async isNewTokenLaunch(tokenAddress: string): Promise<boolean> {
    // In production, check token creation timestamp via Solana RPC
    // For now, simulate with random chance
    return Math.random() > 0.7; // 30% chance it's a new launch
  }

  async monitorWallet(walletAddress: string): Promise<WalletActivity[]> {
    // In production, fetch recent transactions from the wallet
    // and parse for DEX swaps (Raydium, Orca, Jupiter)
    
    // Simulated wallet activity
    return [];
  }

  getActiveUsers(): string[] {
    return Array.from(this.activeUsers);
  }

  isRunning(userId: string): boolean {
    return this.activeUsers.has(userId);
  }

  getDailyTradeCount(userId: string): number {
    return this.tradeCounters.get(userId) || 0;
  }

  resetDailyCounters() {
    // Call this daily via cron job
    this.tradeCounters.clear();
  }
}

export const copyTradingEngine = new CopyTradingEngine();

// In production:
// - WebSocket subscriptions to monitored wallet addresses
// - Parse DEX swap transactions (Raydium, Orca, Jupiter)
// - Real-time execution with minimal latency
// - Smart position sizing based on user's portfolio
