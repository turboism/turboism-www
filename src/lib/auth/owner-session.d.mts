export const SESSION_COOKIE_NAME: string;
export const OWNER_LOGIN_ENV: string;
export const SESSION_SECRET_ENV: string;
export interface OwnerSession {
  githubId: number;
  login: string;
}
export function readCookie(cookieHeader: string | null | undefined, name: string): string | null;
export function verifyOwnerSession(
  token: unknown,
  secret: string,
  nowMs?: number,
): OwnerSession | null;
export function parseOwnerLogins(raw: string | undefined): string[];
export function hasOwnerAccess(input: {
  cookieHeader?: string | null;
  env?: Record<string, string | undefined>;
  nowMs?: number;
}): boolean;
