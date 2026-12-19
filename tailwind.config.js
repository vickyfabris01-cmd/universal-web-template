/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './core/**/*.{js,jsx}',
    './modules/**/*.{js,jsx}',
    './examples/**/*.{js,jsx}',
  ],
  theme: { extend: {} },
  plugins: [],
};
