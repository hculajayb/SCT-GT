/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        body: ['Barlow', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        base: '#070a10',
        surface: '#0d1117',
        elevated: '#161b24',
        border: '#1e2a38',
        amber: {
          transit: '#f59e0b',
          glow: '#fbbf24',
        },
        transit: {
          bg: '#070a10',
          surface: '#0d1117',
          elevated: '#161b24',
          border: '#1e2a38',
          amber: '#f59e0b',
          green: '#22c55e',
          red: '#ef4444',
          cyan: '#06b6d4',
          text: '#e2e8f0',
          muted: '#64748b',
          subtle: '#334155',
        }
      },
      backgroundImage: {
        'grid-dark': 'linear-gradient(rgba(30,42,56,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(30,42,56,0.4) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-sm': '24px 24px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-up': 'fadeUp 0.4s ease forwards',
        'slide-in': 'slideIn 0.3s ease forwards',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}
