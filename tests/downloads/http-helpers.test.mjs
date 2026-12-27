import test from "node:test";
import assert from "node:assert/strict";
import { loadUpdateDocument } from "../../src/lib/releases/client.mjs";
import {
  LimitedBodyError,
  decodeStrictUtf8Json,
  readLimitedBytes,
  readLimitedJson,
  resolveGithubToken,
} from "../../src/lib/releases/http-helpers.mjs";

function withEnvToken(value, fn) {
  const previous = process.env.GITHUB_TOKEN;
  if (value === undefined) {
    delete process.env.GITHUB_TOKEN;
  } else {
    process.env.GITHUB_TOKEN = value;
  }
  try {
    return fn();
  } finally {
    if (previous === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = previous;
    }
  }
}

function withBrowserWindow(fn) {
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, "window");
  const previous = globalThis.window;
  globalThis.window = {};
  try {
    return fn();
  } finally {
    if (hadWindow) {
      globalThis.window = previous;
    } else {
      delete globalThis.window;
    }
  }
}

function makeMockStreamResponse(chunks, { onReadError } = {}) {
  let index = 0;
  let canceled = false;
  let released = false;
  const reader = {
    async read() {
      if (onReadError && index === 1) {
        throw onReadError;
      }
      if (index >= chunks.length) {
        return { done: true, value: undefined };
      }
      return { done: false, value: chunks[index++] };
    },
    async cancel() {
      canceled = true;
    },
    releaseLock() {
      released = true;
    },
  };
  return {
    response: {
      body: {
        getReader() {
          return reader;
        },
      },
    },
    get state() {
      return { canceled, released, reads: index };
    },
  };
}

test("resolveGithubToken trims explicit tokens and lets explicit options override GITHUB_TOKEN", () => {
  withEnvToken("  env-token  ", () => {
    assert.equal(resolveGithubToken(), "env-token");
    assert.equal(resolveGithubToken({}), "env-token");
    assert.equal(resolveGithubToken({ githubToken: "  explicit-token  " }), "explicit-token");
    assert.equal(resolveGithubToken({ githubToken: "" }), "");
    assert.equal(resolveGithubToken({ githubToken: "   " }), "");
    assert.equal(resolveGithubToken({ githubToken: undefined }), "");
    assert.equal(resolveGithubToken({ githubToken: null }), "");
    assert.equal(resolveGithubToken({ githubToken: 12345 }), "");
  });
});

test("resolveGithubToken ignores process.env.GITHUB_TOKEN in browser environments", () => {
  withEnvToken("server-secret-token", () => {
    withBrowserWindow(() => {
      assert.equal(resolveGithubToken(), "");
      assert.equal(resolveGithubToken({}), "");
      assert.equal(resolveGithubToken({ githubToken: "  browser-explicit  " }), "browser-explicit");
    });
  });
});

test("readLimitedBytes accepts payloads up to and including maxBytes and releases lock", async () => {
  const encoder = new TextEncoder();
  const c1 = encoder.encode('{"ok":');
  const c2 = encoder.encode("true}");
  const total = c1.length + c2.length;
  const mock = makeMockStreamResponse([c1, c2]);

  const bytes = await readLimitedBytes(mock.response, total);
  assert.equal(bytes.length, total);
  assert.deepEqual(decodeStrictUtf8Json(bytes), { ok: true });
  assert.equal(mock.state.canceled, false);
  assert.equal(mock.state.released, true);
});

test("readLimitedBytes cancels reader, releases lock, and throws OVERSIZED when exceeding maxBytes", async () => {
  const encoder = new TextEncoder();
  const c1 = encoder.encode("12345");
  const c2 = encoder.encode("67890");
  const c3 = encoder.encode("extra");
  const mock = makeMockStreamResponse([c1, c2, c3]);

  await assert.rejects(
    () => readLimitedBytes(mock.response, 9),
    (error) => error instanceof LimitedBodyError && error.code === "OVERSIZED",
  );
  assert.equal(mock.state.canceled, true);
  assert.equal(mock.state.released, true);
  assert.equal(mock.state.reads, 2);
});

test("readLimitedBytes throws EMPTY_BODY when response.body is missing", async () => {
  await assert.rejects(
    () => readLimitedBytes({ body: null }, 1024),
    (error) => error instanceof LimitedBodyError && error.code === "EMPTY_BODY",
  );
});

test("readLimitedBytes releases lock and preserves transport errors from reader.read()", async () => {
  const networkError = new TypeError("stream disconnected");
  const mock = makeMockStreamResponse([new Uint8Array([1, 2]), new Uint8Array([3, 4])], {
    onReadError: networkError,
  });

  await assert.rejects(
    () => readLimitedBytes(mock.response, 1024),
    (error) => error === networkError,
  );
  assert.equal(mock.state.released, true);
});

test("decodeStrictUtf8Json rejects invalid UTF-8 byte sequences and malformed JSON", () => {
  assert.throws(() => decodeStrictUtf8Json(new Uint8Array([0xff, 0xfe])), TypeError);
  assert.throws(() => decodeStrictUtf8Json(new TextEncoder().encode("{bad json")), SyntaxError);
  assert.deepEqual(decodeStrictUtf8Json(new TextEncoder().encode('{"msg":"日本語"}')), {
    msg: "日本語",
  });
});

test("readLimitedJson enforces byte limits and decodes strict UTF-8 JSON", async () => {
  const okResponse = new Response(JSON.stringify({ count: 42 }), {
    headers: { "Content-Type": "application/json" },
  });
  assert.deepEqual(await readLimitedJson(okResponse, 64), { count: 42 });

  const oversizedResponse = new Response(JSON.stringify({ pad: "x".repeat(128) }), {
    headers: { "Content-Type": "application/json" },
  });
  await assert.rejects(
    () => readLimitedJson(oversizedResponse, 32),
    (error) => error instanceof LimitedBodyError && error.code === "OVERSIZED",
  );
});

test("loadUpdateDocument preserves fail-closed INVALID_RESPONSE for oversized bodies and NETWORK for stream read failures", async (t) => {
  t.mock.method(console, "warn", () => {});

  let oversizedCalls = 0;
  const oversizedDoc = await loadUpdateDocument("stable", async () => {
    oversizedCalls += 1;
    return new Response("x".repeat(128 * 1024 + 1), {
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.equal(oversizedDoc.status, "unavailable");
  assert.equal(oversizedDoc.error.code, "INVALID_RESPONSE");
  assert.equal(oversizedCalls, 1);

  let streamErrorCalls = 0;
  const streamErrorDoc = await loadUpdateDocument("stable", async () => {
    streamErrorCalls += 1;
    const body = new ReadableStream({
      pull(controller) {
        controller.error(new TypeError("socket closed mid-stream"));
      },
    });
    return new Response(body, {
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.equal(streamErrorDoc.status, "unavailable");
  assert.equal(streamErrorDoc.error.code, "NETWORK");
  assert.equal(streamErrorCalls, 2);
});
