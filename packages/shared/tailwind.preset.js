import animate from "tailwindcss-animate";

const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name) => ({
  DEFAULT: token(name),
  foreground: token(`${name}-foreground`),
});

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}", "../../packages/shared/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Pretendard Variable", "Pretendard", "system-ui", "sans-serif"],
        // 카드의 단어와 예문 글꼴은 언어마다 달라서 각 앱의 index.css가 정한다
        word: "var(--font-word, inherit)",
        sentence: "var(--font-sentence, inherit)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        background: token("background"),
        foreground: token("foreground"),
        card: pair("card"),
        popover: pair("popover"),
        primary: pair("primary"),
        secondary: pair("secondary"),
        muted: pair("muted"),
        accent: pair("accent"),
        destructive: pair("destructive"),
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        level: {
          DEFAULT: "var(--level)",
          foreground: "var(--level-foreground)",
        },
      },
    },
  },
  plugins: [animate],
};
