import "../globals.css";

export const metadata = {
  title: "Neon Roulette | Solana Weighted Wheel",
  description: "Provable Solana holder roulette with neon casino vibes.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-dark-bg text-white">
        {children}
      </body>
    </html>
  );
}

