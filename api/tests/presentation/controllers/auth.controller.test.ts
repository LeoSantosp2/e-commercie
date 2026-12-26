import { LoginUseCase } from '@/application/use-case/auth/login.useCase';
import { LogoutUseCase } from '@/application/use-case/auth/logout.useCase';
import { RefreshUseCase } from '@/application/use-case/auth/refresh.useCase';
import { AuthController } from '@/presentation/controllers/auth.controller';

import { makeRequest, makeResponse } from '../../helpers/express';
import { makeUseCase } from '../../helpers/use-case';

describe('AuthController', () => {
  const setup = () => {
    const login = makeUseCase<LoginUseCase>();
    const refresh = makeUseCase<RefreshUseCase>();
    const logout = makeUseCase<LogoutUseCase>();
    const controller = new AuthController(login, refresh, logout);

    return { controller, login, refresh, logout };
  };

  it('LOGIN should answer with the user and tokens', async () => {
    const { controller, login } = setup();
    const body = { email: 'maria@email.com', password: 'secret123' };
    const auth = { id: 'id', accessToken: 'a', refreshToken: 'r' };
    login.execute.mockResolvedValue(auth);
    const res = makeResponse();

    await controller.LOGIN(makeRequest({ body }), res);

    expect(login.execute).toHaveBeenCalledWith(body);
    expect(res.json).toHaveBeenCalledWith(auth);
  });

  it('REFRESH should answer with the new tokens', async () => {
    const { controller, refresh } = setup();
    const body = { refreshToken: 'token' };
    const tokens = { accessToken: 'a', refreshToken: 'r' };
    refresh.execute.mockResolvedValue(tokens);
    const res = makeResponse();

    await controller.REFRESH(makeRequest({ body }), res);

    expect(refresh.execute).toHaveBeenCalledWith(body);
    expect(res.json).toHaveBeenCalledWith(tokens);
  });

  it('LOGOUT should revoke the token and answer 204', async () => {
    const { controller, logout } = setup();
    const body = { refreshToken: 'token' };
    const res = makeResponse();

    await controller.LOGOUT(makeRequest({ body }), res);

    expect(logout.execute).toHaveBeenCalledWith(body);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });
});
