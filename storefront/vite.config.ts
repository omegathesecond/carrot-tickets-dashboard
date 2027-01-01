import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { environments } from './environments';
export default defineConfig(({ mode }) => {
  const config = environments[mode as keyof typeof environments];
  if (!config) throw Error('Select a partner hosting environment.');
  return {
    plugins: [
      react(),
      {
        name: 'partner-worker',
        generateBundle() {
          const source = readFileSync(
            new URL('./worker.js', import.meta.url),
            'utf8',
          ).replace('export function partnerWorker', 'function partnerWorker');
          this.emitFile({
            type: 'asset',
            fileName: '_worker.js',
            source:
              source +
              '\nexport default partnerWorker(' +
              JSON.stringify(config) +
              ');\n',
          });
        },
      },
    ],
    build: { outDir: '../dist-partners', emptyOutDir: true },
  };
});
