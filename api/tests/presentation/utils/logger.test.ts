import { logger } from '@/presentation/utils/logger';

const NOW = new Date('2026-06-01T12:00:00.000Z');

describe('logger', () => {
  let timestamp: string;

  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    timestamp = NOW.toLocaleString();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const spy = (method: 'log' | 'warn' | 'error') =>
    jest.spyOn(console, method).mockImplementation(() => undefined);

  it('info should log with the info prefix', () => {
    const log = spy('log');

    logger.info('mensagem');

    expect(log).toHaveBeenCalledWith(`ℹ️  [${timestamp}] mensagem`);
  });

  it('success should log with the success prefix', () => {
    const log = spy('log');

    logger.success('mensagem');

    expect(log).toHaveBeenCalledWith(`✅ [${timestamp}] mensagem`);
  });

  it('warn should use console.warn', () => {
    const warn = spy('warn');

    logger.warn('mensagem');

    expect(warn).toHaveBeenCalledWith(`⚠️  [${timestamp}] mensagem`);
  });

  it('error should use console.error with the error', () => {
    const error = spy('error');
    const failure = new Error('boom');

    logger.error('mensagem', failure);

    expect(error).toHaveBeenCalledWith(`❌ [${timestamp}] mensagem`, failure);
  });

  it('error should print an empty string when no error is given', () => {
    const error = spy('error');

    logger.error('mensagem');

    expect(error).toHaveBeenCalledWith(`❌ [${timestamp}] mensagem`, '');
  });
});
