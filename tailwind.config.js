/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Restore original AR Web Store palette (#2c3e50 primary, #3498db secondary, #e74c3c accent)
        primary: '#2c3e50',
        secondary: '#3498db',
        accent: '#e74c3c',
        blue: {
          50: '#eef7fc',
          100: '#d7ecf8',
          200: '#b3dbf2',
          300: '#81c3e8',
          400: '#52aae0',
          500: '#3498db',
          600: '#3498db',
          700: '#2980b9',
          800: '#216694',
          900: '#1c5378',
          950: '#133750',
        },
        slate: {
          50: '#f8f9fa',
          100: '#e3e8ed',
          200: '#d5dde3',
          300: '#b8c5cf',
          400: '#7f93a3',
          500: '#5a6d7c',
          600: '#415262',
          700: '#34495e',
          800: '#2c3e50',
          900: '#233140',
          950: '#1a252f',
        },
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
