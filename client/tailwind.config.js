/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm hospitality-leaning identity, tuned for dense daily operations.
        espresso: {
          DEFAULT: '#26201d',
          50: '#f6f4f2',
          700: '#3a302b',
          800: '#2e2521',
          900: '#26201d',
        },
        canvas: '#faf8f5',
        ember: {
          DEFAULT: '#c2410c',
          50: '#fdf3ec',
          100: '#fbe3d3',
          500: '#e2570f',
          600: '#c2410c',
          700: '#9a3412',
        },
        basil: {
          DEFAULT: '#15803d',
          50: '#edf7f0',
          100: '#d3ead9',
          600: '#15803d',
          700: '#166534',
        },
        clay: '#b91c1c',
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(38, 32, 29, 0.04), 0 4px 16px rgba(38, 32, 29, 0.06)',
        pop: '0 8px 30px rgba(38, 32, 29, 0.12)',
      },
      borderRadius: {
        xl: '0.875rem',
      },
    },
  },
  plugins: [],
};
