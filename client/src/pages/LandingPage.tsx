import React from "react";
import { 
  Zap, 
  ShieldCheck, 
  TrendingUp, 
  BrainCircuit, 
  History, 
  Users, 
  CheckCircle2, 
  ArrowRight, 
  Twitter, 
  Github, 
  Disc 
} from "lucide-react";

export default function LandingPage({ onLoginClick }: { onLoginClick: () => void }) {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-green-500/30">
      
      {/* NAVBAR */}
      <nav className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-black font-bold shadow-lg shadow-green-500/20">
              D
            </div>
            <span className="text-xl font-bold tracking-tight">DashApp</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-green-400 transition-colors">Features</a>
            <a href="#pricing" className="hover:text-green-400 transition-colors">Pricing</a>
            <a href="#about" className="hover:text-green-400 transition-colors">About</a>
          </div>
          <button 
            onClick={onLoginClick}
            className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-gray-700"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-20 pb-32 px-6 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-green-500/10 rounded-full blur-3xl -z-10 opacity-30" />
        
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            v2.0 Now Live
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-white">
            The Ultimate <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">On-Chain Sniper</span>
          </h1>
          
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Dominate the market with AI-powered signals, instant rug checks, and millisecond-latency auto-buys on Solana & EVM chains.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button 
              onClick={onLoginClick}
              className="w-full sm:w-auto px-8 py-4 bg-green-500 hover:bg-green-400 text-black font-bold rounded-xl shadow-xl shadow-green-500/20 transition-all transform hover:scale-105 flex items-center justify-center gap-2"
            >
              Launch Dashboard <ArrowRight size={20} />
            </button>
            <button 
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              data-testid="button-documentation"
              className="w-full sm:w-auto px-8 py-4 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl border border-gray-800 transition-all flex items-center justify-center gap-2"
            >
              View Documentation
            </button>
          </div>

          <div className="pt-12 flex items-center justify-center gap-8 text-gray-500 grayscale opacity-60">
            {/* Fake Logos for Social Proof */}
            <div className="flex items-center gap-2 font-bold text-lg"><Zap size={18} /> SOLANA</div>
            <div className="flex items-center gap-2 font-bold text-lg"><ShieldCheck size={18} /> ETHEREUM</div>
            <div className="flex items-center gap-2 font-bold text-lg"><TrendingUp size={18} /> BASE</div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-24 px-6 bg-gray-900/50 border-y border-gray-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold text-white">Everything you need to win</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Stop trading blind. Our suite of tools gives you the unfair advantage you've been looking for.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<Zap className="text-yellow-400" />}
              title="Lightning Sniper"
              desc="Execute trades in milliseconds. Beat the crowd to every new launch with our optimized node clusters."
            />
            <FeatureCard 
              icon={<ShieldCheck className="text-green-400" />}
              title="Instant Rug Check"
              desc="Automatically filter out honeypots, unlocked LPs, and malicious contracts before you buy."
            />
            <FeatureCard 
              icon={<TrendingUp className="text-blue-400" />}
              title="Auto TP/SL"
              desc="Set it and forget it. Trailing stop-losses and multi-stage take-profits manage your positions 24/7."
            />
            <FeatureCard 
              icon={<BrainCircuit className="text-purple-400" />}
              title="AI Signals"
              desc="Our ML models analyze volume patterns to predict pumps before they happen with 87% accuracy."
            />
            <FeatureCard 
              icon={<History className="text-orange-400" />}
              title="Strategy Backtest"
              desc="Simulate your sniper settings against historical data to optimize your win-rate risk-free."
            />
            <FeatureCard 
              icon={<Users className="text-pink-400" />}
              title="Copy Trading"
              desc="Track profitable wallets and mirror their moves instantly. Follow the smart money."
            />
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold text-white">Simple, Transparent Pricing</h2>
            <p className="text-gray-400">Start for free, upgrade for power.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <PricingCard 
              title="Starter" 
              price="$0" 
              features={["Basic Sniper", "Manual Rug Check", "1 Wallet Watch", "Standard Speed"]} 
              onAction={onLoginClick}
            />
            <PricingCard 
              title="Pro" 
              price="$49" 
              featured={true}
              features={["Lightning Sniper", "Auto Rug Check", "Unlimted Wallets", "Priority Nodes", "Copy Trading"]} 
              onAction={onLoginClick}
            />
            <PricingCard 
              title="Agency" 
              price="$299" 
              features={["Everything in Pro", "Dedicated Node", "API Access", "White-label Reports", "24/7 Support"]} 
              onAction={onLoginClick}
            />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-gray-950 border-t border-gray-800 py-12 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center text-black font-bold text-xs">D</div>
              <span className="text-lg font-bold text-white">DashApp</span>
            </div>
            <p className="text-gray-500 text-sm max-w-xs">
              The most advanced on-chain analytics and trading terminal for professional DeFi traders.
            </p>
            <div className="flex gap-4 text-gray-400">
              <Twitter size={20} className="hover:text-white cursor-pointer" />
              <Github size={20} className="hover:text-white cursor-pointer" />
              <Disc size={20} className="hover:text-white cursor-pointer" />
            </div>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="hover:text-green-400 cursor-pointer">Sniper Bot</li>
              <li className="hover:text-green-400 cursor-pointer">Copy Trade</li>
              <li className="hover:text-green-400 cursor-pointer">Scanner</li>
              <li className="hover:text-green-400 cursor-pointer">Mobile App</li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold text-white mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="hover:text-green-400 cursor-pointer">Privacy Policy</li>
              <li className="hover:text-green-400 cursor-pointer">Terms of Service</li>
              <li className="hover:text-green-400 cursor-pointer">Disclaimer</li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto pt-8 border-t border-gray-900 text-center text-gray-600 text-sm">
          © 2025 DashApp Inc. All rights reserved. Not financial advice.
        </div>
      </footer>
    </div>
  );
}

// --- SUBCOMPONENTS ---

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-6 hover:border-green-500/50 transition-colors group">
      <div className="w-12 h-12 bg-gray-900 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <p className="text-gray-400 leading-relaxed text-sm">
        {desc}
      </p>
    </div>
  );
}

function PricingCard({ title, price, features, featured = false, onAction }: { title: string, price: string, features: string[], featured?: boolean, onAction: () => void }) {
  return (
    <div className={`relative rounded-2xl p-8 border ${featured ? 'bg-gray-900 border-green-500 shadow-2xl shadow-green-500/10' : 'bg-gray-950 border-gray-800'}`}>
      {featured && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
          Most Popular
        </div>
      )}
      
      <div className="mb-8">
        <h3 className="text-lg font-medium text-gray-400 mb-2">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold text-white">{price}</span>
          <span className="text-gray-500">/month</span>
        </div>
      </div>
      
      <ul className="space-y-4 mb-8">
        {features.map((feat, i) => (
          <li key={i} className="flex items-center gap-3 text-sm text-gray-300">
            <CheckCircle2 size={16} className="text-green-500 shrink-0" />
            {feat}
          </li>
        ))}
      </ul>
      
      <button 
        onClick={onAction}
        className={`w-full py-3 rounded-xl font-bold transition-all ${featured ? 'bg-green-500 hover:bg-green-400 text-black' : 'bg-gray-800 hover:bg-gray-700 text-white'}`}
      >
        Get Started
      </button>
    </div>
  );
}
