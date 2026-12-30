export const CONTRIBUTORS_JSON_URL = "/thanks/contributors.json";
export const MAX_VISIBLE_SUPPORTERS = 10;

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

/**
 * Draws up to `limit` contributors at random without replacement so the sponsor page rotates its roster.
 * Returns a new array and never mutates the input list.
 */
export function pickRandomContributors(
  contributors: readonly Contributor[],
  limit: number,
  random: () => number = Math.random,
): Contributor[] {
  const pool = [...contributors];
  const count = Math.min(Math.max(Math.trunc(limit), 0), pool.length);

  for (let index = 0; index < count; index += 1) {
    const remaining = pool.length - index;
    const offset = Math.min(Math.floor(random() * remaining), remaining - 1);
    const swapIndex = index + offset;
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }

  return pool.slice(0, count);
}

const DATE_SEGMENT_PAD_LENGTH = 2;
const DATE_SEGMENT_PAD_CHAR = "0";
const DATE_MONTH_OFFSET = 1;
const TICKET_NUMBER_PREFIX = "#";
const NEXT_SUPPORTER_OFFSET = 1;

/**
 * Formats the next supporter ticket number as `#<count + 1>` from the total contributor count.
 */
export function formatSupporterTicketNumber(totalContributors: number): string {
  const safeCount = Math.max(0, Math.trunc(totalContributors));
  return `${TICKET_NUMBER_PREFIX}${safeCount + NEXT_SUPPORTER_OFFSET}`;
}

/**
 * Formats a Date into the user's local `YYYY.MM.DD` string for the ticket stub stamp.
 */
export function formatLocalTicketDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + DATE_MONTH_OFFSET).padStart(
    DATE_SEGMENT_PAD_LENGTH,
    DATE_SEGMENT_PAD_CHAR,
  );
  const day = String(date.getDate()).padStart(DATE_SEGMENT_PAD_LENGTH, DATE_SEGMENT_PAD_CHAR);
  return `${year}.${month}.${day}`;
}
