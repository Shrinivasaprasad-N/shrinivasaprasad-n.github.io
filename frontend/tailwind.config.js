/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1B274A',
          deep: '#121B35',
          soft: '#243461',
          muted: '#334475',
        },
        sandal: {
          DEFAULT: '#E7D7BA',
          light: '#F4EDE0',
          cream: '#FAF6EE',
          border: '#D6C3A1',
        },
        orange: {
          accent: '#F38C2B',
          hover: '#DD781B',
          soft: '#FDE8D3',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        editorial: '0 20px 50px -24px rgba(27, 39, 74, 0.25)',
        'editorial-lg': '0 32px 70px -28px rgba(18, 27, 53, 0.35)',
        'orange-glow': '0 10px 28px -10px rgba(243, 140, 43, 0.55)',
      },
    },
  },
  plugins: [],
};
