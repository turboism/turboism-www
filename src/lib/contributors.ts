export const CONTRIBUTORS_JSON_URL = "/thanks/contributors.json";

const ALLOWED_PROFILE_PROTOCOLS = new Set(["http:", "https:"]);

export interface Contributor {
  readonly name: string;
  readonly profileUrl?: string;
}

/**
 * Validates an optional contributor profile URL so only safe HTTP(S) links render as anchors.
 */
function sanitizeProfileUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    return ALLOWED_PROFILE_PROTOCOLS.has(parsed.protocol) ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Parses and deduplicates contributor entries loaded from the shared thanks JSON payload.
 */
export function parseContributors(records: unknown): Contributor[] {
  if (!Array.isArray(records)) return [];

  const contributors: Contributor[] = [];
  const seenNames = new Set<string>();

  for (const record of records) {
    if (!record || typeof record !== "object") continue;
    const candidate = record as { name?: unknown; profileUrl?: unknown };
    if (typeof candidate.name !== "string") continue;

    const name = candidate.name.trim();
    if (!name || seenNames.has(name)) continue;

    seenNames.add(name);
    const profileUrl = sanitizeProfileUrl(candidate.profileUrl);
    contributors.push(profileUrl ? { name, profileUrl } : { name });
  }

  return contributors;
}
