import type { Config } from "tailwindcss";

// Golden Hour: tenang, tegas, mudah dibaca saat panik.
// Latar sage-abu pucat, tinta hijau-hitam, merah untuk bahaya, emas untuk waktu yang tersisa.
const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#E9ECE6",
        surface: "#FBFCFA",
        raised: "#DCE2DA",
        ink: {
          DEFAULT: "#101D19",
          secondary: "#33433D",
          muted: "#4F5F59",
        },
        line: {
          DEFAULT: "rgba(16, 29, 25, 0.16)",
          strong: "rgba(16, 29, 25, 0.34)",
        },
        signal: {
          DEFAULT: "#C43118",
          hover: "#A8270F",
          soft: "#FBE7E2",
          border: "rgba(196, 49, 24, 0.38)",
        },
        positive: {
          DEFAULT: "#1F7A55",
          soft: "#DDF1E7",
          border: "rgba(31, 122, 85, 0.38)",
        },
        caution: {
          DEFAULT: "#7A4E06",
          soft: "#FBEFCF",
          border: "rgba(122, 78, 6, 0.42)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "-apple-system", "sans-serif"],
        // Nomor tiket dan nominal memakai huruf body dengan angka tabular.
        mono: ["var(--font-body)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        md: "3px",
        lg: "4px",
        xl: "6px",
      },
      boxShadow: {
        subtle: "none",
        float: "0 0 0 1px rgba(16, 29, 25, 0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
