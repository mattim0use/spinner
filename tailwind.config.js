/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./pages/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neon: "#00ff66",
        "dark-bg": "#050608",
      },
      boxShadow: {
        neon: "0 0 30px rgba(0,255,102,0.5)",
        "neon-strong": "0 0 50px rgba(0,255,102,0.75)",
      },
      keyframes: {
        "pulse-neon": {
          "0%, 100%": { boxShadow: "0 0 12px rgba(0,255,102,0.75)" },
          "50%": { boxShadow: "0 0 24px rgba(0,255,102,1)" },
        },
        "pointer-pulse": {
          "0%, 100%": { transform: "translate(-50%, 0) scale(1)" },
          "50%": { transform: "translate(-50%, -2px) scale(1.05)" },
        },
      },
      animation: {
        "pulse-neon": "pulse-neon 1.8s ease-in-out infinite",
        "pointer-pulse": "pointer-pulse 0.9s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

