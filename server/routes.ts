import { Router, type Request, Response } from "express";
import { storage } from "./storage";
import { signToken, comparePassword, hashPassword, authMiddleware, requireSubscription, type AuthRequest } from "./auth";
import { insertUserSchema, insertSniperConfigSchema, insertCopyTradeConfigSchema, insertWatchedWalletSchema } from "@shared/schema";
import { sniperEngine } from "./engines/sniperEngine";
import { copyTradingEngine } from "./engines/copyTradingEngine";
import { performRugCheck } from "./engines/rugCheck";
import { analyzeToken, analyzeWhaleWallet, generateTradingSignals } from "./engines/aiAnalysis";
import { whaleTracker } from "./engines/whaleTracker";
import { walletGenerator, DAILY_QUOTAS } from "./engines/walletGenerator";
import { dataAggregator } from "./engines/dataAggregator";

const router = Router();

// ============ Auth Routes ============
router.post("/api/auth/register", async (req: Request, res: Response) => {
  try {
    const { username, password, email } = insertUserSchema.parse(req.body);

    const existing = await storage.getUserByUsername(username);
    if (existing) {
      return res.status(400).json({ error: "Username already exists" });
    }

    const hashedPassword = await hashPassword(password);
    const user = await storage.createUser({
      username,
      password: hashedPassword,
      email,
      role: "free",
    });

    const token = signToken(user);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/api/auth/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    const user = await storage.getUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(user);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/auth/me", authMiddleware, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// ============ Subscription Routes ============
router.post("/api/subscription/upgrade", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { plan, txHash } = req.body; // plan: "pro" | "agency", txHash from crypto payment
    
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // In production: verify the transaction on-chain before upgrading
    // For now, we'll trust the txHash (DON'T DO THIS IN PRODUCTION!)
    
    let newRole = plan;
    let expiry: Date | undefined;
    
    if (plan === "pro") {
      // Pro is monthly subscription ($49/month)
      expiry = new Date();
      expiry.setMonth(expiry.getMonth() + 1);
    } else if (plan === "agency") {
      // Agency is monthly subscription ($299/month)
      expiry = new Date();
      expiry.setMonth(expiry.getMonth() + 1);
    } else {
      return res.status(400).json({ error: "Invalid plan. Use 'pro' or 'agency'" });
    }

    await storage.updateUserSubscription(req.user.id, newRole, expiry);

    res.json({ success: true, plan, expiry });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Sniper Bot Routes ============
router.get("/api/sniper/config", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const config = await storage.getSniperConfig(req.user.id);
    res.json({ config: config || null });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/sniper/config", authMiddleware, requireSubscription(), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const configData = insertSniperConfigSchema.parse({ ...req.body, userId: req.user.id });
    const config = await storage.upsertSniperConfig(configData);
    
    res.json({ config });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/api/sniper/start", authMiddleware, requireSubscription(), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const result = await sniperEngine.startSniper(req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/api/sniper/stop", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const result = await sniperEngine.stopSniper(req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/sniper/status", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const isRunning = sniperEngine.isRunning(req.user.id);
    res.json({ isRunning });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Copy Trading Routes ============
router.get("/api/copytrade/config", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const config = await storage.getCopyTradeConfig(req.user.id);
    res.json({ config: config || null });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/copytrade/config", authMiddleware, requireSubscription(), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const configData = insertCopyTradeConfigSchema.parse({ ...req.body, userId: req.user.id });
    const config = await storage.upsertCopyTradeConfig(configData);
    
    res.json({ config });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/api/copytrade/start", authMiddleware, requireSubscription(), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const result = await copyTradingEngine.startCopyTrading(req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/api/copytrade/stop", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const result = await copyTradingEngine.stopCopyTrading(req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/copytrade/status", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const isRunning = copyTradingEngine.isRunning(req.user.id);
    const dailyTrades = copyTradingEngine.getDailyTradeCount(req.user.id);
    res.json({ isRunning, dailyTrades });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Watched Wallets Routes ============
router.get("/api/wallets", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const wallets = await storage.getWatchedWallets(req.user.id);
    res.json({ wallets });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/wallets", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const walletData = insertWatchedWalletSchema.parse({ ...req.body, userId: req.user.id });
    const wallet = await storage.addWatchedWallet(walletData);
    
    res.json({ wallet });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/api/wallets/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await storage.removeWatchedWallet(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Trade Logs Routes ============
router.get("/api/trades", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const trades = await storage.getTradeLogsByUser(req.user.id, limit);
    
    res.json({ trades });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Rug Check Routes ============
router.post("/api/rugcheck", authMiddleware, async (req: Request, res: Response) => {
  try {
    const { tokenAddress, chain } = req.body;
    
    if (!tokenAddress || !chain) {
      return res.status(400).json({ error: "tokenAddress and chain required" });
    }
    
    const result = await performRugCheck(tokenAddress, chain);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ AI Analysis Routes ============
router.post("/api/ai/analyze-token", authMiddleware, requireSubscription(), async (req: Request, res: Response) => {
  try {
    const { tokenAddress, chain } = req.body;
    
    if (!tokenAddress || !chain) {
      return res.status(400).json({ error: "tokenAddress and chain required" });
    }
    
    const analysis = await analyzeToken(tokenAddress, chain);
    res.json(analysis);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/ai/analyze-whale", authMiddleware, requireSubscription(), async (req: Request, res: Response) => {
  try {
    const { walletAddress, chain } = req.body;
    
    if (!walletAddress || !chain) {
      return res.status(400).json({ error: "walletAddress and chain required" });
    }
    
    const analysis = await analyzeWhaleWallet(walletAddress, chain);
    res.json(analysis);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/ai/signals", authMiddleware, requireSubscription(), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const signals = await generateTradingSignals(req.user.id);
    res.json({ signals });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Whale Tracking Routes ============

// ============ Trending Tokens Route ============
router.get("/api/trending-tokens", async (_req: Request, res: Response) => {
  try {
    const trendingData = await whaleTracker.getTrendingTokens();
    const tokens = trendingData.tokens.map(t => ({
      address: t.address,
      symbol: t.symbol,
      name: t.name,
      price: t.priceUsd,
      priceChange24h: t.priceChange24h,
      volume24h: t.volume24h,
      chain: t.chain,
    }));
    res.json({ tokens, updatedAt: trendingData.updatedAt });
  } catch (error: any) {
    console.error("Trending tokens error:", error);
    res.status(500).json({ error: "Failed to fetch trending tokens" });
  }
});

router.get("/api/whales", async (_req: Request, res: Response) => {
  try {
    const leaderboard = await whaleTracker.getWhaleLeaderboard();
    res.json(leaderboard);
  } catch (error: any) {
    console.error("Whale leaderboard error:", error);
    res.status(500).json({ error: "Failed to fetch whale data" });
  }
});

router.get("/api/whales/alerts", async (_req: Request, res: Response) => {
  try {
    const alerts = await whaleTracker.getRecentAlerts(20);
    res.json({ 
      alerts,
      updatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Whale alerts error:", error);
    res.status(500).json({ error: "Failed to fetch whale alerts" });
  }
});

router.get("/api/whale-alerts", async (_req: Request, res: Response) => {
  try {
    const alertsData = await whaleTracker.getWhaleAlerts();
    res.json(alertsData);
  } catch (error: any) {
    console.error("Whale alerts error:", error);
    res.status(500).json({ error: "Failed to fetch whale alerts" });
  }
});

router.get("/api/whale-leaderboard", async (_req: Request, res: Response) => {
  try {
    const leaderboard = await whaleTracker.getWhaleLeaderboard();
    res.json({ 
      whales: leaderboard.whales.map((w, i) => ({
        rank: i + 1,
        wallet: w.wallet,
        shortWallet: w.shortWallet,
        address: w.shortWallet,
        pnl: w.pnl,
        pnlPercent: w.pnlPercent,
        winRate: w.winRate,
        totalTrades: w.totalTrades,
        txCount: w.txCount,
        riskScore: w.riskScore,
        avgTradeSize: w.avgTradeSize,
        profitFactor: w.profitFactor,
        isRecommended: w.isRecommended,
        recommendReason: w.recommendReason,
        token: w.tokenSymbol,
        chain: w.chain,
        action: w.action,
        valueUsd: w.valueUsd,
      })),
      recommended: leaderboard.recommended,
      updatedAt: leaderboard.updatedAt,
      source: leaderboard.source,
    });
  } catch (error: any) {
    console.error("Whale leaderboard error:", error);
    res.status(500).json({ error: "Failed to fetch whale data" });
  }
});

// ============ Wallet Generation Routes ============

router.get("/api/generate/quota", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const quotaCheck = await walletGenerator.checkQuota(req.user.id, req.user.role, 0);
    res.json({
      limit: quotaCheck.limit,
      remaining: quotaCheck.remaining,
      used: quotaCheck.limit - quotaCheck.remaining,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/generate/stats", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const stats = await walletGenerator.getStats(req.user.id);
    const quotaCheck = await walletGenerator.checkQuota(req.user.id, req.user.role, 0);
    
    res.json({
      ...stats,
      dailyLimit: quotaCheck.limit,
      dailyRemaining: quotaCheck.remaining,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/generate/batch", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const { chain, count } = req.body;
    
    if (!chain || !["solana", "ethereum"].includes(chain)) {
      return res.status(400).json({ error: "Invalid chain. Use 'solana' or 'ethereum'" });
    }
    
    if (!count || count < 1 || count > 10000) {
      return res.status(400).json({ error: "Count must be between 1 and 10,000" });
    }
    
    // Check quota
    const quotaCheck = await walletGenerator.checkQuota(req.user.id, req.user.role, count);
    if (!quotaCheck.allowed) {
      return res.status(403).json({ 
        error: `Daily quota exceeded. You can generate ${quotaCheck.remaining} more wallets today (limit: ${quotaCheck.limit})`,
        remaining: quotaCheck.remaining,
        limit: quotaCheck.limit,
      });
    }
    
    // Create batch
    const batchId = await walletGenerator.createBatch(req.user.id, chain, count);
    
    res.json({ 
      batchId, 
      message: `Generating ${count} ${chain} wallets...`,
      chain,
      count,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/generate/batch/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const progress = await walletGenerator.getBatchProgress(req.params.id);
    
    if (!progress) {
      return res.status(404).json({ error: "Batch not found" });
    }
    
    res.json(progress);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/generate/batches", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const batches = await walletGenerator.getUserBatches(req.user.id, limit);
    
    res.json({ batches });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/generate/batch/:id/export", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    
    let format = (req.query.format as string) || "json";
    if (format === "txt") format = "csv";
    
    const actualFormat = format === "csv" ? "csv" : "json";
    const data = await walletGenerator.exportBatch(req.params.id, req.user.id, actualFormat);
    
    const contentType = actualFormat === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8";
    const ext = req.query.format === "txt" ? "txt" : actualFormat;
    const filename = `wallets_${req.params.id}.${ext}`;
    
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", Buffer.byteLength(data, 'utf8'));
    res.send(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Admin middleware
function requireAdmin(req: AuthRequest, res: Response, next: Function) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

// Admin Routes
router.get("/api/admin/users", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const users = await storage.getAllUsers();
    res.json({ users });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/admin/stats", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const stats = await storage.getAdminStats();
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/api/admin/users/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const userId = req.params.id;
    const updates = req.body;
    
    const updated = await storage.updateUser(userId, updates);
    if (!updated) {
      return res.status(404).json({ error: "User not found" });
    }
    
    res.json({ user: updated, message: "User updated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/api/admin/users/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const userId = req.params.id;
    
    if (userId === req.user.id) {
      return res.status(400).json({ error: "Cannot delete your own account" });
    }
    
    await storage.deleteUser(userId);
    res.json({ message: "User deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Admin Settings Routes
router.get("/api/admin/settings", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const settings = await storage.getAllAdminSettings();
    res.json({ settings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/api/admin/settings", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { key, value } = req.body;
    
    if (!key || typeof key !== 'string') {
      return res.status(400).json({ error: "Key is required" });
    }
    
    const validKeys = ['solana_receiving_wallet', 'ethereum_receiving_wallet', 'bsc_receiving_wallet'];
    if (!validKeys.includes(key)) {
      return res.status(400).json({ error: "Invalid setting key" });
    }
    
    const setting = await storage.setAdminSetting(key, value || '');
    res.json({ setting, message: "Setting updated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Plan Features Admin Routes ============

router.get("/api/admin/features", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const features = await storage.getAllPlanFeatures();
    res.json({ features });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/admin/features", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { key, name, description, category, sortOrder } = req.body;
    
    if (!key || !name) {
      return res.status(400).json({ error: "Key and name are required" });
    }
    
    const feature = await storage.createPlanFeature({ 
      key, 
      name, 
      description: description || null, 
      category: category || 'general',
      sortOrder: sortOrder || 0 
    });
    res.json({ feature, message: "Feature created successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/api/admin/features/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { id } = req.params;
    const updates = req.body;
    
    const feature = await storage.updatePlanFeature(id, updates);
    if (!feature) {
      return res.status(404).json({ error: "Feature not found" });
    }
    res.json({ feature, message: "Feature updated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/api/admin/features/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { id } = req.params;
    await storage.deletePlanFeature(id);
    res.json({ message: "Feature deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/admin/plan-features", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const assignments = await storage.getAllPlanFeatureAssignments();
    const features = await storage.getAllPlanFeatures();
    
    const planMatrix: Record<string, Record<string, { enabled: boolean; limit?: number }>> = {
      free: {},
      pro: {},
      agency: {},
      admin: {}
    };
    
    for (const assignment of assignments) {
      if (!planMatrix[assignment.plan]) planMatrix[assignment.plan] = {};
      planMatrix[assignment.plan][assignment.feature.key] = {
        enabled: assignment.enabled,
        limit: assignment.limit ?? undefined
      };
    }
    
    res.json({ features, assignments, planMatrix });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/api/admin/plan-features", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { plan, featureId, enabled, limit } = req.body;
    
    if (!plan || !featureId) {
      return res.status(400).json({ error: "Plan and featureId are required" });
    }
    
    const validPlans = ['free', 'pro', 'agency', 'admin'];
    if (!validPlans.includes(plan)) {
      return res.status(400).json({ error: "Invalid plan" });
    }
    
    const assignment = await storage.setPlanFeatureAssignment(plan, featureId, enabled !== false, limit);
    res.json({ assignment, message: "Plan feature updated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/api/admin/plan-features/:plan/:featureId", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: "Admin access required" });
    }
    
    const { plan, featureId } = req.params;
    await storage.deletePlanFeatureAssignment(plan, featureId);
    res.json({ message: "Plan feature assignment removed successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/features/:featureKey", authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { featureKey } = req.params;
    const userPlan = req.user?.role || 'free';
    
    const access = await storage.checkFeatureAccess(userPlan, featureKey);
    res.json(access);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============ Data Aggregator Routes ============

router.get("/api/data/sources", async (_req: Request, res: Response) => {
  try {
    const sources = dataAggregator.getDataSources();
    res.json({ 
      sources,
      enabledCount: dataAggregator.getEnabledSourceCount(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/api/data/wallet/:address", async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const chain = (req.query.chain as string) || 'solana';
    
    if (!address) {
      return res.status(400).json({ error: "Wallet address required" });
    }
    
    const walletData = await dataAggregator.getWalletData(address, chain);
    res.json(walletData);
  } catch (error: any) {
    console.error("Wallet data error:", error);
    res.status(500).json({ error: "Failed to fetch wallet data" });
  }
});

router.get("/api/data/token/:address", async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const chain = (req.query.chain as string) || 'solana';
    
    if (!address) {
      return res.status(400).json({ error: "Token address required" });
    }
    
    const tokenData = await dataAggregator.getTokenData(address, chain);
    res.json(tokenData);
  } catch (error: any) {
    console.error("Token data error:", error);
    res.status(500).json({ error: "Failed to fetch token data" });
  }
});

router.get("/api/data/market", async (_req: Request, res: Response) => {
  try {
    const marketData = await dataAggregator.getMarketData();
    res.json(marketData);
  } catch (error: any) {
    console.error("Market data error:", error);
    res.status(500).json({ error: "Failed to fetch market data" });
  }
});

router.get("/api/data/fees", async (_req: Request, res: Response) => {
  try {
    const fees = await dataAggregator.getPriorityFees();
    res.json(fees);
  } catch (error: any) {
    console.error("Priority fees error:", error);
    res.status(500).json({ error: "Failed to fetch priority fees" });
  }
});

router.get("/api/data/network-status", async (_req: Request, res: Response) => {
  try {
    const status = await dataAggregator.getNetworkStatus();
    res.json(status);
  } catch (error: any) {
    console.error("Network status error:", error);
    res.status(500).json({ error: "Failed to fetch network status" });
  }
});

router.get("/api/data/wallet-analysis/:address", async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const chain = (req.query.chain as string) || 'solana';
    
    if (!address) {
      return res.status(400).json({ error: "Wallet address required" });
    }
    
    const walletData = await dataAggregator.getWalletData(address, chain);
    
    const topHoldings = walletData.tokens
      .filter(t => t.valueUsd > 0)
      .slice(0, 10);
    
    const portfolioDistribution = topHoldings.map(t => ({
      symbol: t.symbol,
      percentage: walletData.totalValueUsd > 0 
        ? Math.round((t.valueUsd / walletData.totalValueUsd) * 100) 
        : 0,
      valueUsd: t.valueUsd,
    }));
    
    const nativePercentage = walletData.totalValueUsd > 0
      ? Math.round((walletData.nativeValueUsd / walletData.totalValueUsd) * 100)
      : 0;
    
    if (nativePercentage > 0) {
      portfolioDistribution.unshift({
        symbol: walletData.nativeSymbol,
        percentage: nativePercentage,
        valueUsd: walletData.nativeValueUsd,
      });
    }
    
    let walletType = 'Unknown';
    let riskLevel = 'Medium';
    
    if (walletData.totalValueUsd >= 1000000) {
      walletType = 'Whale';
      riskLevel = 'Low';
    } else if (walletData.totalValueUsd >= 100000) {
      walletType = 'Large Holder';
      riskLevel = 'Low';
    } else if (walletData.totalValueUsd >= 10000) {
      walletType = 'Active Trader';
      riskLevel = 'Medium';
    } else if (walletData.totalValueUsd >= 1000) {
      walletType = 'Retail Investor';
      riskLevel = 'Medium';
    } else {
      walletType = 'Small Holder';
      riskLevel = 'High';
    }
    
    const tokenCount = walletData.tokens.length;
    const diversificationScore = tokenCount >= 10 ? 'Highly Diversified' : 
                                  tokenCount >= 5 ? 'Moderately Diversified' : 
                                  tokenCount >= 2 ? 'Concentrated' : 'Single Asset';
    
    const analysis = {
      address: walletData.address,
      chain: walletData.chain,
      summary: {
        totalValueUsd: walletData.totalValueUsd,
        nativeBalance: walletData.nativeBalance,
        nativeSymbol: walletData.nativeSymbol,
        nativeValueUsd: walletData.nativeValueUsd,
        tokenCount: walletData.tokens.length,
        nftCount: walletData.nftCount,
        transactionCount: walletData.transactionCount,
      },
      classification: {
        walletType,
        riskLevel,
        diversificationScore,
      },
      topHoldings: topHoldings.map(t => ({
        symbol: t.symbol,
        name: t.name,
        balance: t.balance,
        valueUsd: t.valueUsd,
        priceUsd: t.priceUsd,
        priceChange24h: t.priceChange24h || 0,
        logo: t.logo,
      })),
      portfolioDistribution: portfolioDistribution.slice(0, 8),
      allTokens: walletData.tokens,
      sources: walletData.sources,
      analyzedAt: new Date().toISOString(),
    };
    
    res.json(analysis);
  } catch (error: any) {
    console.error("Wallet analysis error:", error);
    res.status(500).json({ error: "Failed to analyze wallet" });
  }
});

export default router;
