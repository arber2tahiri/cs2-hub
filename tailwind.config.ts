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
        bg: "#0B0E13",
        surface: "#11161E",
        card: "#151A22",
        accent: {
          DEFAULT: "#F0B90B",
          hover: "#FFD028",
          muted: "rgba(240,185,11,0.12)",
        },
        ink: "#FFFFFF",
        muted: "#9299A5",
        live: "#E64B4B",
        line: "#252C37",
        elevated: "#1A2029",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-barlow)", "var(--font-inter)", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px rgba(240,185,11,0.10)",
        card: "0 10px 30px rgba(0,0,0,0.25)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(11,14,19,0) 0%, #0B0E13 85%), linear-gradient(rgba(37,44,55,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(37,44,55,0.35) 1px, transparent 1px)",
        "accent-sheen":
          "radial-gradient(60% 80% at 50% 0%, rgba(240,185,11,0.14) 0%, rgba(240,185,11,0) 70%)",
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
