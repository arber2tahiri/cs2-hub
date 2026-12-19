import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#090B10",
        surface: "#0E1219",
        card: "#121720",
        accent: {
          DEFAULT: "#FF6B35",
          hover: "#FF8A50",
          muted: "rgba(255,107,53,0.12)",
          soft: "rgba(255,107,53,0.06)",
        },
        ink: "#F7F8FA",
        muted: "#9AA2AF",
        live: "#E5484D",
        line: "#232A35",
        elevated: "#181E28",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-barlow)", "var(--font-inter)", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 32px rgba(255,107,53,0.10)",
        card: "0 16px 40px rgba(0,0,0,0.32)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(9,11,16,0) 0%, #090B10 85%), linear-gradient(rgba(35,42,53,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(35,42,53,0.28) 1px, transparent 1px)",
        "accent-sheen":
          "radial-gradient(60% 80% at 50% 0%, rgba(255,107,53,0.10) 0%, rgba(255,107,53,0) 70%)",
      },
      backgroundSize: {
        grid: "56px 56px, 56px 56px, auto",
      },
      keyframes: {
        "pulse-live": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.85)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-700px 0" },
          "100%": { backgroundPosition: "700px 0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "pulse-live": "pulse-live 1.4s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
        "fade-up": "fade-up 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
