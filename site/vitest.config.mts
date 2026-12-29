import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const resolvePath = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolvePath('./src'),
      // Só o Next.js resolve este pacote. Fora do servidor, ele lançaria um erro
      'server-only': resolvePath(
        './node_modules/next/dist/compiled/server-only/empty.js',
      ),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    mockReset: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // Sem relatório em arquivos: o ESLint do projeto analisaria a pasta
      reporter: ['text'],
      reportOnFailure: true,
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
