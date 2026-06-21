import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#0b0f19", 900: "#0f1422", 800: "#162032", 700: "#1a2235", 600: "#2a3a55" },
        cyan: { brand: "#00d9f5" },
        mint: { brand: "#00f5a0" },
        violet: { brand: "#7b61ff" },
        rose: { brand: "#ff5572" },
      },
      fontFamily: {
        display: ["Rajdhani", "ui-sans-serif", "system-ui"],
        sans: ["'Noto Sans SC'", "ui-sans-serif", "system-ui"],
      },
      boxShadow: { glow: "0 0 24px rgba(0,217,245,.35)" },
    },
  },
  plugins: [],
};
export default config;
