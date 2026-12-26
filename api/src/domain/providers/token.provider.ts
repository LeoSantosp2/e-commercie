export interface AccessTokenPayload {
  sub: string;
}

export interface AccessTokenProvider {
  sign: (payload: AccessTokenPayload) => string;
  verify: (token: string) => AccessTokenPayload;
}

export interface RefreshTokenProvider {
  generate: () => string;
  hash: (token: string) => string;
}
