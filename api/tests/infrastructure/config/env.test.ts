// O .env local não pode interferir nos cenários deste arquivo
jest.mock('dotenv/config', () => ({}));

const ORIGINAL_ENV = process.env;

const VALID_ENV = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/test',
  JWT_ACCESS_SECRET: 'x'.repeat(64),
  CORS_ORIGIN: 'http://localhost:3000',
};

const loadEnv = (variables: Record<string, string | undefined>) => {
  process.env = { ...variables } as NodeJS.ProcessEnv;

  let env: unknown;

  jest.isolateModules(() => {
    env = jest.requireActual('@/infrastructure/config/env').default;
  });

  return env as typeof import('@/infrastructure/config/env').default;
};

describe('env', () => {
  afterEach(() => {
    process.env = ORIGINAL_ENV;
  });

  it('should apply the defaults for the optional variables', () => {
    const env = loadEnv(VALID_ENV);

    expect(env).toEqual({
      ...VALID_ENV,
      API_PORT: 3333,
      JWT_ACCESS_EXPIRES_IN: '15m',
      REFRESH_TOKEN_EXPIRES_IN_DAYS: 7,
      CORS_ORIGIN: ['http://localhost:3000'],
    });
  });

  it('should coerce the numeric variables', () => {
    const env = loadEnv({
      ...VALID_ENV,
      API_PORT: '8080',
      REFRESH_TOKEN_EXPIRES_IN_DAYS: '30',
    });

    expect(env.API_PORT).toBe(8080);
    expect(env.REFRESH_TOKEN_EXPIRES_IN_DAYS).toBe(30);
  });

  it('should split, trim and drop empty CORS origins', () => {
    const env = loadEnv({
      ...VALID_ENV,
      CORS_ORIGIN: ' http://localhost:3000 , ,http://localhost:5173,',
    });

    expect(env.CORS_ORIGIN).toEqual([
      'http://localhost:3000',
      'http://localhost:5173',
    ]);
  });

  it.each([
    ['NODE_ENV is invalid', { NODE_ENV: 'staging' }],
    ['DATABASE_URL is missing', { DATABASE_URL: undefined }],
    ['JWT_ACCESS_SECRET is too short', { JWT_ACCESS_SECRET: 'short' }],
    ['CORS_ORIGIN is empty', { CORS_ORIGIN: '' }],
    [
      'REFRESH_TOKEN_EXPIRES_IN_DAYS is not positive',
      { REFRESH_TOKEN_EXPIRES_IN_DAYS: '0' },
    ],
  ])('should throw when %s', (_label, overrides) => {
    expect(() => loadEnv({ ...VALID_ENV, ...overrides })).toThrow();
  });
});
