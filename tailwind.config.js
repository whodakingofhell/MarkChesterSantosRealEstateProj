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
        // Royal palette: antique gold (`primary`) on ivory, with a midnight-navy
        // neutral scale (`secondary`). Light end stays warm ivory/parchment;
        // 400+ shifts to navy so muted text, dark mode and footers read royal.
        primary: {
          50: '#FBF7EC',
          100: '#F5EBD3',
          200: '#EAD6A8',
          300: '#DCC07C',
          400: '#C9A55A',
          500: '#B08D45',
          600: '#8C6D2F',
          700: '#725724',
          800: '#5C461F',
          900: '#493819',
          950: '#2B200E',
        },
        secondary: {
          50: '#FBF8F1',
          100: '#F4EFE4',
          200: '#E7E0D1',
          300: '#CFC8BA',
          400: '#8A93A6',
          500: '#5E6880',
          600: '#4A5470',
          700: '#343F5C',
          750: '#283350',
          800: '#1C2741',
          900: '#121B30',
          950: '#0A1122',
        },
        ink: '#14213D',
        ivory: '#FBF8F1',
      },
      // Readable mid-size type: nothing under 13px, body text 15-16px,
      // display sizes capped a step smaller than Tailwind's defaults.
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.25rem' }],
        sm: ['0.9375rem', { lineHeight: '1.5rem' }],
        base: ['1rem', { lineHeight: '1.7rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.8rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.3rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.6rem' }],
        '5xl': ['2.75rem', { lineHeight: '1.1' }],
        '6xl': ['3.25rem', { lineHeight: '1.08' }],
        '7xl': ['3.75rem', { lineHeight: '1.05' }],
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
        xl: '0 0 0 1px var(--hairline-strong), 0 12px 32px -16px rgba(20,33,61,.25)',
        '2xl': '0 0 0 1px var(--hairline-strong), 0 24px 48px -24px rgba(20,33,61,.3)',
      },
      letterSpacing: {
        luxe: '0.18em',
      },
    },
  },
  plugins: [],
};
