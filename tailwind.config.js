/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Windows 自带、辨识度高、离线可用（另一台 Win 机器也具备）
        display: ['Bahnschrift', 'DIN Alternate', 'Segoe UI', 'sans-serif'],
        mono: ['Cascadia Mono', 'Consolas', 'Lucida Console', 'monospace'],
        sans: ['Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#060912',
          900: '#0a0f1d',
          850: '#101829',
          800: '#162034',
          700: '#22304b',
        },
        accent: {
          DEFAULT: '#5eead4',
          soft: '#2dd4bf',
          deep: '#14b8a6',
          glow: '#99f6e4',
        },
        up: '#ff5d78',   // 涨（红）
        down: '#34d399', // 跌（绿）
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(255,255,255,0.055) inset, 0 -1px 0 0 rgba(0,0,0,0.22) inset, 0 24px 60px -28px rgba(0,0,0,0.75)',
        hero: '0 1px 0 0 rgba(255,255,255,0.085) inset, 0 30px 70px -30px rgba(0,0,0,0.8), 0 0 60px -42px rgba(94,234,212,0.55)',
        chip: '0 1px 0 0 rgba(255,255,255,0.05) inset',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        breathe: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        drift: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '50%': { transform: 'translate(3%, -4%) scale(1.08)' },
        },
        sweep: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) both',
        'rise-in': 'rise-in 0.5s cubic-bezier(0.22,1,0.36,1) both',
        breathe: 'breathe 4s ease-in-out infinite',
        drift: 'drift 18s ease-in-out infinite',
        sweep: 'sweep 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
