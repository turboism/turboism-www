export type LimitedBodyErrorCode = "EMPTY_BODY" | "OVERSIZED";

export class LimitedBodyError extends Error {
  readonly code: LimitedBodyErrorCode;
  constructor(code: LimitedBodyErrorCode, message: string);
}

export function resolveGithubToken(options?: { githubToken?: unknown } | null): string;

export function readLimitedBytes(response: Response, maxBytes: number): Promise<Uint8Array>;

export function decodeStrictUtf8Json(bytes: Uint8Array): unknown;

export function readLimitedJson(response: Response, maxBytes: number): Promise<unknown>;
