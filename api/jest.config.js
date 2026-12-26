/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],

  // Transpila TypeScript com SWC (rápido e sem depender da versão do TypeScript)
  transform: {
    '^.+\\.ts$': [
      '@swc/jest',
      {
        jsc: {
          parser: { syntax: 'typescript' },
          target: 'es2022',
        },
        module: { type: 'commonjs' },
      },
    ],
  },

  moduleNameMapper: {
    // Alias "@/..." definido no tsconfig.json
    '^@/(.*)$': '<rootDir>/src/$1',
    // O client gerado pelo Prisma importa arquivos com extensão .js
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },

  // Carrega as variáveis de ambiente de teste antes de qualquer módulo
  setupFiles: ['<rootDir>/tests/setup/env.ts'],

  // Zera chamadas e implementações dos mocks antes de cada teste, evitando que
  // um mockResolvedValue de um teste vaze para o próximo
  resetMocks: true,
  restoreMocks: true,

  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/generated/**',
    '!src/@types/**',
    '!src/server.ts',
    '!src/infrastructure/seeds/**',
    '!src/infrastructure/docs/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};
