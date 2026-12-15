import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        tail: {
          primary: "#3C50E0",
          "primary-hover": "#3142C6",
          secondary: "#80CAEE",
          sidebar: "#1C2434",
          "sidebar-hover": "#333A48",
          "body-light": "#F1F5F9",
          "body-dark": "#1A222C",
          "card-dark": "#24303F",
          "stroke-light": "#E2E8F0",
          "stroke-dark": "#2E3A47",
          "text-dark": "#1C2434",
          "text-muted": "#64748B",
          "text-dark-muted": "#AEB7C0",
          success: "#10B981",
          warning: "#F59E0B",
          danger: "#EF4444",
        },
      },
      boxShadow: {
        card: "0px 1px 3px rgba(0, 0, 0, 0.06), 0px 1px 2px rgba(0, 0, 0, 0.04)",
        "card-hover":
          "0px 10px 25px -5px rgba(28, 36, 52, 0.08), 0px 4px 10px -2px rgba(28, 36, 52, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
