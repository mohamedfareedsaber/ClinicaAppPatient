/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#1780B0',
          50: 'rgb(var(--color-brand-50) / <alpha-value>)',
          100: 'rgb(var(--color-brand-100) / <alpha-value>)',
          200: 'rgb(var(--color-brand-200) / <alpha-value>)',
          300: '#7EC8E6',
          400: '#4BAFD4',
          500: '#2B96C4',
          600: '#1780B0',
          700: '#0F6A96',
          800: '#0A4A73',
          900: '#06315B',
          950: '#03101C'
        },
        clinical: {
          50: 'rgb(var(--color-clinical-50) / <alpha-value>)',
          100: 'rgb(var(--color-clinical-100) / <alpha-value>)',
          300: 'rgb(var(--color-clinical-300) / <alpha-value>)',
          500: 'rgb(var(--color-clinical-500) / <alpha-value>)',
          600: 'rgb(var(--color-clinical-600) / <alpha-value>)',
          700: 'rgb(var(--color-clinical-700) / <alpha-value>)'
        },
        red: {
          50: 'rgb(var(--color-danger-50) / <alpha-value>)',
          100: 'rgb(var(--color-danger-100) / <alpha-value>)'
        },
        amber: {
          50: 'rgb(var(--color-warning-50) / <alpha-value>)',
          100: 'rgb(var(--color-warning-100) / <alpha-value>)',
          200: 'rgb(var(--color-warning-200) / <alpha-value>)',
          300: 'rgb(var(--color-warning-300) / <alpha-value>)',
          700: 'rgb(var(--color-warning-700) / <alpha-value>)',
          800: 'rgb(var(--color-warning-800) / <alpha-value>)'
        },
        ink: {
          primary: 'rgb(var(--color-ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--color-ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--color-ink-muted) / <alpha-value>)'
        },
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        elevated: 'rgb(var(--color-elevated) / <alpha-value>)',
        muted: 'rgb(var(--color-muted) / <alpha-value>)',
        line: 'rgb(var(--color-line) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        coral: '#FF826B'
      },
      fontFamily: {
        alexandria: ['Alexandria'],
        'alexandria-medium': ['AlexandriaMedium'],
        'alexandria-semibold': ['AlexandriaSemiBold'],
        'alexandria-bold': ['AlexandriaBold']
      },
      borderRadius: {
        card: '32px',
        control: '20px',
        bubble: '40px',
        pill: '999px'
      },
      fontSize: {
        display: ['28px', { lineHeight: '34px', fontWeight: '700' }],
        title: ['22px', { lineHeight: '28px', fontWeight: '700' }],
        headline: ['17px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['14px', { lineHeight: '22px' }],
        caption: ['12px', { lineHeight: '18px' }],
        micro: ['10px', { lineHeight: '14px', letterSpacing: '0.6px' }]
      },
      spacing: {
        '4.5': '18px',
        '5.5': '22px',
        '6.5': '26px'
      },
      boxShadow: {
        soft: '0 12px 28px rgba(6, 49, 91, 0.08)',
        lift: '0 16px 36px rgba(23, 128, 176, 0.16)'
      }
    }
  },
  plugins: []
};
