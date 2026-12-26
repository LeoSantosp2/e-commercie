// Dublê de qualquer use case: só o método execute importa para os controllers
export const makeUseCase = <T>() =>
  ({ execute: jest.fn() }) as unknown as T & { execute: jest.Mock };
