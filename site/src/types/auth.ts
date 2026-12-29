export interface AuthTokens {
  accessToken: string;
  /** Só pode ser usado uma vez. */
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  /** Do usuário, seja ele cliente ou funcionário. */
  id: string;
}
