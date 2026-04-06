/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#00a884",
        "primary-dark": "#008f6f",
        secondary: "#53bdeb",
        success: "#00a884",
        warning: "#ffd279",
        danger: "#f15c6d",
        surface: "#111b21",
        "surface-dark": "#202c33",
        "text-primary": "#e9edef",
        "text-secondary": "#8696a0",
        "wa-green": "#00a884",
        "wa-dark": "#111b21",
        "wa-panel": "#202c33",
        "wa-border": "#2a3942",
        "wa-hover": "#2a3942",
      },
      fontFamily: {
        sans: ["Segoe UI", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderWidth: {
        3: "3px",
      },
    },
  },
  plugins: [],
};
