import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { resolve } from 'path';

export default defineConfig({
  plugins: [solidPlugin()],
  resolve: {
    alias: {
      '@engine': resolve(__dirname, 'src/engine'),
      '@solver': resolve(__dirname, 'src/solver'),
      '@ui': resolve(__dirname, 'src/ui'),
      '@stores': resolve(__dirname, 'src/stores'),
    },
  },
  build: {
    target: 'esnext',
  },
});
