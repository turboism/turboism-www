export class LimitedBodyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "LimitedBodyError";
    this.code = code;
  }
}

export function resolveGithubToken(options) {
  const raw =
    options && typeof options === "object" && "githubToken" in options
      ? options.githubToken
      : typeof window === "undefined" && typeof process !== "undefined"
        ? process.env?.GITHUB_TOKEN
        : undefined;
  if (typeof raw !== "string") return "";
  return raw.trim();
}

export async function readLimitedBytes(response, maxBytes) {
  if (!response?.body) {
    throw new LimitedBodyError("EMPTY_BODY", "Empty response body");
  }
  const reader = response.body.getReader();
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) {
        await reader.cancel();
        throw new LimitedBodyError("OVERSIZED", "Response body exceeded byte limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

export function decodeStrictUtf8Json(bytes) {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export async function readLimitedJson(response, maxBytes) {
  const bytes = await readLimitedBytes(response, maxBytes);
  return decodeStrictUtf8Json(bytes);
}
