/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    "./scripts/postcss-storefront.cjs": {},
  },
};

export default config;
