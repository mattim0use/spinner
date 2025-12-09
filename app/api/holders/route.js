export const dynamic = "force-dynamic";

export async function GET() {
  const dummyHolders = Array.from({ length: 20 }).map((_, i) => ({
    address: `DemoHolder${String(i + 1).padStart(2, "0")}aaaaaaaaaaaaaaaaaaaaaa${i + 1}`,
    amount: 5 + (i % 7),
  }));

  const apiKey = process.env.HELIUS_API_KEY;
  const mint = process.env.PUMPFUN_MINT || "REPLACE_WITH_PUMPFUN_MINT";

  if (!apiKey) {
    // Dev fallback: return dummy data when no key
    return new Response(JSON.stringify({ holders: dummyHolders, mock: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!mint || mint === "REPLACE_WITH_PUMPFUN_MINT") {
    // Dev fallback: return dummy data when mint missing
    return new Response(
      JSON.stringify({
        holders: dummyHolders,
        mock: true,
        warning: "Using dummy holders because PUMPFUN_MINT is missing",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const url = `https://api.helius.xyz/v0/token-holders?api-key=${apiKey}&mint=${mint}`;
    const heliusRes = await fetch(url, { cache: "no-store" });

    if (!heliusRes.ok) {
      const text = await heliusRes.text();
      // Dev-friendly fallback on upstream failure
      return new Response(
        JSON.stringify({
          holders: dummyHolders,
          mock: true,
          warning: "Using dummy holders because Helius fetch failed",
          detail: text,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const heliusJson = await heliusRes.json();
    const holders = Array.isArray(heliusJson)
      ? heliusJson.map((h) => ({
          address: h?.owner ?? "",
          amount: Number(h?.amount ?? 0),
        }))
      : [];

    return new Response(JSON.stringify({ holders }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    // Dev fallback on error
    return new Response(
      JSON.stringify({
        holders: dummyHolders,
        mock: true,
        warning: "Using dummy holders because live fetch failed",
        detail: err?.message,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }
}

