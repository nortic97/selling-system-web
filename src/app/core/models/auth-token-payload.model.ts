export interface AuthTokenPayload {
  iss: string;
  sub: string;
  type: string;
  permissions?: string[];
  firstName?: string;
  lastName?: string;
  iat: number;
  exp: number;
}
