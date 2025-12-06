import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Users table with subscription info
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  role: text("role").notNull().default("free"), // free, pro, lifetime, admin
  subscriptionExpiry: timestamp("subscription_expiry"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Sniper configurations per user
export const sniperConfigs = pgTable("sniper_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  amountSol: real("amount_sol").notNull().default(0.1),
  slippage: real("slippage").notNull().default(15),
  priorityFee: real("priority_fee").notNull().default(0.001),
  autoBuyEnabled: boolean("auto_buy_enabled").notNull().default(false),
  maxGasEth: real("max_gas_eth").notNull().default(0.05),
  chains: text("chains").array().notNull().default(sql`ARRAY['solana']::text[]`),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Copy trade configurations
export const copyTradeConfigs = pgTable("copy_trade_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  wallets: text("wallets").array().notNull().default(sql`ARRAY[]::text[]`),
  allocationPercent: real("allocation_percent").notNull().default(2),
  maxTradesPerDay: integer("max_trades_per_day").notNull().default(10),
  copyNewLaunchesOnly: boolean("copy_new_launches_only").notNull().default(false),
  skipHighRisk: boolean("skip_high_risk").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Trade logs for tracking all executions
export const tradeLogs = pgTable("trade_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // sniper, copy-trade, manual
  action: text("action").notNull(), // buy, sell
  token: text("token").notNull(),
  chain: text("chain").notNull(),
  amount: real("amount").notNull(),
  price: real("price"),
  txHash: text("tx_hash"),
  status: text("status").notNull(), // pending, success, failed
  error: text("error"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Wallet watch list for tracking smart wallets
export const watchedWallets = pgTable("watched_wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  address: text("address").notNull(),
  chain: text("chain").notNull(),
  nickname: text("nickname"),
  pnl: real("pnl"),
  riskScore: text("risk_score"), // Low, Medium, High
  lastActivity: timestamp("last_activity"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Rug check cache
export const rugCheckCache = pgTable("rug_check_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tokenAddress: text("token_address").notNull(),
  chain: text("chain").notNull(),
  isHoneypot: boolean("is_honeypot").notNull(),
  lpLocked: boolean("lp_locked").notNull(),
  buyTax: real("buy_tax"),
  sellTax: real("sell_tax"),
  ownershipRenounced: boolean("ownership_renounced"),
  devWalletPercent: real("dev_wallet_percent"),
  safetyScore: integer("safety_score").notNull(), // 0-100
  metadata: jsonb("metadata"),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
});

// Wallet generation batches
export const walletBatches = pgTable("wallet_batches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  chain: text("chain").notNull(), // solana, ethereum
  requestedCount: integer("requested_count").notNull(),
  completedCount: integer("completed_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  exportPath: text("export_path"),
  initiatedAt: timestamp("initiated_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Generated wallets with encrypted private keys
export const generatedWallets = pgTable("generated_wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  batchId: varchar("batch_id").notNull().references(() => walletBatches.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  chain: text("chain").notNull(),
  publicKey: text("public_key").notNull(),
  encryptedSecret: text("encrypted_secret").notNull(),
  encryptionIv: text("encryption_iv").notNull(),
  derivationPath: text("derivation_path"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  exportedAt: timestamp("exported_at"),
});

// Daily generation quotas tracking
export const dailyQuotas = pgTable("daily_quotas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD format
  walletsGenerated: integer("wallets_generated").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Whale snapshots for tracking large holders
export const whaleSnapshots = pgTable("whale_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  wallet: text("wallet").notNull(),
  chain: text("chain").notNull(),
  tokenAddress: text("token_address").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  action: text("action").notNull(), // buy, sell
  valueUsd: text("value_usd").notNull(),
  txHash: text("tx_hash"),
  detectedAt: timestamp("detected_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Whale alerts for significant activities
export const whaleAlerts = pgTable("whale_alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  whaleWallet: text("whale_wallet").notNull(),
  tokenAddress: text("token_address").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  chain: text("chain").notNull(),
  alertType: text("alert_type").notNull(), // large_buy, large_sell, accumulation, distribution, new_whale
  valueUsd: text("value_usd").notNull(),
  severity: text("severity").notNull(), // low, medium, high, critical
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Admin settings for payment wallets and configurations
export const adminSettings = pgTable("admin_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// User credit balances for per-transaction billing
export const userBalances = pgTable("user_balances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  availableCredits: real("available_credits").notNull().default(0),
  pendingCredits: real("pending_credits").notNull().default(0),
  totalSpent: real("total_spent").notNull().default(0),
  totalTopUps: real("total_top_ups").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Credit transaction ledger - append-only for audit trail
export const creditLedger = pgTable("credit_ledger", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amount: real("amount").notNull(),
  type: text("type").notNull(), // top_up, fee, refund, promo, subscription_grant
  status: text("status").notNull().default("completed"), // pending, completed, failed, refunded
  referenceId: text("reference_id"), // txHash for top-ups, tradeLog id for fees
  referenceType: text("reference_type"), // payment, sniper_trade, copy_trade
  description: text("description"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Credit pricing tiers
export const creditPricing = pgTable("credit_pricing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  credits: integer("credits").notNull(),
  priceUsd: real("price_usd").notNull(),
  priceSol: real("price_sol"),
  priceEth: real("price_eth"),
  bonusCredits: integer("bonus_credits").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Plan features - defines all available features in the system
export const planFeatures = pgTable("plan_features", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(), // sniper_bot, copy_trading, wallet_generator, etc.
  name: text("name").notNull(), // Display name
  description: text("description"),
  category: text("category").notNull().default("general"), // trading, analytics, tools
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Plan feature assignments - which features are enabled for each plan
export const planFeatureAssignments = pgTable("plan_feature_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plan: text("plan").notNull(), // free, pro, agency, admin
  featureId: varchar("feature_id").notNull().references(() => planFeatures.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(true),
  limit: integer("limit_value"), // Optional limit (e.g., 100 wallets/day for free)
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertSniperConfigSchema = createInsertSchema(sniperConfigs).omit({ id: true, updatedAt: true });
export const insertCopyTradeConfigSchema = createInsertSchema(copyTradeConfigs).omit({ id: true, updatedAt: true });
export const insertTradeLogSchema = createInsertSchema(tradeLogs).omit({ id: true, createdAt: true });
export const insertWatchedWalletSchema = createInsertSchema(watchedWallets).omit({ id: true, createdAt: true });
export const insertRugCheckCacheSchema = createInsertSchema(rugCheckCache).omit({ id: true, cachedAt: true });
export const insertWalletBatchSchema = createInsertSchema(walletBatches).omit({ id: true, initiatedAt: true, completedAt: true });
export const insertGeneratedWalletSchema = createInsertSchema(generatedWallets).omit({ id: true, createdAt: true, exportedAt: true });
export const insertDailyQuotaSchema = createInsertSchema(dailyQuotas).omit({ id: true, updatedAt: true });
export const insertWhaleSnapshotSchema = createInsertSchema(whaleSnapshots).omit({ id: true, createdAt: true });
export const insertWhaleAlertSchema = createInsertSchema(whaleAlerts).omit({ id: true, createdAt: true });
export const insertAdminSettingSchema = createInsertSchema(adminSettings).omit({ id: true, updatedAt: true });
export const insertPlanFeatureSchema = createInsertSchema(planFeatures).omit({ id: true, createdAt: true });
export const insertPlanFeatureAssignmentSchema = createInsertSchema(planFeatureAssignments).omit({ id: true, createdAt: true, updatedAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type SniperConfig = typeof sniperConfigs.$inferSelect;
export type InsertSniperConfig = z.infer<typeof insertSniperConfigSchema>;
export type CopyTradeConfig = typeof copyTradeConfigs.$inferSelect;
export type InsertCopyTradeConfig = z.infer<typeof insertCopyTradeConfigSchema>;
export type TradeLog = typeof tradeLogs.$inferSelect;
export type InsertTradeLog = z.infer<typeof insertTradeLogSchema>;
export type WatchedWallet = typeof watchedWallets.$inferSelect;
export type InsertWatchedWallet = z.infer<typeof insertWatchedWalletSchema>;
export type RugCheckCache = typeof rugCheckCache.$inferSelect;
export type InsertRugCheckCache = z.infer<typeof insertRugCheckCacheSchema>;
export type WalletBatch = typeof walletBatches.$inferSelect;
export type InsertWalletBatch = z.infer<typeof insertWalletBatchSchema>;
export type GeneratedWallet = typeof generatedWallets.$inferSelect;
export type InsertGeneratedWallet = z.infer<typeof insertGeneratedWalletSchema>;
export type DailyQuota = typeof dailyQuotas.$inferSelect;
export type InsertDailyQuota = z.infer<typeof insertDailyQuotaSchema>;
export type WhaleSnapshot = typeof whaleSnapshots.$inferSelect;
export type InsertWhaleSnapshot = z.infer<typeof insertWhaleSnapshotSchema>;
export type WhaleAlert = typeof whaleAlerts.$inferSelect;
export type InsertWhaleAlert = z.infer<typeof insertWhaleAlertSchema>;
export type AdminSetting = typeof adminSettings.$inferSelect;
export type InsertAdminSetting = z.infer<typeof insertAdminSettingSchema>;
export type PlanFeature = typeof planFeatures.$inferSelect;
export type InsertPlanFeature = z.infer<typeof insertPlanFeatureSchema>;
export type PlanFeatureAssignment = typeof planFeatureAssignments.$inferSelect;
export type InsertPlanFeatureAssignment = z.infer<typeof insertPlanFeatureAssignmentSchema>;
