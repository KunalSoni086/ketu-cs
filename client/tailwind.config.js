/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        velvet: { DEFAULT: '#542536', deep: '#351722' },
        cream: { DEFAULT: '#F8F3E9', light: '#FFFDF8' },
        gold: { DEFAULT: '#C6A15B', dark: '#A8843F' },
        ink: '#34262A',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 28px -12px rgba(53, 23, 34, 0.25)',
        lift: '0 18px 50px -16px rgba(53, 23, 34, 0.4)',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pop: { '0%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.12)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        fadeIn: 'fadeIn 0.2s ease-out',
        slideUp: 'slideUp 0.25s ease-out',
        pop: 'pop 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
