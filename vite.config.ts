import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { writeFileSync } from 'fs';

const netlifyRedirectsPlugin = () => ({
  name: 'netlify-redirects',
  closeBundle() {
    writeFileSync(resolve(__dirname, 'dist/_redirects'), '/* /index.html 200\n');
  },
});

export default defineConfig({
  plugins: [react(), netlifyRedirectsPlugin()],
  esbuild: {
    target: 'esnext',
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
