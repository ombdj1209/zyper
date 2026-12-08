// Static build for GitHub Pages: `npm run build:pages` → dist-pages/, served at /zyper/.
import tailwindcss from '@tailwindcss/postcss';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'pages',
  base: '/zyper/',
  publicDir: '../public',
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  css: { postcss: { plugins: [tailwindcss()] } },
  define: { 'import.meta.env.VITE_STATIC': JSON.stringify('1') },
  plugins: [react()],
  build: { outDir: '../dist-pages', emptyOutDir: true },
});
