/**
 * Client-side byte-level SHA-256 verification for official release downloads
 * and locally selected files using Web Crypto (`crypto.subtle.digest`).
 */

const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
export const MAX_VERIFIED_BYTES = 512 * 1024 * 1024;
const OBJECT_URL_REVOKE_DELAY_MS = 60_000;

/**
 * Resolves a CORS-readable download URL for Web Crypto verification.
 * The counted /v1/downloads/start endpoint emits a 302 without CORS headers,
 * so edge downloads fetch directly from the CORS-enabled edge origin.
 * @param {string} primaryHref
 * @param {boolean} useEdge
 * @param {string | null | undefined} edgeDirectHref
 * @returns {string}
 */
export function resolveVerifiedDownloadUrl(primaryHref, useEdge, edgeDirectHref) {
  return useEdge && edgeDirectHref ? edgeDirectHref : primaryHref;
}

/**
 * Returns true if the given string is a valid 64-character hex SHA-256 digest.
 * @param {unknown} value
 * @returns {value is string}
 */
export function isSha256Hex(value) {
  return typeof value === "string" && SHA256_HEX_RE.test(value);
}

/**
 * Encodes an ArrayBuffer or Uint8Array as a lowercase hexadecimal string.
 * @param {ArrayBuffer | Uint8Array} input
 * @returns {string}
 */
export function bytesToHex(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Checks whether Web Crypto SHA-256 hashing is available in the current runtime.
 * @param {Crypto | undefined} [cryptoImpl]
 * @returns {boolean}
 */
export function canVerifySha256InBrowser(cryptoImpl = globalThis.crypto) {
  return Boolean(cryptoImpl?.subtle && typeof cryptoImpl.subtle.digest === "function");
}

/**
 * Computes the lowercase hex SHA-256 digest of raw bytes using `crypto.subtle.digest`.
 * @param {ArrayBuffer | Uint8Array} data
 * @param {Crypto | undefined} [cryptoImpl]
 * @returns {Promise<string>}
 */
export async function computeSha256Hex(data, cryptoImpl = globalThis.crypto) {
  if (!canVerifySha256InBrowser(cryptoImpl)) {
    throw new Error("Web Crypto SHA-256 is unavailable in this environment");
  }
  const digest = await cryptoImpl.subtle.digest("SHA-256", data);
  return bytesToHex(digest);
}

/**
 * Hashes a local File or Blob via `arrayBuffer()` + `crypto.subtle.digest`
 * and compares it against the expected SHA-256 digest.
 * @param {Blob} file
 * @param {string} expectedSha256
 * @param {Crypto | undefined} [cryptoImpl]
 */
export async function verifyBlobSha256(file, expectedSha256, cryptoImpl = globalThis.crypto) {
  if (!isSha256Hex(expectedSha256)) {
    throw new Error("Expected SHA-256 must be a 64-character hexadecimal string");
  }
  const expected = expectedSha256.toLowerCase();
  const buffer = await file.arrayBuffer();
  const actualSha256 = await computeSha256Hex(buffer, cryptoImpl);
  return {
    status: actualSha256 === expected ? "match" : "mismatch",
    expectedSha256: expected,
    actualSha256,
    bytes: buffer.byteLength,
  };
}

function concatChunks(chunks, totalLength) {
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    merged.set(chunk, offset);
    offset += chunk.byteLength;
    chunks[i] = undefined;
  }
  chunks.length = 0;
  return merged;
}

function isAbortError(error, signal) {
  return Boolean(
    signal?.aborted ||
    (error && typeof error === "object" && "name" in error && error.name === "AbortError"),
  );
}

/**
 * Fetches an asset over CORS, reads all bytes, computes its SHA-256 digest via
 * `crypto.subtle.digest`, and gates the bytes on an exact match.
 *
 * When the digest does not match, `bytes` is omitted from the result so callers
 * cannot accidentally save unverified data.
 *
 * @param {{
 *   url: string,
 *   expectedSha256: string,
 *   expectedSize?: number,
 *   maxBytes?: number,
 *   fetcher?: typeof fetch,
 *   cryptoImpl?: Crypto,
 *   signal?: AbortSignal,
 *   onProgress?: (progress: { receivedBytes: number, totalBytes: number }) => void,
 *   onVerifying?: () => void,
 * }} options
 */
export async function fetchAndVerifyAsset({
  url,
  expectedSha256,
  expectedSize = 0,
  maxBytes = MAX_VERIFIED_BYTES,
  fetcher = fetch,
  cryptoImpl = globalThis.crypto,
  signal,
  onProgress,
  onVerifying,
}) {
  if (!isSha256Hex(expectedSha256) || !canVerifySha256InBrowser(cryptoImpl)) {
    return { status: "unsupported" };
  }
  const expected = expectedSha256.toLowerCase();

  try {
    const response = await fetcher(url, {
      method: "GET",
      credentials: "omit",
      signal,
    });

    if (!response.ok) {
      await response.body?.cancel?.().catch?.(() => {});
      return { status: "http_error", httpStatus: response.status };
    }

    const headerLength = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(headerLength) && headerLength > maxBytes) {
      await response.body?.cancel?.().catch?.(() => {});
      return { status: "network_error", message: "Asset exceeds verification size limit" };
    }
    const totalBytes =
      Number.isFinite(headerLength) && headerLength > 0
        ? headerLength
        : Number.isFinite(expectedSize) && expectedSize > 0
          ? expectedSize
          : 0;

    let bytes;
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      let preallocated =
        Number.isSafeInteger(totalBytes) && totalBytes > 0 && totalBytes <= maxBytes
          ? new Uint8Array(totalBytes)
          : null;
      const chunks = [];
      let receivedBytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.byteLength > 0) {
            const offset = receivedBytes;
            receivedBytes += value.byteLength;
            if (receivedBytes > maxBytes) {
              preallocated = null;
              chunks.length = 0;
              await reader.cancel();
              return { status: "network_error", message: "Asset exceeds verification size limit" };
            }
            if (preallocated) {
              if (receivedBytes <= preallocated.byteLength) {
                preallocated.set(value, offset);
              } else {
                if (offset > 0) {
                  chunks.push(preallocated.subarray(0, offset));
                }
                preallocated = null;
                chunks.push(value);
              }
            } else {
              chunks.push(value);
            }
            onProgress?.({ receivedBytes, totalBytes });
          }
        }
      } finally {
        reader.releaseLock();
      }
      if (preallocated) {
        bytes =
          receivedBytes === preallocated.byteLength
            ? preallocated
            : preallocated.subarray(0, receivedBytes);
        preallocated = null;
      } else {
        bytes = concatChunks(chunks, receivedBytes);
      }
    } else {
      const buffer = await response.arrayBuffer();
      bytes = new Uint8Array(buffer);
      if (bytes.byteLength > maxBytes) {
        return { status: "network_error", message: "Asset exceeds verification size limit" };
      }
      onProgress?.({ receivedBytes: bytes.byteLength, totalBytes: totalBytes || bytes.byteLength });
    }

    if (signal?.aborted) {
      return { status: "aborted" };
    }

    onVerifying?.();
    const actualSha256 = await computeSha256Hex(bytes, cryptoImpl);

    if (signal?.aborted) {
      return { status: "aborted" };
    }

    if (actualSha256 !== expected) {
      return {
        status: "mismatch",
        expectedSha256: expected,
        actualSha256,
        byteLength: bytes.byteLength,
      };
    }

    return {
      status: "verified",
      bytes,
      expectedSha256: expected,
      actualSha256,
      byteLength: bytes.byteLength,
    };
  } catch (error) {
    if (isAbortError(error, signal)) {
      return { status: "aborted" };
    }
    return {
      status: "network_error",
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Triggers a browser file save for bytes that have already passed SHA-256 verification.
 * @param {Uint8Array} bytes
 * @param {string} filename
 */
export function saveVerifiedBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/octet-stream" });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, OBJECT_URL_REVOKE_DELAY_MS);
}
