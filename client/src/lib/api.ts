// API Client for Wallet Intel MEGA EDITION

const API_BASE = "/api";

// Helper to get auth token
function getAuthToken(): string | null {
  return localStorage.getItem("authToken");
}

// Helper to make authenticated requests
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.headers) {
    Object.assign(headers, options.headers);
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============ Auth API ============
export const authAPI = {
  register: async (username: string, password: string, email?: string) => {
    return fetchAPI("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password, email }),
    });
  },

  login: async (username: string, password: string) => {
    return fetchAPI("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  me: async () => {
    return fetchAPI("/auth/me");
  },
};

// ============ Subscription API ============
export const subscriptionAPI = {
  upgrade: async (plan: "pro" | "lifetime" | "agency", txHash: string) => {
    return fetchAPI("/subscription/upgrade", {
      method: "POST",
      body: JSON.stringify({ plan, txHash }),
    });
  },
};

// ============ Sniper Bot API ============
export const sniperAPI = {
  getConfig: async () => {
    return fetchAPI("/sniper/config");
  },

  updateConfig: async (config: any) => {
    return fetchAPI("/sniper/config", {
      method: "POST",
      body: JSON.stringify(config),
    });
  },

  start: async () => {
    return fetchAPI("/sniper/start", { method: "POST" });
  },

  stop: async () => {
    return fetchAPI("/sniper/stop", { method: "POST" });
  },

  getStatus: async () => {
    return fetchAPI("/sniper/status");
  },
};

// ============ Copy Trading API ============
export const copyTradeAPI = {
  getConfig: async () => {
    return fetchAPI("/copytrade/config");
  },

  updateConfig: async (config: any) => {
    return fetchAPI("/copytrade/config", {
      method: "POST",
      body: JSON.stringify(config),
    });
  },

  start: async () => {
    return fetchAPI("/copytrade/start", { method: "POST" });
  },

  stop: async () => {
    return fetchAPI("/copytrade/stop", { method: "POST" });
  },

  getStatus: async () => {
    return fetchAPI("/copytrade/status");
  },
};

// ============ Watched Wallets API ============
export const walletsAPI = {
  list: async () => {
    return fetchAPI("/wallets");
  },

  add: async (address: string, chain: string, nickname?: string) => {
    return fetchAPI("/wallets", {
      method: "POST",
      body: JSON.stringify({ address, chain, nickname }),
    });
  },

  remove: async (id: string) => {
    return fetchAPI(`/wallets/${id}`, { method: "DELETE" });
  },
};

// ============ Trade Logs API ============
export const tradesAPI = {
  list: async (limit = 50) => {
    return fetchAPI(`/trades?limit=${limit}`);
  },
};

// ============ Rug Check API ============
export const rugCheckAPI = {
  check: async (tokenAddress: string, chain: string) => {
    return fetchAPI("/rugcheck", {
      method: "POST",
      body: JSON.stringify({ tokenAddress, chain }),
    });
  },
};

// ============ AI Analysis API ============
export const aiAPI = {
  analyzeToken: async (tokenAddress: string, chain: string) => {
    return fetchAPI("/ai/analyze-token", {
      method: "POST",
      body: JSON.stringify({ tokenAddress, chain }),
    });
  },

  analyzeWhale: async (walletAddress: string, chain: string) => {
    return fetchAPI("/ai/analyze-whale", {
      method: "POST",
      body: JSON.stringify({ walletAddress, chain }),
    });
  },

  getSignals: async () => {
    return fetchAPI("/ai/signals");
  },
};

// ============ Mock Data API ============
export const dataAPI = {
  getTrendingTokens: async () => {
    return fetchAPI("/trending-tokens");
  },

  getWhaleLeaderboard: async () => {
    return fetchAPI("/whale-leaderboard");
  },
};

// ============ Wallet Generation API ============
export const walletGeneratorAPI = {
  getQuota: async () => {
    return fetchAPI("/generate/quota");
  },

  getStats: async () => {
    return fetchAPI("/generate/stats");
  },

  createBatch: async (chain: "solana" | "ethereum", count: number) => {
    return fetchAPI("/generate/batch", {
      method: "POST",
      body: JSON.stringify({ chain, count }),
    });
  },

  getBatchProgress: async (batchId: string) => {
    return fetchAPI(`/generate/batch/${batchId}`);
  },

  getBatches: async (limit = 20) => {
    return fetchAPI(`/generate/batches?limit=${limit}`);
  },

  exportBatch: async (batchId: string, format: "json" | "csv" | "txt" = "json") => {
    const token = localStorage.getItem("authToken");
    const response = await fetch(`/api/generate/batch/${batchId}/export?format=${format}`, {
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      throw new Error("Export failed");
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wallets_${batchId}.${format}`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },
};
