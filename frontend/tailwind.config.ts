import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#06283B",
          50: "#F0F5F8",
          100: "#D9E4EC",
          700: "#0E3C56",
          800: "#06283B",
          900: "#041C2B",
        },
        teal: {
          DEFAULT: "#087F80",
          50: "#E7F6F5",
          100: "#CCEBE9",
          500: "#00A89D",
          600: "#087F80",
          700: "#004D60",
        },
        brand: {
          navy: "#06283B",
          darkTeal: "#004D60",
          teal: "#087F80",
          accent: "#00A89D",
          gold: "#FFE083",
          goldHover: "#F5D061",
          surface: "#F8FAFC",
          ink: "#102438",
          muted: "#64748B",
          border: "#DCE5EC",
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Tamil"',
          "Inter",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        soft: "0 1px 3px rgba(6, 40, 59, 0.05), 0 4px 14px rgba(6, 40, 59, 0.04)",
        floating:
          "0 12px 32px -8px rgba(6, 40, 59, 0.14), 0 2px 8px -2px rgba(6, 40, 59, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
