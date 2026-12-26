// Variáveis de ambiente dos testes, definidas antes de qualquer módulo da API
// ser carregado. Elas sobrescrevem o .env, então os testes nunca usam as
// configurações de desenvolvimento e não dependem de nenhum arquivo extra.
//
// Os testes NÃO se comunicam com o banco: repositórios e Prisma devem ser
// mockados. A DATABASE_URL aponta para uma porta inválida de propósito, para
// que qualquer query não mockada falhe imediatamente em vez de atingir um
// banco real.
Object.assign(process.env, {
  NODE_ENV: 'test',
  API_PORT: '3334',
  CORS_ORIGIN: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test?schema=public',
  JWT_ACCESS_SECRET: 'test-secret-'.repeat(6),
  JWT_ACCESS_EXPIRES_IN: '15m',
  REFRESH_TOKEN_EXPIRES_IN_DAYS: '7',
});
