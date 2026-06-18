/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#ECE9E2",
        mist: "#F7F4EE",
        ink: "#1A1A1A",
        accentRed: "#E0493E",
        accentGold: "#B58B2A",
        accentNavy: "#434669",
      },
      boxShadow: {
        card: "12px 12px 0 rgba(26, 26, 26, 0.08)",
      },
      fontFamily: {
        display: ['"Figtree"', '"Hiragino Sans"', "sans-serif"],
        body: ['"Figtree"', '"M PLUS 1p"', '"Hiragino Sans"', "sans-serif"],
      },
      backgroundImage: {
        paper:
          "radial-gradient(circle at top left, rgba(224, 73, 62, 0.12), transparent 30%), radial-gradient(circle at bottom right, rgba(39, 51, 77, 0.1), transparent 28%)",
      },
    },
  },
  plugins: [],
};
