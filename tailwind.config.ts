import type { Config } from 'tailwindcss'

/**
 * Central BiteWise design tokens.
 * Values follow docs/DESIGN_SYSTEM.md. shadcn/ui semantic colours are mapped
 * to CSS custom properties defined in src/index.css.
 */
const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        ring: 'hsl(var(--ring) / <alpha-value>)',
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
          50: '#EFF7F3',
          100: '#D8EBE2',
          600: '#2D6A4F',
          700: '#245842',
          800: '#1B4332',
          900: '#123627',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
          foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
          foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
          foreground: 'hsl(var(--muted-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover) / <alpha-value>)',
          foreground: 'hsl(var(--popover-foreground) / <alpha-value>)',
        },
        card: {
          DEFAULT: 'hsl(var(--card) / <alpha-value>)',
          foreground: 'hsl(var(--card-foreground) / <alpha-value>)',
        },
        // Bold Malaysian food-tech accents for the internal app pages
        // (2026-12 UI refresh). The public landing/login/signup pages keep
        // the original editorial palette; these tokens are additive and
        // never override the tokens above.
        chilli: {
          50: '#FDECEC',
          100: '#FBD8D5',
          200: '#F5B3AE',
          500: '#E5383B',
          600: '#D02F2C',
          700: '#B4231C',
        },
        turmeric: {
          100: '#FFF3D6',
          200: '#FFE29A',
          300: '#FFD166',
          400: '#F5B301',
          500: '#E89A0C',
          600: '#B45309',
        },
        mango: '#FFA94D',
        ivory: '#FBF7EF',
        charcoal: '#1E2722',
        forest: '#173F2E',
        sage: {
          DEFAULT: '#A9BCA6',
          light: '#E7EEE4',
          deep: '#6E8A71',
        },
        terracotta: {
          DEFAULT: '#C76F4E',
          deep: '#98482D',
        },
        cream: '#FFF8ED',
        lime: {
          DEFAULT: '#A3E635',
          dark: '#7CB518',
        },
        mint: '#D9F2E6',
        peach: '#FFE3C2',
        ink: '#17201B',
        subtle: '#66736B',
        surface: '#FFFFFF',
        canvas: '#F4F7F2',
        'border-soft': '#DDE5DC',
        'border-strong': '#BFC9BF',
        success: {
          DEFAULT: '#2C7749',
          bg: '#E8F5EC',
        },
        warning: {
          DEFAULT: '#B7791F',
          bg: '#FFF4D6',
        },
        danger: {
          DEFAULT: '#B42318',
          bg: '#FDECEA',
        },
        info: {
          DEFAULT: '#2563EB',
          bg: '#EAF2FF',
        },
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Fraunces Variable', 'Georgia', 'Cambria', 'serif'],
      },
      fontSize: {
        hero: [
          'clamp(2.75rem, 6vw, 5.25rem)',
          { lineHeight: '0.98', letterSpacing: '-0.035em' },
        ],
        section: [
          'clamp(2rem, 4vw, 3.25rem)',
          { lineHeight: '1.05', letterSpacing: '-0.025em' },
        ],
        display: ['2.5rem', { lineHeight: '3rem', fontWeight: '700' }],
        h1: ['2rem', { lineHeight: '2.5rem', fontWeight: '700' }],
        h2: ['1.5rem', { lineHeight: '2rem', fontWeight: '650' }],
        h3: ['1.25rem', { lineHeight: '1.75rem', fontWeight: '600' }],
        h4: ['1rem', { lineHeight: '1.5rem', fontWeight: '600' }],
        body: ['1rem', { lineHeight: '1.5rem' }],
        'body-sm': ['0.875rem', { lineHeight: '1.25rem' }],
        label: ['0.875rem', { lineHeight: '1.25rem', fontWeight: '600' }],
        caption: ['0.75rem', { lineHeight: '1rem', fontWeight: '500' }],
        'number-lg': ['1.875rem', { lineHeight: '2.25rem', fontWeight: '700' }],
        'number-md': ['1.25rem', { lineHeight: '1.75rem', fontWeight: '650' }],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '20px',
        '2xl': '28px',
        organic: '46% 54% 58% 42% / 48% 42% 58% 52%',
        'organic-alt': '58% 42% 45% 55% / 52% 58% 42% 48%',
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,32,27,0.05), 0 6px 18px rgba(23,32,27,0.06)',
        raised: '0 8px 24px rgba(23,32,27,0.10)',
        dialog: '0 20px 60px rgba(23,32,27,0.18)',
        editorial: '0 24px 70px rgba(23,55,39,0.16)',
      },
    },
  },
  plugins: [],
}

export default config
