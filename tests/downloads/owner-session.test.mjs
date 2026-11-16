import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  SESSION_COOKIE_NAME,
  hasOwnerAccess,
  parseOwnerLogins,
  readCookie,
  verifyOwnerSession,
} from '../../src/lib/auth/owner-session.mjs';

const SECRET = 'owner-session-test-secret';
const NOW_MS = Date.UTC(2026, 8, 12, 0, 0, 0);
const NOW_SECONDS = Math.floor(NOW_MS / 1000);

function seal(payload, secret = SECRET) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret).update(`v1.${encoded}`, 'utf8').digest('base64url');
  return `v1.${encoded}.${signature}`;
}

function session(overrides = {}) {
  return { githubId: 30723848, login: 'RainTrap341', name: '', avatarUrl: '', issuedAt: NOW_SECONDS - 60, expiresAt: NOW_SECONDS + 3600, ...overrides };
}

const env = (extra = {}) => ({ AUTH_SESSION_SECRET: SECRET, DOWNLOAD_COUNTS_OWNER_LOGIN: 'RainTrap341', ...extra });

test('verifyOwnerSession accepts a sealed session and rejects tampering, expiry, and foreign secrets', () => {
  assert.deepEqual(verifyOwnerSession(seal(session()), SECRET, NOW_MS), { githubId: 30723848, login: 'RainTrap341' });
  assert.equal(verifyOwnerSession(seal(session()), 'another-secret', NOW_MS), null);
  assert.equal(verifyOwnerSession(seal(session({ expiresAt: NOW_SECONDS - 1 })), SECRET, NOW_MS), null);
  assert.equal(verifyOwnerSession(seal(session({ githubId: 0 })), SECRET, NOW_MS), null);
  assert.equal(verifyOwnerSession('v1.bad', SECRET, NOW_MS), null);
  assert.equal(verifyOwnerSession(seal(session()), '', NOW_MS), null);
});

test('readCookie ignores duplicates and malformed segments', () => {
  assert.equal(readCookie(`${SESSION_COOKIE_NAME}=abc; turboism-language=zh`, SESSION_COOKIE_NAME), 'abc');
  assert.equal(readCookie(`${SESSION_COOKIE_NAME}=abc; ${SESSION_COOKIE_NAME}=def`, SESSION_COOKIE_NAME), null);
  assert.equal(readCookie('nonsense; =empty', SESSION_COOKIE_NAME), null);
  assert.equal(readCookie(undefined, SESSION_COOKIE_NAME), null);
});

test('hasOwnerAccess requires configuration, a valid cookie, and an allowlisted login', () => {
  const cookie = `${SESSION_COOKIE_NAME}=${seal(session())}`;
  assert.equal(hasOwnerAccess({ cookieHeader: cookie, env: env(), nowMs: NOW_MS }), true);
  assert.equal(hasOwnerAccess({ cookieHeader: cookie, env: env({ DOWNLOAD_COUNTS_OWNER_LOGIN: 'someone-else' }), nowMs: NOW_MS }), false);
  assert.equal(hasOwnerAccess({ cookieHeader: cookie, env: env({ DOWNLOAD_COUNTS_OWNER_LOGIN: '' }), nowMs: NOW_MS }), false);
  assert.equal(hasOwnerAccess({ cookieHeader: cookie, env: env({ AUTH_SESSION_SECRET: '' }), nowMs: NOW_MS }), false);
  assert.equal(hasOwnerAccess({ cookieHeader: null, env: env(), nowMs: NOW_MS }), false);
  assert.equal(hasOwnerAccess({ cookieHeader: cookie, env: env({ DOWNLOAD_COUNTS_OWNER_LOGIN: ' raintrap341 ' }), nowMs: NOW_MS }), true);
});

test('parseOwnerLogins normalizes case and drops empty entries', () => {
  assert.deepEqual(parseOwnerLogins(' RainTrap341 , ,RainTrap341 '), ['raintrap341', 'raintrap341']);
  assert.deepEqual(parseOwnerLogins(undefined), []);
});
