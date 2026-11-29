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
        paper: "#F6F3EA",
        stone: "#ECE8DD",
        screentone: "#DFDBD0",
        ink: "#171717",
        muted: "#57554E",
        rule: "#B8B5AE",
        crimson: "#C1121F",
        "crimson-dark": "#8F1019",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        manga: "4px 4px 0px #171717",
        "manga-sm": "3px 3px 0px #171717",
        "manga-lg": "6px 6px 0px #171717",
        "manga-red": "4px 4px 0px #C1121F",
        "manga-crimson": "4px 4px 0px #C1121F",
      },
    },
  },
  plugins: [],
};
export default config;
