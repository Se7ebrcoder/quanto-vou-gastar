import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  // O pacote compartilhado é TypeScript puro: é empacotado junto no build.
  noExternal: ['@qvg/shared'],
});
