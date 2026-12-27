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
        canvas: "#f7f7f5",
        surface: "#ffffff",
        raised: "#f1f1ee",
        ink: {
          DEFAULT: "#141413",
          secondary: "#4a4a46",
          muted: "#6d6d68",
        },
        line: {
          DEFAULT: "rgba(20, 20, 19, 0.09)",
          strong: "rgba(20, 20, 19, 0.16)",
        },
        signal: {
          DEFAULT: "#b91c1c",
          hover: "#991b1b",
          soft: "#fef2f2",
          border: "rgba(185, 28, 28, 0.22)",
        },
        positive: {
          DEFAULT: "#15803d",
          soft: "#f0fdf4",
          border: "rgba(21, 128, 61, 0.22)",
        },
        caution: {
          DEFAULT: "#a16207",
          soft: "#fefce8",
          border: "rgba(161, 98, 7, 0.24)",
        },
      },
      fontFamily: {
        sans: ["var(--font-ibm-plex-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-ibm-plex-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(20, 20, 19, 0.05)",
        float: "0 8px 24px rgba(20, 20, 19, 0.08)",
      },
      transitionTimingFunction: {
        ease: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
