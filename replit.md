# Wallet Intel MEGA EDITION

## Overview

Wallet Intel MEGA EDITION is a comprehensive full-stack cryptocurrency analytics and trading platform built with React and Express. The application provides real-time blockchain monitoring, automated trading capabilities, and AI-powered analysis for Solana and Ethereum networks. It features a tiered subscription model (Free, Pro, Lifetime) with progressively unlocked functionality including sniper bots, copy trading, and advanced analytics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React 18 with TypeScript
- Vite for build tooling and development server
- TailwindCSS for styling (v4 with @tailwindcss/vite plugin)
- Radix UI component library for accessible UI primitives
- TanStack Query for data fetching and cache management
- Chart.js for data visualization

**Design Patterns:**
- Component-based architecture with functional components and hooks
- Context API for global authentication state management
- Custom hooks for reusable logic (use-toast, use-mobile)
- Path aliases (@/, @shared, @assets) for clean imports
- Single Page Application (SPA) with client-side routing

**Key Features:**
- Dark-themed cyberpunk design system with Outfit and JetBrains Mono fonts
- Responsive layouts optimized for desktop and mobile
- Real-time data updates via periodic polling
- Form validation with Zod schemas
- Error boundary integration for runtime error handling

### Backend Architecture

**Technology Stack:**
- Node.js with Express framework
- TypeScript for type safety
- Drizzle ORM for database operations
- PostgreSQL via Neon serverless driver
- JWT-based authentication with bcrypt password hashing

**Core Engines:**

1. **Sniper Engine** (`server/engines/sniperEngine.ts`):
   - Monitors new token launches on Solana/Ethereum
   - Executes automated buy orders based on user configurations
   - Integrates with Solana Web3.js for transaction execution
   - Performs pre-trade rug checks for safety validation
   - Currently uses simulation mode; production would integrate DEX APIs

2. **Copy Trading Engine** (`server/engines/copyTradingEngine.ts`):
   - Tracks configured whale wallets for trading activity
   - Mirrors profitable wallet trades automatically
   - Implements daily trade limits and allocation percentages
   - Risk filtering to skip high-risk tokens
   - Foundation for WebSocket-based real-time monitoring

3. **Rug Check Engine** (`server/engines/rugCheck.ts`):
   - Analyzes token safety metrics (honeypot detection, LP locks, tax analysis)
   - Generates safety scores (0-100) with caching
   - Checks ownership renouncement and developer wallet concentration
   - 5-minute cache expiration to balance accuracy and performance
   - Designed to integrate with external services (Honeypot.is, GoPlus)

4. **AI Analysis Engine** (`server/engines/aiAnalysis.ts`):
   - Token sentiment analysis (bullish/neutral/bearish)
   - Trading signal generation with confidence scores
   - Whale wallet profiling and activity tracking
   - Risk assessment and recommendation system
   - Mock implementation ready for OpenAI/Anthropic integration

5. **Wallet Generator Engine** (`server/engines/walletGenerator.ts`):
   - Batch generation of Solana and Ethereum wallets
   - AES-256-GCM encryption for private key storage
   - Role-based daily quotas (100 free → 1M admin)
   - Progress tracking and export functionality
   - Secure key management with environment-based encryption keys

6. **Whale Tracker Engine** (`server/engines/whaleTracker.ts`):
   - Real-time monitoring of high-value wallet activities
   - Integration with DexScreener API for token data
   - Alert generation for significant buy/sell events
   - Liquidity event detection and tracking
   - Historical snapshot storage for trend analysis

7. **Data Aggregator** (`server/engines/dataAggregator.ts`):
   - Unified data collection from multiple blockchain data sources
   - Automatic failover between data providers
   - Caching layer for performance optimization
   - Combines wallet, token, and market data from all sources

8. **Multi-Source Data Clients:**
   - **Helius Client** (`server/engines/heliusClient.ts`): Solana wallet tracking, transactions, token metadata
   - **Birdeye Client** (`server/engines/birdeyeClient.ts`): Solana token analytics, trending tokens, prices, OHLCV data
   - **Moralis Client** (`server/engines/moralisClient.ts`): Multi-chain wallet balances, token transfers, net worth
   - **Alchemy Client** (`server/engines/alchemyClient.ts`): Ethereum/Solana data, NFTs, asset transfers
   - **QuickNode Client** (`server/engines/quicknodeClient.ts`): RPC services, priority fees, network status
   - **Bitquery Client** (`server/engines/bitqueryClient.ts`): GraphQL blockchain analytics for Solana/Ethereum DEX trades
   - **GeckoTerminal Client** (`server/engines/geckoTerminalClient.ts`): Multi-chain DEX pool analytics (free API)
   - **CoinGecko Client** (`server/engines/coingeckoClient.ts`): Global trending coins, market data, category analytics
   - **Defined.fi Client** (`server/engines/definedClient.ts`): Advanced DEX analytics and token metrics

**Authentication & Authorization:**
- JWT token-based authentication with 7-day expiration
- Password hashing with bcrypt (10 salt rounds)
- Role-based access control (free, pro, lifetime, admin)
- Middleware for protected routes and subscription validation
- Subscription expiry tracking and enforcement

**Data Storage:**
- PostgreSQL database provisioned via Neon serverless
- Drizzle ORM for type-safe queries and migrations
- Schema-driven design with Zod validation
- Tables: users, sniperConfigs, copyTradeConfigs, tradeLogs, watchedWallets, rugCheckCache, walletBatches, generatedWallets, dailyQuotas, whaleSnapshots, whaleAlerts

**API Design:**
- RESTful endpoints under `/api` prefix
- JSON request/response format
- Comprehensive error handling with meaningful messages
- Request logging with timestamp and duration tracking
- CORS support for development environments

### External Dependencies

**Blockchain Integrations:**
- **Solana**: @solana/web3.js for mainnet-beta RPC calls, transaction building, and wallet operations
- **Ethereum/EVM**: ethers.js for smart contract interactions and wallet management
- **RPC Endpoints**: Configurable via environment variables (SOLANA_RPC_URL, ETHEREUM_RPC_URL, BSC_RPC_URL)
- **Jupiter Aggregator**: Price feeds API (https://price.jup.ag/v6/price) for token pricing
- **DexScreener API**: Token pair data, volume, and liquidity metrics

**Authentication & Security:**
- jsonwebtoken for JWT creation and verification
- bcrypt for password hashing
- crypto (Node.js built-in) for wallet encryption

**Payment Processing:**
- Phantom Wallet integration for Solana payments
- MetaMask integration for Ethereum/BSC payments
- Direct blockchain transactions (no payment gateway)
- Transaction hash verification for subscription upgrades

**Development Tools:**
- Replit-specific plugins for development experience
- Vite plugins: runtime-error-modal, cartographer, dev-banner
- Custom meta-images plugin for OpenGraph image handling
- WebSocket support (ws) for Neon database connections

**Future Integrations (Mentioned in Code):**
- OpenAI or Anthropic APIs for production AI analysis
- Honeypot.is and GoPlus Security for rug check verification
- Jito bundling for MEV protection on Solana
- Private RPC providers for reduced latency
- Redis for session storage and caching (memorystore currently used)

**Environment Configuration:**
- DATABASE_URL: PostgreSQL connection string (required)
- JWT_SECRET: Authentication token signing key
- WALLET_ENCRYPTION_KEY: Private key encryption (auto-generated if missing)
- Blockchain RPC URLs (defaults to public endpoints)
- Hot wallet private keys for automated trading (SOL/EVM)
- HELIUS_API_KEY: Helius API key for Solana data (optional)
- BIRDEYE_API_KEY: Birdeye API key for Solana token analytics (optional)
- MORALIS_API_KEY: Moralis API key for multi-chain data (optional)
- ALCHEMY_API_KEY: Alchemy API key for Ethereum/Solana data (optional)
- QUICKNODE_ETH_URL: QuickNode Ethereum RPC URL (optional)
- QUICKNODE_SOL_URL: QuickNode Solana RPC URL (optional)
- BITQUERY_API_KEY: Bitquery API key for GraphQL blockchain analytics (optional)
- DEFINED_API_KEY: Defined.fi API key for DEX analytics (optional)
- Note: GeckoTerminal and CoinGecko use free public APIs (no key required, rate-limited)