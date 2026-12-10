/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        crimson: {
          500: '#ef233c',
          600: '#d90429',
          700: '#9b001c',
          900: '#4a000d',
          950: '#1f0005',
        },
        sbbk: {
          500: '#16a34a',
          600: '#15803d',
        }
      },
      fontFamily: {
        display: ['Oswald', 'Impact', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
};
