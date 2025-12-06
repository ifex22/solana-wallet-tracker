import React, { useState } from "react";
import { CheckCircle2, Zap, Wallet, ShieldCheck, Building2 } from "lucide-react";
import { Connection, PublicKey, Transaction, SystemProgram } from "@solana/web3.js";
import { subscriptionAPI } from "../lib/api";

export default function Pricing() {
  const [processing, setProcessing] = useState(false);
  
  const handleMetaMaskPayment = async (tier: string) => {
    if (processing) return;
    setProcessing(true);
    
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (!(window as any).ethereum) { 
        alert("MetaMask not found. Please install MetaMask extension."); 
        setProcessing(false);
        return; 
      }
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const accounts = await (window as any).ethereum.request({ method: "eth_requestAccounts" });
      const from = accounts[0];
      
      // TODO: Replace with your actual Ethereum payment wallet address
      const merchant = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"; 
      
      // 0.015 ETH for Pro (~$49), 0.09 ETH for Agency (~$299)
      const amountHex = tier === 'Pro' ? "0x354A6BA7A18000" : "0x13FBE85EDC90000"; 
      
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const txHash = await (window as any).ethereum.request({
        method: "eth_sendTransaction",
        params: [{ from, to: merchant, value: amountHex }] 
      });
      
      // Update subscription on backend
      const plan = tier === 'Pro' ? 'pro' : 'agency';
      await subscriptionAPI.upgrade(plan, txHash);
      
      alert(`✅ Payment Successful!\n\nYour ${tier} plan is now active.\nTX: ${txHash}`);
      window.location.reload(); // Refresh to update UI
    } catch (err) { 
      console.error(err);
      alert("MetaMask payment failed. Please try again."); 
    } finally {
      setProcessing(false);
    }
  };

  const handlePhantomPayment = async (tier: string) => {
    if (processing) return;
    setProcessing(true);
    
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const provider = (window as any).solana;
      if (!provider || !provider.isPhantom) { 
        alert("Phantom Wallet not found. Please install Phantom extension."); 
        setProcessing(false);
        return; 
      }
      
      const resp = await provider.connect();
      const fromPubkey = new PublicKey(resp.publicKey.toString());
      
      // TODO: Replace with your actual Solana payment wallet address
      const merchantWallet = new PublicKey("7xKXtg2CWsoEaaaqVgqarFk3kT3NXzJ9xZwJaYcM9gGQ"); 
      
      const amountSOL = tier === 'Pro' ? 0.25 : 1.5;
      const lamports = Math.floor(amountSOL * 1_000_000_000);
      
      const connection = new Connection("https://api.mainnet-beta.solana.com");
      
      const tx = new Transaction().add(
        SystemProgram.transfer({ fromPubkey, toPubkey: merchantWallet, lamports })
      );
      
      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = fromPubkey;
      
      const signed = await provider.signTransaction(tx);
      const txid = await connection.sendRawTransaction(signed.serialize());
      
      await connection.confirmTransaction(txid);
      
      // Update subscription on backend
      const plan = tier === 'Pro' ? 'pro' : 'agency';
      await subscriptionAPI.upgrade(plan, txid);
      
      alert(`✅ Payment Successful!\n\nYour ${tier} plan is now active.\nTXID: ${txid}`);
      window.location.reload(); // Refresh to update UI
    } catch (err) { 
      console.error(err);
      alert("Phantom payment failed. Please ensure you have sufficient SOL."); 
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 py-20 px-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-16 space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-600">
            Unlock Pro Features
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Choose the plan that fits your trading style. Upgrade to Pro to unlock the full power of the Sniper Bot.
          </p>
        </div>

        {/* Pricing Grid */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          
          {/* Free Tier */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 flex flex-col">
            <div className="mb-8">
              <div className="text-gray-400 font-medium mb-2">Starter</div>
              <div className="text-4xl font-bold text-white">Free</div>
              <p className="text-sm text-gray-500 mt-2">Perfect for monitoring.</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem text="Manual Rug Check" />
              <FeatureItem text="1 Wallet Watchlist" />
              <FeatureItem text="Standard Speed Nodes" />
              <FeatureItem text="Public Leaderboard" />
              <FeatureItem text="No Auto-Sniper" disabled />
            </ul>

            <button className="w-full py-3 rounded-xl font-bold bg-gray-800 hover:bg-gray-700 text-white transition-colors">
              Current Plan
            </button>
          </div>

          {/* Pro Tier */}
          <div className="relative bg-gray-900 border border-green-500 shadow-2xl shadow-green-500/10 rounded-2xl p-8 flex flex-col transform md:-translate-y-4">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-green-500 text-black text-xs font-bold px-4 py-1 rounded-full uppercase tracking-wider">
              Most Popular
            </div>

            <div className="mb-8">
              <div className="text-green-400 font-medium mb-2 flex items-center gap-2">
                <Zap size={16} /> Pro Trader
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold text-white">$49</span>
                <span className="text-gray-500">/month</span>
              </div>
              <p className="text-sm text-gray-500 mt-2">Full sniper automation.</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem text="Lightning Sniper Bot" highlighted />
              <FeatureItem text="Auto Rug Checker" />
              <FeatureItem text="Unlimited Wallets" />
              <FeatureItem text="Copy Trading (5 max)" />
              <FeatureItem text="Premium Node Access" />
            </ul>

            <div className="space-y-3">
              <button 
                onClick={() => handleMetaMaskPayment('Pro')}
                className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 text-white transition-all flex items-center justify-center gap-2"
              >
                <Wallet size={18} /> Pay with MetaMask
              </button>
              <button 
                onClick={() => handlePhantomPayment('Pro')}
                className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white transition-all flex items-center justify-center gap-2"
              >
                <ShieldCheck size={18} /> Pay with Phantom
              </button>
            </div>
          </div>

          {/* Agency Tier */}
          <div className="bg-gray-900 border border-purple-500/50 rounded-2xl p-8 flex flex-col">
            <div className="mb-8">
              <div className="text-purple-400 font-medium mb-2 flex items-center gap-2">
                <Building2 size={16} /> Agency
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold text-white">$299</span>
                <span className="text-gray-500">/month</span>
              </div>
              <p className="text-sm text-gray-500 mt-2">For teams & power users.</p>
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              <FeatureItem text="Everything in Pro" highlighted />
              <FeatureItem text="Unlimited Copy Trading" />
              <FeatureItem text="Multi-Wallet Management" />
              <FeatureItem text="Priority Support 24/7" />
              <FeatureItem text="Private Node Cluster" />
              <FeatureItem text="API Access" />
              <FeatureItem text="White-Label Options" />
            </ul>

            <div className="space-y-3">
              <button 
                onClick={() => handleMetaMaskPayment('Agency')}
                className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white transition-all flex items-center justify-center gap-2"
              >
                <Wallet size={18} /> Pay with MetaMask
              </button>
              <button 
                onClick={() => handlePhantomPayment('Agency')}
                className="w-full py-3 rounded-xl font-bold bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white transition-all flex items-center justify-center gap-2"
              >
                <ShieldCheck size={18} /> Pay with Phantom
              </button>
            </div>
          </div>

        </div>

        {/* Trust Badges */}
        <div className="mt-20 text-center border-t border-gray-900 pt-12">
          <p className="text-gray-500 text-sm mb-6">Trusted by 4,000+ traders on Solana & Ethereum</p>
          <div className="flex justify-center gap-8 opacity-40 grayscale">
             {/* Placeholder logos */}
             <div className="font-bold text-xl">METAMASK</div>
             <div className="font-bold text-xl">PHANTOM</div>
             <div className="font-bold text-xl">RAYDIUM</div>
             <div className="font-bold text-xl">UNISWAP</div>
          </div>
        </div>

      </div>
    </div>
  );
}

function FeatureItem({ text, disabled = false, highlighted = false }: { text: string, disabled?: boolean, highlighted?: boolean }) {
  return (
    <li className={`flex items-center gap-3 text-sm ${disabled ? 'text-gray-600' : 'text-gray-300'}`}>
      <CheckCircle2 
        size={16} 
        className={`shrink-0 ${disabled ? 'text-gray-700' : highlighted ? 'text-green-400' : 'text-green-500/70'}`} 
      />
      <span className={disabled ? 'line-through' : ''}>{text}</span>
    </li>
  );
}
