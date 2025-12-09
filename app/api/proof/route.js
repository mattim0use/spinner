export const dynamic = "force-dynamic";

export async function GET() {
  const dummyHolders = Array.from({ length: 20 }).map((_, i) => ({
    address: `DemoHolder${String(i + 1).padStart(2, "0")}aaaaaaaaaaaaaaaaaaaaaa${i + 1}`,
    amount: 5 + (i % 7),
  }));
  const dummyWinner = dummyHolders[0]?.address || "DemoWinnerAddress";

  const sessionToken = process.env.PROOF_SESSION_TOKEN;
  const gameId = process.env.PROOF_GAME_ID || "REPLACE_WITH_GAME_ID";

  if (!sessionToken) {
    // Dev fallback: return dummy winner when no token
    return new Response(
      JSON.stringify({ winner: dummyWinner, mock: true }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!gameId || gameId === "REPLACE_WITH_GAME_ID") {
    // Dev fallback: return dummy winner when no game id
    return new Response(
      JSON.stringify({
        winner: dummyWinner,
        mock: true,
        warning: "Using dummy winner because PROOF_GAME_ID is missing",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const proofRes = await fetch("https://api.proofnetwork.lol/v1/draw", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        gameId,
        seed: Date.now(),
      }),
    });

    if (!proofRes.ok) {
      const text = await proofRes.text();
      return new Response(
        JSON.stringify({ error: "Failed to draw winner", detail: text }),
        { status: proofRes.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const proofJson = await proofRes.json();
    const winner = proofJson?.winner ?? "";

    return new Response(JSON.stringify({ winner }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    // Dev fallback on error
    return new Response(
      JSON.stringify({
        winner: dummyWinner,
        mock: true,
        warning: "Using dummy winner because live draw failed",
        detail: err?.message,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}

