import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        nexus: {
          bg: "#0B0F14",
          panel: "#111827",
          cyan: "#22D3EE",
          purple: "#8B5CF6",
          success: "#34D399",
          warning: "#FBBF24",
          danger: "#F87171"
        }
      },
      boxShadow: {
        hud: "0 18px 44px rgba(0, 0, 0, 0.28)",
        "hud-strong": "0 22px 54px rgba(0, 0, 0, 0.34)"
      }
    }
  },
  plugins: []
};

export default config;
