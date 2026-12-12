import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { writeFileSync } from 'fs';

const staticHostingPlugin = () => ({
  name: 'static-hosting-config',
  closeBundle() {
    writeFileSync(resolve(__dirname, 'dist/_redirects'), '/* /index.html 200\n');
  },
});

export default defineConfig({
  plugins: [react(), staticHostingPlugin()],
  esbuild: {
    target: 'es2020',
    drop: ['debugger'],
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsDir: 'assets',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('@hugeicons')) {
              return 'vendor-icons';
            }
          }
          if (id.includes('/src/engine/')) {
            return 'automata-engine';
          }
          return undefined;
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
