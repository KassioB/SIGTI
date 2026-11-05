/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

// Neutral scale shared by `slate` and `gray`, so existing classes pick up the new tone
const neutral = {
  50: '#f7f7fa',
  100: '#efeff4',
  200: '#e3e3eb',
  300: '#cdcdd9',
  400: '#9d9db0',
  500: '#6f6f84',
  600: '#55556a',
  700: '#404054',
  800: '#2b2a3d',
  900: '#1c1b2a',
  950: '#12111c',
}

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: token('primary'),
          light: token('primary-light'),
          dark: token('primary-dark'),
        },
        accent: {
          DEFAULT: token('accent'),
          light: token('accent-light'),
          dark: token('accent-dark'),
        },
        ink: token('ink'),
        slate: neutral,
        gray: neutral,
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
