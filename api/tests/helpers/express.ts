import { NextFunction, Request, Response } from 'express';

// Dublês mínimos de req/res/next para testar middlewares e controllers
// isoladamente, sem subir o servidor.

export const makeRequest = (overrides: Partial<Request> = {}): Request =>
  ({
    headers: {},
    params: {},
    query: {},
    body: {},
    ...overrides,
  }) as Request;

export type MockResponse = Response & {
  status: jest.Mock;
  json: jest.Mock;
  send: jest.Mock;
  sendStatus: jest.Mock;
};

export const makeResponse = (): MockResponse => {
  const res = {} as MockResponse;

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.sendStatus = jest.fn().mockReturnValue(res);

  return res;
};

export const makeNext = () => jest.fn() as jest.MockedFunction<NextFunction>;
