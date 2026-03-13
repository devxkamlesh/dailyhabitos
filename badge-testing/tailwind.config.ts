import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bronze: {
          light: '#CD7F32',
          DEFAULT: '#B87333',
          dark: '#8B5A2B',
        },
        silver: {
          light: '#E8E8E8',
          DEFAULT: '#C0C0C0',
          dark: '#A8A8A8',
        },
        gold: {
          light: '#FFD700',
          DEFAULT: '#FFA500',
          dark: '#DAA520',
        },
        diamond: {
          light: '#B9F2FF',
          DEFAULT: '#00D4FF',
          dark: '#00BCD4',
        },
        platinum: {
          light: '#F5F5F5',
          DEFAULT: '#E5E4E2',
          dark: '#BCC6CC',
        },
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 3s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
      },
    },
  },
  plugins: [],
}
export default config
