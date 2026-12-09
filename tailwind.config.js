/** @type {import('tailwindcss').Config} */
// Luxury editorial palette. `primary` is a champagne/bronze scale (600+ pass
// AA on white for text and white-on-fill), `secondary` is a warm stone scale.
// Remapping these two scales restyles every existing page, dashboard included.
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FAF6EE',
          100: '#F3EADA',
          200: '#E6D4B3',
          300: '#D4B888',
          400: '#C19F68',
          500: '#A9864F',
          600: '#866737',
          700: '#6E542D',
          800: '#5A4426',
          900: '#47361F',
          950: '#2A1F12',
        },
        secondary: {
          50: '#FAF8F4',
          100: '#F3F0EA',
          200: '#E6E1D8',
          300: '#D2CBBF',
          400: '#A39B90',
          500: '#776F66',
          600: '#5C564F',
          700: '#45403A',
          750: '#36322D',
          800: '#2A2724',
          900: '#1A1816',
          950: '#100F0E',
        },
        ink: '#141210',
        ivory: '#FAF8F4',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      borderRadius: {
        DEFAULT: '2px',
        md: '2px',
        lg: '3px',
        xl: '4px',
        '2xl': '6px',
      },
      boxShadow: {
        // Hairlines instead of drop shadows.
        sm: '0 0 0 1px var(--hairline)',
        DEFAULT: '0 0 0 1px var(--hairline)',
        md: '0 0 0 1px var(--hairline)',
        lg: '0 0 0 1px var(--hairline-strong)',
        xl: '0 0 0 1px var(--hairline-strong), 0 12px 32px -16px rgba(20,18,16,.25)',
        '2xl': '0 0 0 1px var(--hairline-strong), 0 24px 48px -24px rgba(20,18,16,.3)',
      },
      letterSpacing: {
        luxe: '0.18em',
      },
    },
  },
  plugins: [],
};
