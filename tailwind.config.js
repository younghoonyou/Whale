/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#101E5A',
        secondary: '#5D80B6',
        background: '#F7F8F9',
        surface: '#FFFFFF',
        'text-primary': '#191C1D',
        'text-brand': '#101E5A',
        'text-muted': '#454650',
        'border-light': '#C6C5D1',
        'border-strong': '#ACBDD3',
        'icon-surface': '#EDEEEF',
        'primary-disabled': '#8D97B5',
        ambient: '#D5E3FF',
        subtle: '#F3F4F5',
        divider: '#E1E3E4',
        'text-subtle': '#767681',
        placeholder: '#7C8DA1',
        accent: '#A2C5FF',
        link: '#3B5F93',
        'warning-surface': '#FFDAD6',
        'warning-text': '#93000A',
        rating: '#F59E0B',
        alert: '#BA1A1A',
        success: '#22C55E',
        'status-text': '#001B3C',
      },
      maxWidth: {
        content: '448px',
      },
    },
  },
  plugins: [],
};
