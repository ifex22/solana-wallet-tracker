import { Keypair } from "@solana/web3.js";
import { ethers } from "ethers";
import crypto from "crypto";
import { storage } from "../storage";
import type { InsertGeneratedWallet, InsertWalletBatch } from "@shared/schema";

const ENCRYPTION_KEY = process.env.WALLET_ENCRYPTION_KEY || crypto.randomBytes(32).toString("hex");
const ALGORITHM = "aes-256-gcm";

export interface GeneratedWalletData {
  publicKey: string;
  privateKey: string;
  chain: "solana" | "ethereum";
}

export interface BatchProgress {
  batchId: string;
  status: string;
  requestedCount: number;
  completedCount: number;
  failedCount: number;
  percentage: number;
}

// Quota limits per user role (wallets per day)
export const DAILY_QUOTAS = {
  free: 100,
  pro: 10000,
  lifetime: 100000,
  admin: 1000000,
};

function encrypt(text: string): { encrypted: string; iv: string } {
  const iv = crypto.randomBytes(16);
  const key = Buffer.from(ENCRYPTION_KEY.slice(0, 64), "hex");
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  
  return {
    encrypted: encrypted + ":" + authTag,
    iv: iv.toString("hex"),
  };
}

function decrypt(encryptedData: string, ivHex: string): string {
  const [encrypted, authTag] = encryptedData.split(":");
  const iv = Buffer.from(ivHex, "hex");
  const key = Buffer.from(ENCRYPTION_KEY.slice(0, 64), "hex");
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  
  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  
  return decrypted;
}

function generateSolanaWallet(): GeneratedWalletData {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toBase58(),
    privateKey: Buffer.from(keypair.secretKey).toString("hex"),
    chain: "solana",
  };
}

function generateEthereumWallet(): GeneratedWalletData {
  const wallet = ethers.Wallet.createRandom();
  return {
    publicKey: wallet.address,
    privateKey: wallet.privateKey,
    chain: "ethereum",
  };
}

export class WalletGeneratorEngine {
  private activeBatches = new Map<string, boolean>();

  async checkQuota(userId: string, userRole: string, requestedCount: number): Promise<{ allowed: boolean; remaining: number; limit: number }> {
    const limit = DAILY_QUOTAS[userRole as keyof typeof DAILY_QUOTAS] || DAILY_QUOTAS.free;
    const today = new Date().toISOString().split("T")[0];
    
    const quota = await storage.getDailyQuota(userId, today);
    const used = quota?.walletsGenerated || 0;
    const remaining = limit - used;
    
    return {
      allowed: requestedCount <= remaining,
      remaining,
      limit,
    };
  }

  async createBatch(
    userId: string,
    chain: "solana" | "ethereum",
    count: number
  ): Promise<string> {
    const batchData: InsertWalletBatch = {
      userId,
      chain,
      requestedCount: count,
      completedCount: 0,
      failedCount: 0,
      status: "pending",
    };

    const batch = await storage.createWalletBatch(batchData);
    
    // Start processing in background
    this.processBatch(batch.id, userId, chain, count);
    
    return batch.id;
  }

  private async processBatch(
    batchId: string,
    userId: string,
    chain: "solana" | "ethereum",
    count: number
  ): Promise<void> {
    if (this.activeBatches.get(batchId)) {
      return;
    }

    this.activeBatches.set(batchId, true);
    await storage.updateBatchStatus(batchId, "processing");

    const CHUNK_SIZE = 100; // Process 100 wallets at a time
    let completedCount = 0;
    let failedCount = 0;
    const today = new Date().toISOString().split("T")[0];

    try {
      for (let i = 0; i < count; i += CHUNK_SIZE) {
        const chunkSize = Math.min(CHUNK_SIZE, count - i);
        const wallets: InsertGeneratedWallet[] = [];

        for (let j = 0; j < chunkSize; j++) {
          try {
            const walletData = chain === "solana" 
              ? generateSolanaWallet() 
              : generateEthereumWallet();

            const { encrypted, iv } = encrypt(walletData.privateKey);

            wallets.push({
              batchId,
              userId,
              chain,
              publicKey: walletData.publicKey,
              encryptedSecret: encrypted,
              encryptionIv: iv,
            });

            completedCount++;
          } catch (error) {
            failedCount++;
            console.error(`Failed to generate wallet:`, error);
          }
        }

        // Bulk insert wallets
        if (wallets.length > 0) {
          await storage.bulkInsertWallets(wallets);
        }

        // Update batch progress
        await storage.updateBatchProgress(batchId, completedCount, failedCount);

        // Update daily quota
        await storage.updateDailyQuota(userId, today, wallets.length);

        // Small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      await storage.updateBatchStatus(batchId, "completed");
    } catch (error) {
      console.error(`Batch ${batchId} failed:`, error);
      await storage.updateBatchStatus(batchId, "failed");
    } finally {
      this.activeBatches.delete(batchId);
    }
  }

  async getBatchProgress(batchId: string): Promise<BatchProgress | null> {
    const batch = await storage.getWalletBatch(batchId);
    if (!batch) return null;

    return {
      batchId: batch.id,
      status: batch.status,
      requestedCount: batch.requestedCount,
      completedCount: batch.completedCount,
      failedCount: batch.failedCount,
      percentage: Math.round((batch.completedCount / batch.requestedCount) * 100),
    };
  }

  async exportBatch(batchId: string, userId: string, format: "json" | "csv" = "json"): Promise<string> {
    const wallets = await storage.getWalletsByBatch(batchId);
    
    if (wallets.length === 0) {
      throw new Error("No wallets found in batch");
    }

    // Verify user owns the batch
    if (wallets[0].userId !== userId) {
      throw new Error("Unauthorized access to batch");
    }

    const decryptedWallets = wallets.map(w => ({
      publicKey: w.publicKey,
      privateKey: decrypt(w.encryptedSecret, w.encryptionIv),
      chain: w.chain,
      createdAt: w.createdAt,
    }));

    // Mark as exported
    await storage.markWalletsExported(batchId);

    if (format === "csv") {
      const header = "public_key,private_key,chain,created_at\n";
      const rows = decryptedWallets.map(w => 
        `${w.publicKey},${w.privateKey},${w.chain},${w.createdAt.toISOString()}`
      ).join("\n");
      return header + rows;
    }

    return JSON.stringify(decryptedWallets, null, 2);
  }

  async getUserBatches(userId: string, limit = 20): Promise<any[]> {
    return storage.getUserWalletBatches(userId, limit);
  }

  async getStats(userId: string): Promise<{
    totalGenerated: number;
    todayGenerated: number;
    activeBatches: number;
    completedBatches: number;
  }> {
    const today = new Date().toISOString().split("T")[0];
    const quota = await storage.getDailyQuota(userId, today);
    const batches = await storage.getUserWalletBatches(userId, 100);
    
    const totalGenerated = batches.reduce((sum, b) => sum + b.completedCount, 0);
    const activeBatches = batches.filter(b => b.status === "processing").length;
    const completedBatches = batches.filter(b => b.status === "completed").length;

    return {
      totalGenerated,
      todayGenerated: quota?.walletsGenerated || 0,
      activeBatches,
      completedBatches,
    };
  }
}

export const walletGenerator = new WalletGeneratorEngine();
