import React, { useState } from "react";
import { trendingWallets } from "@/lib/solana";

export default function TrendingPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);

  async function load() {
    const result = await trendingWallets();
    setData(result);
  }

  return (
    <div className="p-4 text-gray-200">
      <h2 className="text-xl font-bold mb-3">Trending Wallets</h2>

      <button className="bg-green-400 text-black px-3 py-1 rounded mb-3" onClick={load}>
        Refresh
      </button>

      <pre className="bg-gray-900 p-3 rounded border border-gray-800 overflow-auto max-h-[600px]">
        {data ? JSON.stringify(data, null, 2) : "Click Refresh"}
      </pre>
    </div>
  );
}
