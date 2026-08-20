/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#173C2E",
          light: "#2A5A44",
          dark: "#0D2620",
        },
        moss: {
          DEFAULT: "#8FBF9F",
          light: "#C3E1CC",
        },
        amber: {
          DEFAULT: "#E0A93E",
          dark: "#B9822B",
        },
        paper: "#F5F4EF",
        ink: "#141712",
        slate: {
          soft: "#5C665F",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      borderRadius: {
        sm: "4px",
      },
    },
  },
  plugins: [],
};
