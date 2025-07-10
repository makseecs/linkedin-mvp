/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./frontend/app/**/*.{js,ts,jsx,tsx}",
    "./frontend/components/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': 'var(--primary-color)',
        'secondary': 'var(--secondary-color)',
        'accent': 'var(--accent-color)',
        'text-primary': 'var(--text-color)',
        'text-secondary': 'var(--text-secondary-color)',
        'border-color': 'var(--border-color)',
        'success': 'var(--success-color)',
        'error': 'var(--error-color)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Using Inter font as specified in layout
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'), // For better default form styles
  ],
};
