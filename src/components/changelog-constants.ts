export const CHANGELOG_PAGE_SIZE = 15;
export const CHANGELOG_QUERY_MAX_LENGTH = 120;

export function normalizeChangelogQuery(value?: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\s+/g, " ").slice(0, CHANGELOG_QUERY_MAX_LENGTH).trim();
}
