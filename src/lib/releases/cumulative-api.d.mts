export const CUMULATIVE_CACHE_REVALIDATE_SECONDS: 900;
export const PRIVATE_NO_STORE_HEADERS: Readonly<{
  'Cache-Control': string;
  Vary: string;
}>;
export function handleCumulativeDownloadsRequest(
  request: Request,
  options: {
    getCumulativeCount: () => Promise<number | null>;
    hasOwnerAccess?: (input: {
      cookieHeader?: string | null;
      env?: Record<string, string | undefined>;
      nowMs?: number;
    }) => boolean;
    env?: Record<string, string | undefined>;
    nowMs?: number;
  },
): Promise<Response>;
