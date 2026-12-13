import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F7F5",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#191919",
          muted: "#6B6B6B",
          subtle: "#9A9A9A",
        },
        brand: {
          DEFAULT: "#6D4AFF",
          hover: "#5B38E8",
          soft: "#F3EFFF",
          border: "#DDD4FF",
        },
        border: {
          DEFAULT: "#E6E6E3",
          strong: "#D1D1CD",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: [
          "Plus Jakarta Sans",
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
      },
      boxShadow: {
        xs: "0 1px 2px rgba(25, 25, 25, 0.04)",
        card: "0 1px 2px rgba(25, 25, 25, 0.04), 0 4px 14px rgba(25, 25, 25, 0.03)",
        elevated: "0 12px 32px rgba(25, 25, 25, 0.09), 0 2px 6px rgba(25, 25, 25, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
