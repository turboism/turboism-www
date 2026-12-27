// Shared Playwright bootstrap, Chromium discovery, and URL readiness helpers.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const FALLBACK_PLAYWRIGHT_PATHS = ["/tmp/download-qa/node_modules/playwright"];
const SYSTEM_CHROMIUM_PATHS = ["/usr/bin/chromium", "/usr/bin/google-chrome"];

/**
 * Resolves the Playwright module specifier or isolated installation path.
 * @param {Record<string, string | undefined>} [env]
 * @param {{ existsSyncImpl?: typeof existsSync, resolveImpl?: (specifier: string) => string }} [options]
 * @returns {string}
 */
export function resolvePlaywrightModule(
  env = process.env,
  { existsSyncImpl = existsSync, resolveImpl } = {},
) {
  const resolve = resolveImpl ?? createRequire(import.meta.url).resolve;
  const configured = env.PLAYWRIGHT_MODULE || "playwright";
  try {
    resolve(configured);
    return configured;
  } catch {
    for (const candidate of FALLBACK_PLAYWRIGHT_PATHS) {
      if (existsSyncImpl(candidate)) {
        return candidate;
      }
    }
    return configured;
  }
}

/**
 * Loads Playwright from the configured or fallback runtime path.
 * @param {Record<string, string | undefined>} [env]
 */
export function loadPlaywright(env = process.env) {
  const require = createRequire(import.meta.url);
  return require(resolvePlaywrightModule(env));
}

/**
 * Resolves the Chromium executable path from env or well-known system binaries.
 * @param {Record<string, string | undefined>} [env]
 * @param {{ existsSyncImpl?: typeof existsSync }} [options]
 * @returns {string | undefined}
 */
export function resolveChromiumExecutablePath(
  env = process.env,
  { existsSyncImpl = existsSync } = {},
) {
  return (
    env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    SYSTEM_CHROMIUM_PATHS.find((candidate) => existsSyncImpl(candidate))
  );
}

/**
 * Launches headless Chromium using the resolved Playwright runtime and binary.
 * @param {{ env?: Record<string, string | undefined>, launchOptions?: Record<string, unknown> }} [options]
 */
export async function launchHeadlessChromium({ env = process.env, launchOptions = {} } = {}) {
  const { chromium } = loadPlaywright(env);
  return chromium.launch({
    headless: true,
    executablePath: resolveChromiumExecutablePath(env),
    ...launchOptions,
  });
}

/**
 * Polls `url` until it responds with an OK status or aborts/times out.
 * @param {string} url
 * @param {{
 *   maxAttempts?: number,
 *   intervalMs?: number,
 *   timeoutMs?: number,
 *   errorMessage?: string | (() => string),
 *   fetchImpl?: typeof fetch,
 *   shouldAbort?: () => boolean,
 * }} [options]
 */
export async function waitForUrlReady(
  url,
  {
    maxAttempts = 60,
    intervalMs = 1000,
    timeoutMs = 25000,
    errorMessage = `Service did not become ready: ${url}`,
    fetchImpl = fetch,
    shouldAbort,
  } = {},
) {
  const formatError = () => (typeof errorMessage === "function" ? errorMessage() : errorMessage);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (shouldAbort?.()) {
      throw new Error(formatError());
    }
    try {
      const response = await fetchImpl(
        url,
        timeoutMs ? { signal: AbortSignal.timeout(timeoutMs) } : undefined,
      );
      await response.body?.cancel();
      if (response.ok) return;
    } catch {}
    if (attempt === maxAttempts - 1 || shouldAbort?.()) {
      throw new Error(formatError());
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
