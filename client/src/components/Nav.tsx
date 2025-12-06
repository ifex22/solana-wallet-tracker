import React from "react";

interface Props {
  page: string;
  setPage: (p: string) => void;
}

export default function Nav({ page, setPage }: Props) {
  const tabs = [
    "dashboard",
    "whales",
    "trending",
    "tokens",
    "meme",
    "feed",
    "copytrade",
  ];

  return (
    <nav className="flex gap-2 p-3 bg-gray-900 border-b border-gray-800 sticky top-0 z-10">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => setPage(t)}
          className={`px-3 py-1 rounded-full text-sm ${
            page === t
              ? "bg-green-400 text-black font-bold"
              : "bg-gray-800 text-gray-200"
          }`}
        >
          {t.toUpperCase()}
        </button>
      ))}
    </nav>
  );
}
