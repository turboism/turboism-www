import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RETRYABLE_STATUSES = new Set([404, 429]);

/**
 * @param {number} status
 */
function isRetryableStatus(status) {
  return RETRYABLE_STATUSES.has(status) || (status >= 500 && status <= 599);
}

/**
 * @typedef {{
 *   fetchImpl?: typeof globalThis.fetch;
 *   maxAttempts?: number;
 *   initialDelayMs?: number;
 *   sleep?: (ms: number) => Promise<void>;
 *   timeoutMs?: number;
 * }} ReadPublicOptions
 */

/**
 * @param {string | URL} origin
 * @param {string} path
 * @param {ReadPublicOptions} [options]
 * @returns {Promise<string>}
 */
export async function readPublic(
  origin,
  path,
  {
    fetchImpl = globalThis.fetch,
    maxAttempts = 5,
    initialDelayMs = 1000,
    sleep = (ms) => new Promise((resolvePromise) => setTimeout(resolvePromise, ms)),
    timeoutMs = 45000,
  } = {},
) {
  const baseOrigin = origin instanceof URL ? origin : new URL(origin);
  assert.ok(
    path.startsWith("/") && !path.startsWith("//"),
    "Only same-origin paths may be checked",
  );

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(new URL(path, baseOrigin), {
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }
      await sleep(initialDelayMs * 2 ** (attempt - 1));
      continue;
    }

    if (response.ok) {
      assert.equal(
        new URL(response.url).origin,
        baseOrigin.origin,
        "Production checks must not leave the canonical origin",
      );
      return response.text();
    }

    if (!isRetryableStatus(response.status) || attempt === maxAttempts) {
      assert.ok(response.ok, `${path}: HTTP ${response.status}`);
    }

    await response.body?.cancel?.().catch(() => {});
    await sleep(initialDelayMs * 2 ** (attempt - 1));
  }

  throw new Error(`${path}: exhausted ${maxAttempts} attempts`);
}

/**
 * @param {string} targetUrl
 */
async function main(targetUrl) {
  const origin = new URL(targetUrl);
  assert.equal(origin.protocol, "https:");
  assert.ok(origin.hostname.endsWith(".vercel.app") || origin.hostname === "turboism.dev");
  const authenticated = origin.hostname !== "turboism.dev";
  if (authenticated)
    assert.ok(process.env.VERCEL_TOKEN, "VERCEL_TOKEN is required for staged verification");

  /**
   * @param {string} path
   */
  async function read(path) {
    assert.ok(
      path.startsWith("/") && !path.startsWith("//"),
      "Only same-origin paths may be checked",
    );
    if (authenticated) {
      // The CLI reads VERCEL_TOKEN from its inherited environment. Its curl
      // passthrough forwards --token to system curl, which rejects the flag.
      // Keep credentials out of argv and preserve deployment protection.
      return execFileSync(
        "vercel",
        [
          "curl",
          path,
          "--deployment",
          origin.origin,
          "--",
          "--fail",
          "--silent",
          "--show-error",
          "--max-time",
          "45",
        ],
        { encoding: "utf8", maxBuffer: 8 * 1024 * 1024, timeout: 60000 },
      );
    }
    return readPublic(origin, path);
  }

  const html = await read("/");
  assert.match(html, /id="violet-heading"/, "The deployed homepage must be Violet");
  assert.match(
    html,
    /class="vh-primary"[^>]*href="\/download"/,
    "Keep the verified download page entry point",
  );
  const styles = [
    ...new Set(
      [...html.matchAll(/<link\b[^>]*href="([^"]+\.css(?:\?[^"]*)?)"[^>]*>/g)].map(
        (match) => match[1],
      ),
    ),
  ];
  assert.ok(styles.length > 0, "The homepage must reference CSS");
  let css = "";
  for (const path of styles) {
    assert.ok(path.startsWith("/_next/static/"), "Only Next.js CSS assets are expected");
    css += await read(path.replaceAll("&amp;", "&"));
  }
  for (const variable of ["--font-violet-latin", "--font-violet-zh", "--font-violet-ja"]) {
    assert.ok(css.includes(variable), `Missing deployed webfont variable: ${variable}`);
  }
  assert.ok(
    css.includes("vh-code-pre:focus-visible"),
    "The homepage keyboard focus treatment must be present",
  );
  const download = await read("/download");
  assert.ok(download.includes("Turboism"), "The download route must render the product page");
  assert.ok(
    !download.includes("data-download-count"),
    "Download statistics must stay hidden from anonymous requests",
  );
  console.log(
    `Verified homepage, self-hosted font CSS, focus treatment and download route at ${origin.origin}`,
  );
}

const isMain =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main(process.argv[2]).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
