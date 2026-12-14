import { defineConfig } from 'vite';

// base relativa: funciona igual en GitHub Pages, Netlify, Vercel o Cloudflare Pages.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
