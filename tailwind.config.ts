import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(0 0% 100%)",
        foreground: "hsl(222.2 84% 4.9%)",
        muted: "hsl(210 40% 96.1%)",
        "muted-foreground": "hsl(215.4 16.3% 46.9%)",
        primary: "hsl(221.2 83.2% 53.3%)",
        border: "hsl(214.3 31.8% 91.4%)"
      },
      borderRadius: { "2xl": "1rem" }
    }
  },
  plugins: []
};
export default config;
