import { validateCompatibility } from "./client.mjs";
import { optionalReleaseNotes } from "./release-details.mjs";

const EMBEDDED_METADATA_RE = /<!-- turboism-(?:build|notes|compatibility)-v1 [\s\S]*? -->/g;
const NOTES_COMMENT_RE = /<!-- turboism-notes-v1 ([\s\S]*?) -->/;
const COMPAT_COMMENT_RE = /<!-- turboism-compatibility-v1 ([\s\S]*?) -->/;
const BUILD_COMMENT_RE = /<!-- turboism-build-v1 ([\s\S]*?) -->/;
const SOURCE_REVISION_RE = /^[a-f0-9]{40}$/;
const MAX_HISTORY_NOTES_LENGTH = 24000;

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isValidSourceRevision(value) {
  return typeof value === "string" && SOURCE_REVISION_RE.test(value);
}

function parseCommentJson(rawBody, pattern) {
  const match = pattern.exec(rawBody);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

/**
 * Parses embedded `turboism-{notes,compatibility,build}-v1` HTML comment metadata
 * from a GitHub Release body, parsing each comment block with JSON.parse at most once.
 *
 * - `mode: "history"` validates all fields locally, delegates plain-object `locales`
 *   to `optionalReleaseNotes` (which requires a valid non-whitespace `locales.en`),
 *   deduplicates `notes` when `notesByLanguage.en` is present, and truncates fallback
 *   `notes` to 24,000 characters.
 * - `mode: "fallback"` preserves raw `buildNumber`, `sourceRevision`, `compatibility`,
 *   and untruncated `notes` so downstream `validateUpdateDocument` enforces fail-closed
 *   validation, while skipping non-object/array `locales` or whitespace-only `locales.en`.
 */
export function parseGitHubReleaseMetadata(body, options = { mode: "history" }) {
  const mode = options?.mode === "fallback" ? "fallback" : "history";
  const rawBody = typeof body === "string" ? body : "";
  let notes = rawBody.replace(EMBEDDED_METADATA_RE, "").trim();

  const notesPayload = parseCommentJson(rawBody, NOTES_COMMENT_RE);
  const compatPayload = parseCommentJson(rawBody, COMPAT_COMMENT_RE);
  const buildPayload = parseCommentJson(rawBody, BUILD_COMMENT_RE);

  let rawNotesByLanguage = undefined;
  if (isRecord(notesPayload) && isRecord(notesPayload.locales)) {
    const english = notesPayload.locales.en;
    const hasEnglish = typeof english === "string" && english.trim().length > 0;
    if (hasEnglish) {
      rawNotesByLanguage = notesPayload.locales;
      notes = english;
    } else if (mode === "history") {
      rawNotesByLanguage = notesPayload.locales;
    }
  }

  if (mode === "fallback") {
    let buildNumber = null;
    let sourceRevision = null;
    if (isRecord(buildPayload)) {
      if (buildPayload.buildNumber !== undefined && buildPayload.buildNumber !== null) {
        buildNumber = buildPayload.buildNumber;
      }
      if (
        buildPayload.sourceRevision !== undefined &&
        buildPayload.sourceRevision !== null &&
        buildPayload.sourceRevision !== ""
      ) {
        sourceRevision = buildPayload.sourceRevision;
      }
    }
    if (
      sourceRevision === null &&
      isRecord(notesPayload) &&
      notesPayload.sourceRevision !== undefined &&
      notesPayload.sourceRevision !== null &&
      notesPayload.sourceRevision !== ""
    ) {
      sourceRevision = notesPayload.sourceRevision;
    }

    return {
      notes,
      ...(rawNotesByLanguage ? { notesByLanguage: rawNotesByLanguage } : {}),
      buildNumber,
      sourceRevision,
      compatibility: compatPayload,
    };
  }

  let buildNumber = null;
  let sourceRevision = null;
  if (isRecord(notesPayload) && isValidSourceRevision(notesPayload.sourceRevision)) {
    sourceRevision = notesPayload.sourceRevision;
  }
  if (isRecord(buildPayload)) {
    if (Number.isSafeInteger(buildPayload.buildNumber) && buildPayload.buildNumber > 0) {
      buildNumber = buildPayload.buildNumber;
    }
    if (isValidSourceRevision(buildPayload.sourceRevision)) {
      sourceRevision = buildPayload.sourceRevision;
    }
  }

  const compatibility = compatPayload === null ? null : validateCompatibility(compatPayload);
  const optional = optionalReleaseNotes({
    notesByLanguage: rawNotesByLanguage,
    sourceRevision: sourceRevision ?? "",
  });

  return {
    notes: optional.notesByLanguage?.en ? "" : notes.slice(0, MAX_HISTORY_NOTES_LENGTH),
    ...(optional.notesByLanguage ? { notesByLanguage: optional.notesByLanguage } : {}),
    buildNumber,
    sourceRevision,
    compatibility,
  };
}
