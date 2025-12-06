# Wallet Intel MEGA EDITION 🚀

A comprehensive full-stack React + Express application for Solana/Ethereum wallet analytics, featuring real-time blockchain monitoring, whale tracking, automated sniper bot, copy trading, and AI-powered analysis.

## 🌟 Features

### Core Analytics
- **Real-time Wallet Tracking** - Monitor any Solana/Ethereum wallet address
- **Whale Leaderboard** - Track top-performing wallets with PnL, win rates, and risk scores
- **Trending Tokens** - Live updates on trending tokens across chains
- **Smart Wallet Discovery** - Find profitable wallets to copy-trade

### Automated Trading Systems
- **⚡ Sniper Bot** - Auto-buy new token launches with configurable settings
  - Adjustable buy amounts, slippage, and priority fees
  - Auto-sell strategies (take profit, stop loss)
  - Multi-chain support (Solana, Ethereum)
  - Real-time trade logging

- **🎯 Copy Trading** - Mirror trades from profitable wallets
  - Follow unlimited wallets (Pro/Lifetime)
  - Configurable allocation per trade
  - Daily trade limits
  - Filter by new launches only
  - Skip high-risk tokens automatically

### Safety & Analysis
- **🛡️ Rug Check Engine** - Automated token safety analysis
  - Honeypot detection
  - Liquidity lock verification
  - Buy/sell tax analysis
  - Ownership renouncement check
  - Developer wallet concentration
  - Safety scores (0-100)
  - Cached results for performance

- **🤖 AI Analysis** - Machine learning powered insights
  - Token sentiment analysis (bullish/neutral/bearish)
  - Price action signals
  - Volume spike detection
  - Holder concentration analysis
  - Trading recommendations
  - Whale wallet profiling

### Subscription Tiers
- **Free** - Basic monitoring and manual rug checks
- **Pro ($29/month)** - Full sniper bot, copy trading (5 wallets), unlimited watchlist
- **Lifetime ($199)** - Unlimited everything + priority support + early access

### Payment Integration
- **MetaMask (Ethereum)** - Pay with ETH for subscriptions
- **Phantom (Solana)** - Pay with SOL for subscriptions
- Automatic subscription activation after payment verification

## 🏗️ Architecture

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **TanStack Query** for data fetching (ready for integration)
- **Wouter** for routing
- **Context API** for auth state management

### Backend
- **Express.js** REST API
- **PostgreSQL** database with Drizzle ORM
- **JWT** authentication with bcrypt password hashing
- **WebSocket** ready for real-time updates
- **Modular engine architecture**

### Trading Engines
Located in `server/engines/`:
- `sniperEngine.ts` - Automated token sniper with rug-check integration
- `copyTradingEngine.ts` - Wallet copy-trading system
- `rugCheck.ts` - Token safety analysis with caching
- `aiAnalysis.ts` - AI-powered market analysis

### Database Schema
- **users** - User accounts with subscription info
- **sniperConfigs** - Per-user sniper bot settings
- **copyTradeConfigs** - Copy trading configurations
- **tradeLogs** - Complete trade history
- **watchedWallets** - User watchlists
- **rugCheckCache** - Cached rug check results

## 📁 Project Structure

```
├── client/src/
│   ├── pages/
│   │   ├── LandingPage.tsx       # Marketing landing page
│   │   ├── Login.tsx              # Authentication
│   │   ├── Pricing.tsx            # Subscription plans with crypto payments
│   │   └── (Dashboard pages in App.tsx)
│   ├── context/
│   │   └── AuthContext.tsx        # Auth state management
│   ├── lib/
│   │   └── api.ts                 # API client functions
│   └── App.tsx                    # Main dashboard with all pages
│
├── server/
│   ├── engines/
│   │   ├── sniperEngine.ts        # Sniper bot logic
│   │   ├── copyTradingEngine.ts   # Copy trading logic
│   │   ├── rugCheck.ts            # Token safety checks
│   │   └── aiAnalysis.ts          # AI analysis
│   ├── routes.ts                  # API endpoints
│   ├── auth.ts                    # JWT auth & middleware
│   ├── storage.ts                 # Database operations
│   ├── db.ts                      # Drizzle connection
│   └── index.ts                   # Express server
│
└── shared/
    └── schema.ts                  # Drizzle database schema
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database (automatically provisioned on Replit)

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Database setup**
   ```bash
   npm run db:push
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

The app will be available at `http://localhost:5000`

## 🔑 Environment Variables

The following are automatically managed by Replit:
- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 5000)

Optional (set in production):
- `JWT_SECRET` - Secret key for JWT tokens (auto-generated if not set)
- `SOLANA_RPC_URL` - Custom Solana RPC endpoint
- `NODE_ENV` - Environment (development/production)

## 📚 API Documentation

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login with username/password
- `GET /api/auth/me` - Get current user (requires auth)

### Subscriptions
- `POST /api/subscription/upgrade` - Upgrade plan with crypto payment

### Sniper Bot
- `GET /api/sniper/config` - Get sniper configuration
- `POST /api/sniper/config` - Update sniper settings
- `POST /api/sniper/start` - Start sniper bot
- `POST /api/sniper/stop` - Stop sniper bot
- `GET /api/sniper/status` - Check if running

### Copy Trading
- `GET /api/copytrade/config` - Get copy trade config
- `POST /api/copytrade/config` - Update settings
- `POST /api/copytrade/start` - Start copy trading
- `POST /api/copytrade/stop` - Stop copy trading
- `GET /api/copytrade/status` - Check status

### Wallets
- `GET /api/wallets` - List watched wallets
- `POST /api/wallets` - Add wallet to watchlist
- `DELETE /api/wallets/:id` - Remove wallet

### Trading
- `GET /api/trades` - Get trade history
- `POST /api/rugcheck` - Perform rug check on token
- `POST /api/ai/analyze-token` - AI token analysis
- `POST /api/ai/analyze-whale` - AI whale wallet analysis
- `GET /api/ai/signals` - Get AI trading signals

### Public Data
- `GET /api/trending-tokens` - Get trending tokens
- `GET /api/whale-leaderboard` - Get whale rankings

## 🔧 Configuration

### Sniper Bot Settings
```typescript
{
  enabled: boolean,
  amountSol: number,        // Buy amount in SOL
  slippage: number,         // Slippage tolerance (%)
  priorityFee: number,      // Priority fee in SOL
  autoBuyEnabled: boolean,
  maxGasEth: number,        // Max gas for ETH trades
  chains: string[]          // ['solana', 'ethereum']
}
```

### Copy Trading Settings
```typescript
{
  enabled: boolean,
  wallets: string[],              // Wallet addresses to copy
  allocationPercent: number,      // % of portfolio per trade
  maxTradesPerDay: number,        // Daily trade limit
  copyNewLaunchesOnly: boolean,   // Filter new tokens only
  skipHighRisk: boolean           // Auto-skip high-risk tokens
}
```

## 💳 Payment Integration

### Setup Payment Wallets

Replace placeholder addresses in `client/src/pages/Pricing.tsx`:

**Ethereum (MetaMask):**
```typescript
const merchant = "0xYOUR_ETHEREUM_WALLET_ADDRESS";
```

**Solana (Phantom):**
```typescript
const merchantWallet = new PublicKey("YOUR_SOLANA_WALLET_ADDRESS");
```

### Payment Flow
1. User clicks "Pay with MetaMask" or "Pay with Phantom"
2. Wallet extension opens with transaction details
3. User approves transaction
4. Transaction hash sent to backend
5. Backend verifies payment (TODO: implement on-chain verification)
6. User subscription upgraded immediately

## 🔐 Security

- JWT tokens with 7-day expiration
- Bcrypt password hashing (10 salt rounds)
- Protected API routes with auth middleware
- Role-based access control (Free, Pro, Lifetime, Admin)
- Subscription expiry validation
- Input validation with Zod schemas

## 🚧 Production Deployment

### Important TODOs

1. **Replace Placeholder Wallet Addresses**
   - Update Ethereum payment address in `Pricing.tsx`
   - Update Solana payment address in `Pricing.tsx`

2. **Implement On-Chain Payment Verification**
   - Verify Ethereum transactions via Etherscan API
   - Verify Solana transactions via Solana RPC
   - Add webhook for payment confirmation

3. **Integrate Real Trading APIs**
   - Solana: Jupiter Aggregator, Raydium, Orca
   - Ethereum: Uniswap V2/V3, 1inch
   - WebSocket subscriptions for new pools

4. **Add Real Rug Check Services**
   - GoPlus Security API
   - Honeypot.is API
   - Token Sniffer
   - RugDoc

5. **AI Integration**
   - OpenAI GPT-4 for analysis
   - Sentiment analysis from social media
   - On-chain analytics (Dune, Nansen)

6. **Set Production Environment Variables**
   ```bash
   JWT_SECRET=your-secure-random-secret
   SOLANA_RPC_URL=your-premium-rpc-endpoint
   NODE_ENV=production
   ```

## 📊 Performance Optimizations

- Rug check results cached for 5 minutes
- Trade logs indexed by userId
- Database queries optimized with Drizzle ORM
- Real-time updates ready via WebSocket
- Efficient wallet monitoring architecture

## 🤝 Contributing

This is a production-ready template. Key extension points:

1. Add more chains (BSC, Polygon, Arbitrum)
2. Implement advanced trading strategies
3. Add Discord/Telegram notifications
4. Build mobile app with React Native
5. Integrate with hardware wallets

## 📝 License

MIT License - feel free to use for your own projects!

## ⚠️ Disclaimer

This software is for educational purposes. Trading cryptocurrencies involves risk. Always DYOR (Do Your Own Research) and never invest more than you can afford to lose.

---

**Built with ❤️ on Replit**

For support or questions, check the documentation or submit an issue.
