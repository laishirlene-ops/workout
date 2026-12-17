import type { Config } from "tailwindcss";

const v = (name: string) => `var(--color-${name})`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), "surface-raised": v("surface-raised"),
        border: v("border"), "border-input": v("border-input"),
        text: v("text"), "text-muted": v("text-muted"),
        accent: v("accent"), "accent-hover": v("accent-hover"), "on-accent": v("on-accent"),
        reward: v("reward"), "on-reward": v("on-reward"),
        danger: v("danger"), success: v("success"),
        "warning-bg": v("warning-bg"), "warning-text": v("warning-text"),
        "hud-bg": v("hud-bg"), "hud-text": v("hud-text"), "hud-text-muted": v("hud-text-muted"),
        "focus-ring": v("focus-ring"), "focus-ring-hud": v("focus-ring-hud"),
      },
      fontFamily: { sans: "var(--font-sans)" },
      fontSize: {
        xs: ["12px", { lineHeight: "16px", fontWeight: "700" }],
        sm: ["14px", { lineHeight: "20px", fontWeight: "600" }],
        base: ["16px", { lineHeight: "24px", fontWeight: "600" }],
        lg: ["20px", { lineHeight: "28px", fontWeight: "800" }],
        xl: ["28px", { lineHeight: "34px", fontWeight: "800" }],
        display: ["40px", { lineHeight: "44px", fontWeight: "900" }],
        "hud-score": ["56px", { lineHeight: "56px", fontWeight: "900" }],
      },
      borderRadius: {
        sm: "var(--radius-sm)", md: "var(--radius-md)", lg: "var(--radius-lg)",
        xl: "var(--radius-xl)", pill: "var(--radius-pill)",
      },
      boxShadow: { card: "var(--shadow-card)", pop: "var(--shadow-pop)", hud: "var(--shadow-hud)" },
      transitionDuration: { fast: "var(--motion-fast)", base: "var(--motion-base)", slow: "var(--motion-slow)" },
    },
  },
} satisfies Config;
