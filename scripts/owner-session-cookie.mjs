// Seals the Plugin Directory session cookie that download statistics require.
// Verification scripts run against a build configured with the same secret.
import { createHmac } from "node:crypto";

const TOKEN_FORMAT_VERSION = "v1";
const MILLISECONDS_PER_SECOND = 1000;
const SESSION_TTL_SECONDS = 60 * 60;
const DEFAULT_GITHUB_ID = 30723848;
const DEFAULT_LOGIN = "RainTrap341";

/**
 * Returns a sealed session token, or null when the verification secret is absent.
 * @param {Record<string, string | undefined>} [env]
 * @returns {string | null}
 */
export function sealOwnerSessionToken(env = process.env) {
  const secret = env.AUTH_SESSION_SECRET;
  if (typeof secret !== "string" || secret.length === 0) return null;
  const issuedAt = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
  const payload = {
    githubId: DEFAULT_GITHUB_ID,
    login: env.DOWNLOAD_COUNTS_OWNER_LOGIN?.split(",")[0]?.trim() || DEFAULT_LOGIN,
    name: "Owner verification",
    avatarUrl: "",
    issuedAt,
    expiresAt: issuedAt + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(`${TOKEN_FORMAT_VERSION}.${encoded}`, "utf8")
    .digest("base64url");
  return `${TOKEN_FORMAT_VERSION}.${encoded}.${signature}`;
}

/**
 * Builds a Playwright cookie for the verified origin, or an empty list without a secret.
 * @param {string} origin
 * @param {Record<string, string | undefined>} [env]
 */
export function ownerSessionCookies(origin, env = process.env) {
  const token = sealOwnerSessionToken(env);
  if (token === null) return [];
  return [
    { name: "turboism_plugin_session", value: token, url: origin, httpOnly: true, sameSite: "Lax" },
  ];
}
