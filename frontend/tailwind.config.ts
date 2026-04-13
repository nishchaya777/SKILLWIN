import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e3a5f',
          50: '#f0f5fa',
          100: '#d9e4f0',
          200: '#b3c9e1',
          300: '#8daed2',
          400: '#5688b8',
          500: '#1e3a5f',
          600: '#1a3354',
          700: '#162c49',
          800: '#12253e',
          900: '#0e1e33',
        },
        danger: {
          DEFAULT: '#e53e3e',
          50: '#fff5f5',
          100: '#fed7d7',
          500: '#e53e3e',
          600: '#c53030',
          700: '#9b2c2c',
        },
        success: {
          DEFAULT: '#38a169',
          50: '#f0fff4',
          100: '#c6f6d5',
          500: '#38a169',
          600: '#2f855a',
          700: '#276749',
        },
        warning: {
          DEFAULT: '#d69e2e',
          50: '#fffff0',
          100: '#fefcbf',
          200: '#fef08a',
          500: '#d69e2e',
          600: '#b7791f',
          700: '#975a16',
          800: '#744210',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        xl: '14px',
      },
    },
  },
  plugins: [],
};

export default config;
