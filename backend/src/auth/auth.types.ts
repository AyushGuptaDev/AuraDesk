export interface AuthenticatedUser {
  id: string;
}

export interface JwtPayload {
  sub: string;
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string | string[];
}
