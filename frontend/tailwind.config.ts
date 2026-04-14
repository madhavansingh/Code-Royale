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
        void: "#050505",
        surface: "#111111",
        surfaceHover: "#1A1A1A",
        primary: {
          DEFAULT: "#00F0FF",
          glow: "rgba(0, 240, 255, 0.4)"
        },
        accent: {
          DEFAULT: "#FF2E63",
          glow: "rgba(255, 46, 99, 0.4)"
        },
        success: {
          DEFAULT: "#39FF14",
          glow: "rgba(57, 255, 20, 0.4)"
        },
        textMain: "#EAEAEA",
        textMuted: "#888888"
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fade-in 0.5s ease-out',
        'slide-up': 'slide-up 0.5s ease-out',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 15px rgba(0, 240, 255, 0.2)' },
          '50%': { opacity: '.8', boxShadow: '0 0 25px rgba(0, 240, 255, 0.6)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
};
export default config;
