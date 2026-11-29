import { defineConfig } from 'vite';
export default defineConfig({ build: { rollupOptions: { input: ['index.html', 'fixture-technical.html', 'preview.html', 'fixture-builder.html'] } } });
