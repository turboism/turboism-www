export const MAX_VERIFIED_BYTES: number;
export function resolveVerifiedDownloadUrl(
  primaryHref: string,
  useEdge: boolean,
  edgeDirectHref: string | null | undefined,
): string;
export function isSha256Hex(value: unknown): value is string;
export function bytesToHex(input: ArrayBuffer | Uint8Array): string;
export function canVerifySha256InBrowser(cryptoImpl?: Crypto): boolean;
export function computeSha256Hex(
  data: ArrayBuffer | Uint8Array<ArrayBuffer>,
  cryptoImpl?: Crypto,
): Promise<string>;

export type BlobVerifyResult = {
  status: "match" | "mismatch";
  expectedSha256: string;
  actualSha256: string;
  bytes: number;
};

export function verifyBlobSha256(
  file: Blob,
  expectedSha256: string,
  cryptoImpl?: Crypto,
): Promise<BlobVerifyResult>;

export type FetchVerifyResult =
  | {
      status: "verified";
      bytes: Uint8Array<ArrayBuffer>;
      expectedSha256: string;
      actualSha256: string;
      byteLength: number;
    }
  | {
      status: "mismatch";
      expectedSha256: string;
      actualSha256: string;
      byteLength: number;
    }
  | {
      status: "http_error";
      httpStatus: number;
    }
  | {
      status: "network_error";
      message: string;
    }
  | {
      status: "aborted";
    }
  | {
      status: "unsupported";
    };

export function fetchAndVerifyAsset(options: {
  url: string;
  expectedSha256: string;
  expectedSize?: number;
  maxBytes?: number;
  fetcher?: typeof fetch;
  cryptoImpl?: Crypto;
  signal?: AbortSignal;
  onProgress?: (progress: { receivedBytes: number; totalBytes: number }) => void;
  onVerifying?: () => void;
}): Promise<FetchVerifyResult>;

export function saveVerifiedBytes(bytes: Uint8Array<ArrayBuffer>, filename: string): void;
