import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#070D19",
          900: "#0F172A",
          800: "#1E293B",
          700: "#334155",
          500: "#64748B",
        },
        signal: {
          red: "#DC2626",
          "red-soft": "#FEF2F2",
          amber: "#D97706",
          "amber-soft": "#FFFBEB",
          emerald: "#059669",
          "emerald-soft": "#ECFDF5",
          blue: "#1D4ED8",
          "blue-soft": "#EFF6FF",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        soft: "0 2px 16px -2px rgba(15, 23, 42, 0.06), 0 1px 4px -1px rgba(15, 23, 42, 0.04)",
        card: "0 8px 32px -8px rgba(15, 23, 42, 0.09), 0 2px 8px -2px rgba(15, 23, 42, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
