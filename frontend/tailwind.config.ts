import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("bg-main"),
        panel: token("bg-secondary"),
        sidebar: token("bg-sidebar"),
        card: token("bg-card"),
        elevated: token("bg-elevated"),
        brand: {
          DEFAULT: token("violet-primary"),
          hover: token("violet-hover"),
          soft: token("violet-soft"),
          deep: token("violet-deep"),
        },
        ink: {
          DEFAULT: token("text-primary"),
          soft: token("text-secondary"),
          muted: token("text-muted"),
        },
        line: token("border"),
        success: token("success"),
        warning: token("warning"),
        danger: token("error"),
      },
      fontFamily: {
        sans: ["'Instrument Sans Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Bricolage Grotesque Variable'", "'Instrument Sans Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        display: ["2.25rem", { lineHeight: "2.75rem", fontWeight: "600", letterSpacing: "-0.02em" }],
        h1: ["1.75rem", { lineHeight: "2.25rem", fontWeight: "600", letterSpacing: "-0.015em" }],
        h2: ["1.375rem", { lineHeight: "1.875rem", fontWeight: "600", letterSpacing: "-0.01em" }],
        h3: ["1.125rem", { lineHeight: "1.625rem", fontWeight: "600" }],
        body: ["0.9375rem", { lineHeight: "1.5rem" }],
        small: ["0.8125rem", { lineHeight: "1.25rem" }],
        caption: ["0.75rem", { lineHeight: "1rem" }],
      },
      borderRadius: { sm: "6px", md: "8px", lg: "12px", xl: "16px" },
      boxShadow: {
        card: "0 1px 2px rgb(0 0 0 / 0.25)",
        menu: "0 8px 24px rgb(0 0 0 / 0.35)",
        dialog: "0 16px 48px rgb(0 0 0 / 0.5)",
      },
      transitionDuration: { fast: "120ms", base: "200ms", slow: "300ms" },
    },
  },
  plugins: [],
};

export default config;
