// Verifies the GitHub OAuth session that the Plugin Directory deployment seals.
// Download statistics stay owner-only, so every failure path hides the numbers.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE_NAME = "turboism_plugin_session";
export const OWNER_LOGIN_ENV = "DOWNLOAD_COUNTS_OWNER_LOGIN";
export const SESSION_SECRET_ENV = "AUTH_SESSION_SECRET";

const TOKEN_FORMAT_VERSION = "v1";
const TOKEN_SEPARATOR = ".";
const HMAC_ALGORITHM = "sha256";
const MAX_TOKEN_BYTES = 8192;
const MILLISECONDS_PER_SECOND = 1000;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function fromBase64Url(encoded) {
  if (typeof encoded !== "string" || encoded.length === 0 || !BASE64URL_PATTERN.test(encoded))
    return null;
  const buffer = Buffer.from(encoded, "base64url");
  // Reject non-canonical encodings that change on round-trip.
  if (buffer.toString("base64url") !== encoded) return null;
  return buffer;
}

function isPositiveSafeInt(value) {
  return Number.isSafeInteger(value) && value > 0;
}

/**
 * Reads one cookie from a raw Cookie header without accepting duplicate names.
 * @param {string | null | undefined} cookieHeader
 * @param {string} name
 * @returns {string | null}
 */
export function readCookie(cookieHeader, name) {
  if (typeof cookieHeader !== "string" || cookieHeader.trim().length === 0) return null;
  let found = null;
  for (const segment of cookieHeader.split(";")) {
    const separator = segment.indexOf("=");
    if (separator <= 0) continue;
    if (segment.slice(0, separator).trim() !== name) continue;
    if (found !== null) return null;
    found = segment.slice(separator + 1).trim();
  }
  return found;
}

/**
 * Verifies the HMAC-sealed Plugin Directory session token and its expiry.
 * @param {unknown} token
 * @param {string} secret
 * @param {number} [nowMs]
 * @returns {{ githubId: number, login: string } | null}
 */
export function verifyOwnerSession(token, secret, nowMs = Date.now()) {
  if (typeof secret !== "string" || secret.length === 0) return null;
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    Buffer.byteLength(token, "utf8") > MAX_TOKEN_BYTES
  )
    return null;
  const parts = token.split(TOKEN_SEPARATOR);
  if (parts.length !== 3 || parts[0] !== TOKEN_FORMAT_VERSION) return null;
  const actualSignature = fromBase64Url(parts[2]);
  if (actualSignature === null) return null;
  const expectedSignature = createHmac(HMAC_ALGORITHM, secret)
    .update(`${parts[0]}${TOKEN_SEPARATOR}${parts[1]}`, "utf8")
    .digest();
  if (actualSignature.length !== expectedSignature.length) return null;
  if (!timingSafeEqual(actualSignature, expectedSignature)) return null;
  const payloadBytes = fromBase64Url(parts[1]);
  if (payloadBytes === null) return null;
  let payload;
  try {
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(payloadBytes));
  } catch {
    return null;
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return null;
  const { githubId, login, provider, issuedAt, expiresAt } = payload;
  if (provider !== undefined && provider !== "github") return null;
  if (!isPositiveSafeInt(githubId) || typeof login !== "string" || login.length === 0) return null;
  if (!isPositiveSafeInt(issuedAt) || !isPositiveSafeInt(expiresAt) || expiresAt <= issuedAt)
    return null;
  if (Math.floor(nowMs / MILLISECONDS_PER_SECOND) >= expiresAt) return null;
  return { githubId, login };
}

/**
 * Parses the comma-separated owner login allowlist. An empty list disables owner access.
 * @param {string | undefined} raw
 * @returns {string[]}
 */
export function parseOwnerLogins(raw) {
  if (typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

/**
 * Decides whether the current request may see download statistics.
 * Any missing configuration, cookie, or allowlist entry hides the statistics.
 * @param {{ cookieHeader?: string | null, env?: Record<string, string | undefined>, nowMs?: number }} input
 * @returns {boolean}
 */
export function hasOwnerAccess({ cookieHeader, env = process.env, nowMs }) {
  const owners = parseOwnerLogins(env[OWNER_LOGIN_ENV]);
  if (owners.length === 0) return false;
  const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
  if (token === null) return false;
  const session = verifyOwnerSession(token, env[SESSION_SECRET_ENV], nowMs);
  if (session === null) return false;
  return owners.includes(session.login.toLowerCase());
}
