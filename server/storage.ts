import { 
  users, sniperConfigs, copyTradeConfigs, tradeLogs, watchedWallets, rugCheckCache,
  walletBatches, generatedWallets, dailyQuotas, adminSettings, planFeatures, planFeatureAssignments,
  type User, type InsertUser,
  type SniperConfig, type InsertSniperConfig,
  type CopyTradeConfig, type InsertCopyTradeConfig,
  type TradeLog, type InsertTradeLog,
  type WatchedWallet, type InsertWatchedWallet,
  type RugCheckCache, type InsertRugCheckCache,
  type WalletBatch, type InsertWalletBatch,
  type GeneratedWallet, type InsertGeneratedWallet,
  type DailyQuota,
  type AdminSetting,
  type PlanFeature, type InsertPlanFeature,
  type PlanFeatureAssignment, type InsertPlanFeatureAssignment
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserSubscription(id: string, role: string, expiry?: Date): Promise<void>;
  
  // Sniper configs
  getSniperConfig(userId: string): Promise<SniperConfig | undefined>;
  upsertSniperConfig(config: InsertSniperConfig): Promise<SniperConfig>;
  
  // Copy trade configs
  getCopyTradeConfig(userId: string): Promise<CopyTradeConfig | undefined>;
  upsertCopyTradeConfig(config: InsertCopyTradeConfig): Promise<CopyTradeConfig>;
  
  // Trade logs
  createTradeLog(log: InsertTradeLog): Promise<TradeLog>;
  getTradeLogsByUser(userId: string, limit?: number): Promise<TradeLog[]>;
  
  // Watched wallets
  getWatchedWallets(userId: string): Promise<WatchedWallet[]>;
  addWatchedWallet(wallet: InsertWatchedWallet): Promise<WatchedWallet>;
  removeWatchedWallet(id: string): Promise<void>;
  
  // Rug check cache
  getRugCheckCache(tokenAddress: string, chain: string): Promise<RugCheckCache | undefined>;
  setRugCheckCache(cache: InsertRugCheckCache): Promise<RugCheckCache>;

  // Wallet generation
  createWalletBatch(batch: InsertWalletBatch): Promise<WalletBatch>;
  getWalletBatch(id: string): Promise<WalletBatch | undefined>;
  updateBatchStatus(id: string, status: string): Promise<void>;
  updateBatchProgress(id: string, completed: number, failed: number): Promise<void>;
  getUserWalletBatches(userId: string, limit?: number): Promise<WalletBatch[]>;
  bulkInsertWallets(wallets: InsertGeneratedWallet[]): Promise<void>;
  getWalletsByBatch(batchId: string): Promise<GeneratedWallet[]>;
  markWalletsExported(batchId: string): Promise<void>;
  getDailyQuota(userId: string, date: string): Promise<DailyQuota | undefined>;
  updateDailyQuota(userId: string, date: string, count: number): Promise<void>;
  
  // Admin
  getAllUsers(): Promise<User[]>;
  getAdminStats(): Promise<{ totalUsers: number; proUsers: number; agencyUsers: number; totalTrades: number; totalWallets: number; activeToday: number }>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<void>;
  
  // Admin Settings
  getAdminSetting(key: string): Promise<string | undefined>;
  setAdminSetting(key: string, value: string): Promise<AdminSetting>;
  getAllAdminSettings(): Promise<Record<string, string>>;
  
  // Plan Features
  getAllPlanFeatures(): Promise<PlanFeature[]>;
  createPlanFeature(feature: InsertPlanFeature): Promise<PlanFeature>;
  updatePlanFeature(id: string, updates: Partial<InsertPlanFeature>): Promise<PlanFeature | undefined>;
  deletePlanFeature(id: string): Promise<void>;
  getPlanFeatureAssignments(plan: string): Promise<(PlanFeatureAssignment & { feature: PlanFeature })[]>;
  getAllPlanFeatureAssignments(): Promise<(PlanFeatureAssignment & { feature: PlanFeature })[]>;
  setPlanFeatureAssignment(plan: string, featureId: string, enabled: boolean, limit?: number): Promise<PlanFeatureAssignment>;
  deletePlanFeatureAssignment(plan: string, featureId: string): Promise<void>;
  checkFeatureAccess(plan: string, featureKey: string): Promise<{ allowed: boolean; limit?: number }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserSubscription(id: string, role: string, expiry?: Date): Promise<void> {
    await db.update(users)
      .set({ role, subscriptionExpiry: expiry })
      .where(eq(users.id, id));
  }

  // Sniper configs
  async getSniperConfig(userId: string): Promise<SniperConfig | undefined> {
    const [config] = await db.select().from(sniperConfigs).where(eq(sniperConfigs.userId, userId));
    return config || undefined;
  }

  async upsertSniperConfig(config: InsertSniperConfig): Promise<SniperConfig> {
    const existing = await this.getSniperConfig(config.userId);
    
    if (existing) {
      const [updated] = await db.update(sniperConfigs)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(sniperConfigs.userId, config.userId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(sniperConfigs).values(config).returning();
      return created;
    }
  }

  // Copy trade configs
  async getCopyTradeConfig(userId: string): Promise<CopyTradeConfig | undefined> {
    const [config] = await db.select().from(copyTradeConfigs).where(eq(copyTradeConfigs.userId, userId));
    return config || undefined;
  }

  async upsertCopyTradeConfig(config: InsertCopyTradeConfig): Promise<CopyTradeConfig> {
    const existing = await this.getCopyTradeConfig(config.userId);
    
    if (existing) {
      const [updated] = await db.update(copyTradeConfigs)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(copyTradeConfigs.userId, config.userId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(copyTradeConfigs).values(config).returning();
      return created;
    }
  }

  // Trade logs
  async createTradeLog(log: InsertTradeLog): Promise<TradeLog> {
    const [created] = await db.insert(tradeLogs).values(log).returning();
    return created;
  }

  async getTradeLogsByUser(userId: string, limit: number = 50): Promise<TradeLog[]> {
    return await db.select()
      .from(tradeLogs)
      .where(eq(tradeLogs.userId, userId))
      .orderBy(desc(tradeLogs.createdAt))
      .limit(limit);
  }

  // Watched wallets
  async getWatchedWallets(userId: string): Promise<WatchedWallet[]> {
    return await db.select()
      .from(watchedWallets)
      .where(eq(watchedWallets.userId, userId))
      .orderBy(desc(watchedWallets.createdAt));
  }

  async addWatchedWallet(wallet: InsertWatchedWallet): Promise<WatchedWallet> {
    const [created] = await db.insert(watchedWallets).values(wallet).returning();
    return created;
  }

  async removeWatchedWallet(id: string): Promise<void> {
    await db.delete(watchedWallets).where(eq(watchedWallets.id, id));
  }

  // Rug check cache
  async getRugCheckCache(tokenAddress: string, chain: string): Promise<RugCheckCache | undefined> {
    const [cache] = await db.select()
      .from(rugCheckCache)
      .where(and(
        eq(rugCheckCache.tokenAddress, tokenAddress),
        eq(rugCheckCache.chain, chain)
      ));
    return cache || undefined;
  }

  async setRugCheckCache(cache: InsertRugCheckCache): Promise<RugCheckCache> {
    const [created] = await db.insert(rugCheckCache).values(cache).returning();
    return created;
  }

  // Wallet batch generation
  async createWalletBatch(batch: InsertWalletBatch): Promise<WalletBatch> {
    const [created] = await db.insert(walletBatches).values(batch).returning();
    return created;
  }

  async getWalletBatch(id: string): Promise<WalletBatch | undefined> {
    const [batch] = await db.select().from(walletBatches).where(eq(walletBatches.id, id));
    return batch || undefined;
  }

  async updateBatchStatus(id: string, status: string): Promise<void> {
    const updates: any = { status };
    if (status === "completed" || status === "failed") {
      updates.completedAt = new Date();
    }
    await db.update(walletBatches).set(updates).where(eq(walletBatches.id, id));
  }

  async updateBatchProgress(id: string, completed: number, failed: number): Promise<void> {
    await db.update(walletBatches)
      .set({ completedCount: completed, failedCount: failed })
      .where(eq(walletBatches.id, id));
  }

  async getUserWalletBatches(userId: string, limit: number = 20): Promise<WalletBatch[]> {
    return await db.select()
      .from(walletBatches)
      .where(eq(walletBatches.userId, userId))
      .orderBy(desc(walletBatches.initiatedAt))
      .limit(limit);
  }

  async bulkInsertWallets(wallets: InsertGeneratedWallet[]): Promise<void> {
    if (wallets.length === 0) return;
    await db.insert(generatedWallets).values(wallets);
  }

  async getWalletsByBatch(batchId: string): Promise<GeneratedWallet[]> {
    return await db.select()
      .from(generatedWallets)
      .where(eq(generatedWallets.batchId, batchId))
      .orderBy(desc(generatedWallets.createdAt));
  }

  async markWalletsExported(batchId: string): Promise<void> {
    await db.update(generatedWallets)
      .set({ exportedAt: new Date() })
      .where(eq(generatedWallets.batchId, batchId));
  }

  async getDailyQuota(userId: string, date: string): Promise<DailyQuota | undefined> {
    const [quota] = await db.select()
      .from(dailyQuotas)
      .where(and(
        eq(dailyQuotas.userId, userId),
        eq(dailyQuotas.date, date)
      ));
    return quota || undefined;
  }

  async updateDailyQuota(userId: string, date: string, count: number): Promise<void> {
    const existing = await this.getDailyQuota(userId, date);
    
    if (existing) {
      await db.update(dailyQuotas)
        .set({ 
          walletsGenerated: existing.walletsGenerated + count,
          updatedAt: new Date()
        })
        .where(and(
          eq(dailyQuotas.userId, userId),
          eq(dailyQuotas.date, date)
        ));
    } else {
      await db.insert(dailyQuotas).values({
        userId,
        date,
        walletsGenerated: count,
      });
    }
  }

  // Admin methods
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getAdminStats(): Promise<{ totalUsers: number; proUsers: number; agencyUsers: number; totalTrades: number; totalWallets: number; activeToday: number }> {
    const allUsers = await db.select().from(users);
    const allTrades = await db.select().from(tradeLogs);
    const allWallets = await db.select().from(generatedWallets);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return {
      totalUsers: allUsers.length,
      proUsers: allUsers.filter(u => u.role === 'pro').length,
      agencyUsers: allUsers.filter(u => u.role === 'agency').length,
      totalTrades: allTrades.length,
      totalWallets: allWallets.length,
      activeToday: allUsers.filter(u => u.createdAt && new Date(u.createdAt) >= today).length,
    };
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Admin Settings
  async getAdminSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select()
      .from(adminSettings)
      .where(eq(adminSettings.key, key));
    return setting?.value;
  }

  async setAdminSetting(key: string, value: string): Promise<AdminSetting> {
    const existing = await this.getAdminSetting(key);
    
    if (existing !== undefined) {
      const [updated] = await db.update(adminSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(adminSettings.key, key))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(adminSettings)
        .values({ key, value })
        .returning();
      return created;
    }
  }

  async getAllAdminSettings(): Promise<Record<string, string>> {
    const settings = await db.select().from(adminSettings);
    return settings.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {} as Record<string, string>);
  }

  // Plan Features
  async getAllPlanFeatures(): Promise<PlanFeature[]> {
    return await db.select().from(planFeatures).orderBy(planFeatures.sortOrder);
  }

  async createPlanFeature(feature: InsertPlanFeature): Promise<PlanFeature> {
    const [created] = await db.insert(planFeatures).values(feature).returning();
    return created;
  }

  async updatePlanFeature(id: string, updates: Partial<InsertPlanFeature>): Promise<PlanFeature | undefined> {
    const [updated] = await db.update(planFeatures)
      .set(updates)
      .where(eq(planFeatures.id, id))
      .returning();
    return updated || undefined;
  }

  async deletePlanFeature(id: string): Promise<void> {
    await db.delete(planFeatures).where(eq(planFeatures.id, id));
  }

  async getPlanFeatureAssignments(plan: string): Promise<(PlanFeatureAssignment & { feature: PlanFeature })[]> {
    const assignments = await db.select()
      .from(planFeatureAssignments)
      .innerJoin(planFeatures, eq(planFeatureAssignments.featureId, planFeatures.id))
      .where(eq(planFeatureAssignments.plan, plan));
    
    return assignments.map(row => ({
      ...row.plan_feature_assignments,
      feature: row.plan_features
    }));
  }

  async getAllPlanFeatureAssignments(): Promise<(PlanFeatureAssignment & { feature: PlanFeature })[]> {
    const assignments = await db.select()
      .from(planFeatureAssignments)
      .innerJoin(planFeatures, eq(planFeatureAssignments.featureId, planFeatures.id));
    
    return assignments.map(row => ({
      ...row.plan_feature_assignments,
      feature: row.plan_features
    }));
  }

  async setPlanFeatureAssignment(plan: string, featureId: string, enabled: boolean, limit?: number): Promise<PlanFeatureAssignment> {
    const existing = await db.select()
      .from(planFeatureAssignments)
      .where(and(
        eq(planFeatureAssignments.plan, plan),
        eq(planFeatureAssignments.featureId, featureId)
      ));

    if (existing.length > 0) {
      const [updated] = await db.update(planFeatureAssignments)
        .set({ enabled, limit: limit ?? null, updatedAt: new Date() })
        .where(and(
          eq(planFeatureAssignments.plan, plan),
          eq(planFeatureAssignments.featureId, featureId)
        ))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(planFeatureAssignments)
        .values({ plan, featureId, enabled, limit: limit ?? null })
        .returning();
      return created;
    }
  }

  async deletePlanFeatureAssignment(plan: string, featureId: string): Promise<void> {
    await db.delete(planFeatureAssignments)
      .where(and(
        eq(planFeatureAssignments.plan, plan),
        eq(planFeatureAssignments.featureId, featureId)
      ));
  }

  async checkFeatureAccess(plan: string, featureKey: string): Promise<{ allowed: boolean; limit?: number }> {
    const feature = await db.select()
      .from(planFeatures)
      .where(eq(planFeatures.key, featureKey));
    
    if (!feature.length) {
      return { allowed: false };
    }

    const assignment = await db.select()
      .from(planFeatureAssignments)
      .where(and(
        eq(planFeatureAssignments.plan, plan),
        eq(planFeatureAssignments.featureId, feature[0].id)
      ));

    if (!assignment.length) {
      return { allowed: false };
    }

    return {
      allowed: assignment[0].enabled,
      limit: assignment[0].limit ?? undefined
    };
  }
}

export const storage = new DatabaseStorage();
