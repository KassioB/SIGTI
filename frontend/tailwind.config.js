import animate from 'tailwindcss-animate'

const token = (name) => `rgb(var(--${name}) / <alpha-value>)`
const status = (name) => ({ DEFAULT: token(name), soft: token(`${name}-soft`), foreground: token(`${name}-foreground`) })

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

/** @type {import('tailwindcss').Config} */
export default {
  // shadcn/ui: o SIGTI não tem modo escuro; com "class", os estilos dark: só valem com .dark no <html>
  darkMode: ['class'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: token('primary'),
          light: token('primary-light'),
          dark: token('primary-dark'),
          foreground: token('primary-foreground'),
        },
        // Turquesa da marca. No shadcn, `accent` é o fundo de hover: ver scripts/ui-add.mjs
        accent: {
          DEFAULT: token('accent'),
          light: token('accent-light'),
          dark: token('accent-dark'),
          foreground: token('accent-foreground'),
        },
        ink: token('ink'),
        slate: neutral,
        gray: neutral,

        // Tokens semânticos do shadcn/ui (valores em src/index.css)
        background: token('background'),
        foreground: token('foreground'),
        card: {
          DEFAULT: token('card'),
          foreground: token('card-foreground'),
        },
        popover: {
          DEFAULT: token('popover'),
          foreground: token('popover-foreground'),
        },
        secondary: {
          DEFAULT: token('secondary'),
          foreground: token('secondary-foreground'),
        },
        muted: {
          DEFAULT: token('muted'),
          foreground: token('muted-foreground'),
        },
        destructive: {
          DEFAULT: token('destructive'),
          foreground: token('destructive-foreground'),
        },
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
        // Status dos chamados (valores em src/index.css): bg-critical-soft, text-critical-foreground, bg-critical...
        critical: status('critical'),
        high: status('high'),
        medium: status('medium'),
        waiting: status('waiting'),
        success: status('success'),
        chart: {
          1: token('chart-1'),
          2: token('chart-2'),
          3: token('chart-3'),
          4: token('chart-4'),
          5: token('chart-5'),
        },
      },
      // Com --radius: 0.5rem, rounded-lg e rounded-md ficam iguais ao padrão do Tailwind
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [animate],
}
