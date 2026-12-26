export interface AuthUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface LoginResponse {
  id: string;
  name: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshData {
  refreshToken: string;
}

export type LogoutData = RefreshData;

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export type CreateRefreshTokenData = Pick<
  RefreshToken,
  'userId' | 'tokenHash' | 'expiresAt'
>;

export interface AuthRepository {
  findUserByEmail: (email: string) => Promise<AuthUser | null>;
  createRefreshToken: (data: CreateRefreshTokenData) => Promise<void>;
  findRefreshTokenByHash: (tokenHash: string) => Promise<RefreshToken | null>;
  // Revoga o token atual e cria o novo. Retorna false se o token já tiver sido revogado.
  rotateRefreshToken: (
    currentTokenId: string,
    newToken: CreateRefreshTokenData,
  ) => Promise<boolean>;
  revokeRefreshToken: (tokenHash: string) => Promise<void>;
  revokeAllRefreshTokensByUser: (userId: string) => Promise<void>;
}
