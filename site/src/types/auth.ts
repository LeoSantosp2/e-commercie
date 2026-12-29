export interface AuthTokens {
  accessToken: string;
  /** Só pode ser usado uma vez. */
  refreshToken: string;
}
