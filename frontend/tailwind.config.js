/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#123B75', 950: '#0A2347', 900: '#0C2C5C', 800: '#123B75', 700: '#1A4B8F', 600: '#2459A8' },
        sky: { DEFAULT: '#2F80ED', 50: '#EAF2FE', 100: '#D6E6FC', 200: '#B0CEF9', 600: '#2370D6' },
        cyanx: '#22D3EE',
        mist: '#F4F7FC',
        ink: { DEFAULT: '#172B4D', soft: '#5E6C84', faint: '#8993A4' },
        line: '#E1E8F4',
      },
      fontFamily: { sans: ['"Manrope Variable"', '"Noto Sans Telugu"', '"Nirmala UI"', 'Gautami', 'system-ui', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 2px rgba(18,59,117,.05), 0 4px 16px -6px rgba(18,59,117,.10)',
        pop: '0 12px 40px -8px rgba(12,44,92,.28)',
      },
    },
  },
  plugins: [],
};
