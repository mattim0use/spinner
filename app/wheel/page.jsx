"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import WinnerWheel from "../../components/WinnerWheel";

export default function WheelPage() {
  const [holders, setHolders] = useState([]);
  const [winner, setWinner] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [holdersRes, winnerRes] = await Promise.all([
        fetch("/api/holders", { cache: "no-store" }),
        fetch("/api/proof", { cache: "no-store" }),
      ]);

      if (!holdersRes.ok) {
        throw new Error("Failed to load holders");
      }
      if (!winnerRes.ok) {
        throw new Error("Failed to draw winner");
      }

      const holdersJson = await holdersRes.json();
      const winnerJson = await winnerRes.json();

      setHolders(holdersJson.holders || []);
      setWinner(winnerJson.winner || "");
    } catch (err) {
      setError(err.message || "Unable to load game data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const hasData = useMemo(() => holders && holders.length > 0 && winner, [holders, winner]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 bg-gradient-to-b from-black via-[#060a08] to-[#020202]">
      <div className="w-full max-w-5xl flex flex-col items-center gap-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-extrabold text-neon drop-shadow-[0_0_25px_rgba(0,255,102,0.6)]">
            Solana Weighted Neon Roulette
          </h1>
          <p className="text-sm text-gray-300">
            Every token counts. Neon glow. Provable randomness.
          </p>
        </div>

        {error && (
          <div className="w-full max-w-xl rounded-xl border border-red-500/40 bg-red-900/30 px-4 py-3 text-red-100 text-sm">
            {error}
          </div>
        )}

        <div className="glass-card rounded-2xl p-4 md:p-8 w-full max-w-4xl">
          <div className="flex flex-col items-center gap-6">
            {loading && (
              <div className="flex flex-col items-center gap-3 text-gray-300">
                <div className="h-12 w-12 rounded-full border-2 border-neon border-t-transparent animate-spin" />
                <p>Loading on-chain holders and drawing winner...</p>
              </div>
            )}

            {!loading && !hasData && (
              <div className="text-center text-gray-200">
                No holder data available. Try spinning again.
              </div>
            )}

            {hasData && (
              <WinnerWheel
                holders={holders}
                winner={winner}
                onSpinAgain={fetchData}
              />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

