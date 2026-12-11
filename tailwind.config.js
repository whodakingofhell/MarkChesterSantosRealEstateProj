/** @type {import('tailwindcss').Config} */
// Luxury editorial palette. `primary` is a champagne/bronze scale (600+ pass
// AA on white for text and white-on-fill), `secondary` is a warm stone scale.
// Remapping these two scales restyles every existing page, dashboard included.
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      // Focus ring = colorway --color-focus-ring (replaces Tailwind's stock blue).
      ringColor: { DEFAULT: '#4D7F6A' },
      colors: {
        // Evergreen colorway: deep evergreen (`primary`) on ivory, warm neutral
        // scale (`secondary`). Brass spark lives in globals.css for rules and icons only.
        primary: {
          50: '#F4F8F6',
          100: '#E6F1EB',
          200: '#C3E6D4',
          300: '#A0D3BA',
          400: '#7EB89D',
          500: '#629C83',
          600: '#4D7F6A',
          700: '#3E6455',
          800: '#304A40',
          900: '#22322B',
          950: '#131C18',
        },
        secondary: {
          50: '#F9F7EF',
          100: '#F0EEE7',
          200: '#DFDCD5',
          300: '#C9C5BC',
          400: '#ADA9A0',
          500: '#5E5A52',
          600: '#4F4B44',
          700: '#47433B',
          750: '#3A362F',
          800: '#1C1912',
          900: '#120F09',
          950: '#0C0A06',
        },
        ink: '#1B1914',
        ivory: '#F9F7EF',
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
        xl: '0 0 0 1px var(--hairline-strong), 0 12px 32px -16px rgba(27,25,20,.25)',
        '2xl': '0 0 0 1px var(--hairline-strong), 0 24px 48px -24px rgba(27,25,20,.3)',
      },
      letterSpacing: {
        luxe: '0.18em',
      },
    },
  },
  plugins: [],
};
