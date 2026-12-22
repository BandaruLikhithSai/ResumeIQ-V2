/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef3ff', 100: '#dce6ff', 200: '#bfd0ff', 300: '#93adfa', 400: '#6384f0',
          500: '#4063df', 600: '#2f4fc4', 700: '#27419f', 800: '#23397f', 900: '#1f3166',
        },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
