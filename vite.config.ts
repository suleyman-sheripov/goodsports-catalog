import { defineConfig, type HtmlTagDescriptor } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Data and media already live in the folder published by GitHub Pages.
const staticResources: HtmlTagDescriptor[] = [
  { tag: 'link', attrs: { rel: 'icon', href: './media/mobileLogo.svg', type: 'image/svg+xml' } },
  { tag: 'link', attrs: { rel: 'stylesheet', href: './style.css?v=31' } },
  ...['store-data.js', 'catalog.js', 'product-details.js'].map(src => ({
    tag: 'script', attrs: { src: `./${src}`, defer: true },
  })),
];

export default defineConfig(({ command, isPreview }) => ({
  base: '/goodsports-catalog/',
  publicDir: command === 'serve' && !isPreview ? 'docs' : false,
  plugins: [
    react(),
    tailwindcss(),
    { name: 'storefront-static-resources', transformIndexHtml: { order: 'post', handler: () => staticResources } },
  ],
  build: {
    outDir: 'docs',
    emptyOutDir: false,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'catalog-attributes', test: /(?:catalog-attributes|assortment|shoe-sizes|store-snapshot)\.json/ }] } },
    },
  },
}));
