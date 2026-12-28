import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { readPublic } from "../scripts/verify-vercel-stage.mjs";

const script = fileURLToPath(new URL("../scripts/verify-vercel-stage.mjs", import.meta.url));
const origin = "https://stage-fixture.vercel.app";
// This is a test sentinel, not an access token. No network is used by these tests.
const credential = "test-only-vercel-credential";
const shim = `
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.STAGE_ARGS_LOG, JSON.stringify({ args, authenticated: Boolean(process.env.VERCEL_TOKEN) }) + '\\n');
if (process.env.STAGE_FAIL === '1') { console.error('simulated transport failure'); process.exit(22); }
if (args[0] !== 'curl') process.exit(2);
switch (args[1]) {
  case '/': process.stdout.write('<h1 id="violet-heading">Just create</h1><a class="vh-primary" href="/download">Download</a><link rel="stylesheet" href="/_next/static/test.css">'); break;
  case '/_next/static/test.css': process.stdout.write('--font-violet-latin;--font-violet-zh;--font-violet-ja;.vh-code-pre:focus-visible{outline:2px solid var(--tb-violet);outline-offset:-2px}'); break;
  case '/download': process.stdout.write('Turboism'); break;
  default: process.exit(22);
}
`;

function run(options: { token?: string; fail?: boolean; url?: string } = {}) {
  const directory = mkdtempSync(join(tmpdir(), "turboism-stage-test-"));
  const log = join(directory, "args.jsonl");
  try {
    writeFileSync(join(directory, "vercel"), `#!${process.execPath}\n${shim}`, { mode: 0o700 });
    const result = spawnSync(process.execPath, [script, options.url ?? origin], {
      encoding: "utf8",
      timeout: 20000,
      env: {
        ...process.env,
        PATH: `${directory}${delimiter}${process.env.PATH ?? ""}`,
        VERCEL_TOKEN: options.token ?? credential,
        STAGE_ARGS_LOG: log,
        STAGE_FAIL: options.fail ? "1" : "0",
      },
    });
    const calls: { args: string[]; authenticated: boolean }[] = existsSync(log)
      ? readFileSync(log, "utf8")
          .trim()
          .split("\n")
          .map((line) => JSON.parse(line))
      : [];
    return { ...result, calls };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("staged requests inherit authentication without forwarding the token to curl", () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.calls.map((call) => call.args[1]),
    ["/", "/_next/static/test.css", "/download"],
  );
  for (const call of result.calls) {
    assert.equal(call.authenticated, true);
    assert.deepEqual(call.args, [
      "curl",
      call.args[1],
      "--deployment",
      origin,
      "--",
      "--fail",
      "--silent",
      "--show-error",
      "--max-time",
      "45",
    ]);
  }
});

test("missing authentication fails before running the CLI", () => {
  const result = run({ token: "" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /VERCEL_TOKEN is required/);
  assert.equal(result.calls.length, 0);
});

test("a transport failure blocks promotion without exposing the credential in errors", () => {
  const result = run({ fail: true });
  assert.notEqual(result.status, 0);
  assert.equal(result.calls.length, 1);
  assert.match(result.stderr, /simulated transport failure/);
  assert.equal(result.stderr.includes(credential), false);
});

test("unapproved deployment origins fail before executing a request", () => {
  for (const url of ["http://stage-fixture.vercel.app", "https://example.invalid"]) {
    const result = run({ url });
    assert.notEqual(result.status, 0);
    assert.equal(result.calls.length, 0);
  }
});

function mockResponse(
  status: number,
  body: string,
  url = "https://turboism.dev/_next/static/test.css",
): Response {
  const response = new Response(body, { status });
  Object.defineProperty(response, "url", { value: url });
  return response;
}

test("readPublic recovers after transient 404 responses with exponential backoff", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    if (attempts < 3) {
      return mockResponse(404, "Not Found");
    }
    return mockResponse(200, "body-css");
  };

  const body = await readPublic("https://turboism.dev", "/_next/static/test.css", {
    fetchImpl,
    maxAttempts: 4,
    initialDelayMs: 50,
    sleep: async (ms) => {
      delays.push(ms);
    },
  });

  assert.equal(body, "body-css");
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [50, 100]);
});

test("readPublic recovers after transient 503 responses", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    if (attempts === 1) {
      return mockResponse(503, "Service Unavailable", "https://turboism.dev/");
    }
    return mockResponse(200, '<h1 id="violet-heading">Just create</h1>', "https://turboism.dev/");
  };

  const body = await readPublic("https://turboism.dev", "/", {
    fetchImpl,
    maxAttempts: 3,
    initialDelayMs: 25,
    sleep: async (ms) => {
      delays.push(ms);
    },
  });

  assert.match(body, /id="violet-heading"/);
  assert.equal(attempts, 2);
  assert.deepEqual(delays, [25]);
});

test("readPublic recovers after transient 429 and network errors", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new TypeError("fetch failed");
    }
    if (attempts === 2) {
      return mockResponse(429, "Too Many Requests", "https://turboism.dev/download");
    }
    return mockResponse(200, "Turboism", "https://turboism.dev/download");
  };

  const body = await readPublic("https://turboism.dev", "/download", {
    fetchImpl,
    maxAttempts: 4,
    initialDelayMs: 10,
    sleep: async (ms) => {
      delays.push(ms);
    },
  });

  assert.equal(body, "Turboism");
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [10, 20]);
});

test("readPublic fails after retries exhaust on persistent 503", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    return mockResponse(503, "Service Unavailable", "https://turboism.dev/");
  };

  await assert.rejects(
    readPublic("https://turboism.dev", "/", {
      fetchImpl,
      maxAttempts: 3,
      initialDelayMs: 10,
      sleep: async (ms) => {
        delays.push(ms);
      },
    }),
    /\/: HTTP 503/,
  );

  assert.equal(attempts, 3);
  assert.deepEqual(delays, [10, 20]);
});

test("readPublic fails immediately without retrying on canonical origin mismatch", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    return mockResponse(200, "redirected", "https://www.turboism.dev/");
  };

  await assert.rejects(
    readPublic("https://turboism.dev", "/", {
      fetchImpl,
      maxAttempts: 4,
      initialDelayMs: 10,
      sleep: async (ms) => {
        delays.push(ms);
      },
    }),
    /Production checks must not leave the canonical origin/,
  );

  assert.equal(attempts, 1);
  assert.deepEqual(delays, []);
});

test("readPublic fails immediately without retrying on non-transient 4xx status", async () => {
  const delays: number[] = [];
  let attempts = 0;
  const fetchImpl: typeof globalThis.fetch = async () => {
    attempts += 1;
    return mockResponse(403, "Forbidden", "https://turboism.dev/download");
  };

  await assert.rejects(
    readPublic("https://turboism.dev", "/download", {
      fetchImpl,
      maxAttempts: 4,
      initialDelayMs: 10,
      sleep: async (ms) => {
        delays.push(ms);
      },
    }),
    /\/download: HTTP 403/,
  );

  assert.equal(attempts, 1);
  assert.deepEqual(delays, []);
});
