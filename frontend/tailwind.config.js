/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#004995',
          light: '#0066cc',
          dark: '#003570',
        },
        accent: {
          DEFAULT: '#0fb6cf',
          light: '#3ac9df',
          dark: '#0a8fa2',
        },
      },
      screens: {
        'xs': '480px',
      },
    },
  },
  plugins: [],
}

