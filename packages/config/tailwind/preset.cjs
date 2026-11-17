/** Tailwind preset dùng chung cho web và admin. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf7',
          100: '#d5f5ec',
          200: '#aeead9',
          300: '#79d8c1',
          400: '#43bea4',
          500: '#26a48b',
          600: '#1a8471',
          700: '#176a5d',
          800: '#16554c',
          900: '#154740',
          950: '#062a26',
        },
        accent: {
          400: '#f6a723',
          500: '#ea8c0b',
          600: '#c96b06',
        },
        ink: {
          50: '#f6f7f8',
          100: '#eceef0',
          500: '#5b6670',
          700: '#33404a',
          900: '#111b21',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        card: '0.875rem',
        pill: '9999px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 27, 33, 0.06), 0 8px 24px -12px rgba(17, 27, 33, 0.18)',
      },
      screens: {
        xs: '420px',
      },
    },
  },
};
