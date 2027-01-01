import test from "node:test";
import assert from "node:assert/strict";
import { parseGitHubReleaseMetadata } from "../../src/lib/releases/github-metadata.mjs";

const VALID_COMPAT = {
  cubismEditor: {
    versions: ["5.2.03", "5.3.04"],
    ranges: [{ from: "5.2.03", to: "5.3.04" }],
  },
  platforms: ["windows-x64"],
  matrixUrl: "https://turboism.dev/docs/use/compatibility",
};

test("parses all three embedded comment protocols in history and fallback modes", () => {
  const rev = "a".repeat(40);
  const body = [
    "Plain body text",
    `<!-- turboism-notes-v1 ${JSON.stringify({
      sourceRevision: rev,
      locales: {
        en: "### English\n- Feature A",
        zh: "### 中文\n- 功能 A",
        fr: "### Français\n- Ignored in history mode",
      },
    })} -->`,
    `<!-- turboism-compatibility-v1 ${JSON.stringify(VALID_COMPAT)} -->`,
    `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 4201, sourceRevision: rev })} -->`,
  ].join("\n");

  const history = parseGitHubReleaseMetadata(body, { mode: "history" });
  assert.equal(history.notes, "");
  assert.deepEqual(history.notesByLanguage, {
    en: "### English\n- Feature A",
    zh: "### 中文\n- 功能 A",
  });
  assert.equal(history.buildNumber, 4201);
  assert.equal(history.sourceRevision, rev);
  assert.deepEqual(history.compatibility, VALID_COMPAT);

  const fallback = parseGitHubReleaseMetadata(body, { mode: "fallback" });
  assert.equal(fallback.notes, "### English\n- Feature A");
  assert.deepEqual(fallback.notesByLanguage, {
    en: "### English\n- Feature A",
    zh: "### 中文\n- 功能 A",
    fr: "### Français\n- Ignored in history mode",
  });
  assert.equal(fallback.buildNumber, 4201);
  assert.equal(fallback.sourceRevision, rev);
  assert.deepEqual(fallback.compatibility, VALID_COMPAT);
});

test("parses each comment block with JSON.parse at most once even when build-v1 lacks sourceRevision", (t) => {
  const notesRev = "c".repeat(40);
  const notesJson = JSON.stringify({
    sourceRevision: notesRev,
    locales: { en: "English notes", zh: "中文说明" },
  });
  const compatJson = JSON.stringify(VALID_COMPAT);
  const buildJson = JSON.stringify({ buildNumber: 777 });
  const body = [
    "Body text",
    `<!-- turboism-notes-v1 ${notesJson} -->`,
    `<!-- turboism-compatibility-v1 ${compatJson} -->`,
    `<!-- turboism-build-v1 ${buildJson} -->`,
  ].join("\n");

  const originalParse = JSON.parse;
  const seenInputs = [];
  t.mock.method(JSON, "parse", (input, ...rest) => {
    seenInputs.push(input);
    return originalParse(input, ...rest);
  });

  const fallback = parseGitHubReleaseMetadata(body, { mode: "fallback" });
  assert.equal(fallback.sourceRevision, notesRev);
  assert.equal(fallback.buildNumber, 777);
  assert.equal(seenInputs.length, 3);
  assert.deepEqual(seenInputs, [notesJson, compatJson, buildJson]);

  seenInputs.length = 0;
  const history = parseGitHubReleaseMetadata(body, { mode: "history" });
  assert.equal(history.sourceRevision, notesRev);
  assert.equal(history.buildNumber, 777);
  assert.equal(seenInputs.length, 3);
  assert.deepEqual(seenInputs, [notesJson, compatJson, buildJson]);
});

test("respects build-v1 sourceRevision precedence and protects valid notes-v1 revision in history mode", () => {
  const buildRev = "1".repeat(40);
  const notesRev = "2".repeat(40);

  const bothValid = [
    `<!-- turboism-notes-v1 ${JSON.stringify({ sourceRevision: notesRev })} -->`,
    `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 10, sourceRevision: buildRev })} -->`,
  ].join("\n");
  assert.equal(parseGitHubReleaseMetadata(bothValid, { mode: "history" }).sourceRevision, buildRev);
  assert.equal(
    parseGitHubReleaseMetadata(bothValid, { mode: "fallback" }).sourceRevision,
    buildRev,
  );

  const invalidBuildRev = [
    `<!-- turboism-notes-v1 ${JSON.stringify({ sourceRevision: notesRev })} -->`,
    `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 10, sourceRevision: "not-a-sha" })} -->`,
  ].join("\n");
  assert.equal(
    parseGitHubReleaseMetadata(invalidBuildRev, { mode: "history" }).sourceRevision,
    notesRev,
  );
  assert.equal(
    parseGitHubReleaseMetadata(invalidBuildRev, { mode: "fallback" }).sourceRevision,
    "not-a-sha",
  );
});

test("ignores malformed JSON blocks and strips all comment blocks from fallback body notes", () => {
  const body = [
    "  Visible release notes  ",
    "<!-- turboism-notes-v1 {not-json -->",
    "<!-- turboism-compatibility-v1 [broken -->",
    "<!-- turboism-build-v1 {oops} -->",
  ].join("\n");

  for (const mode of ["history", "fallback"]) {
    const parsed = parseGitHubReleaseMetadata(body, { mode });
    assert.equal(parsed.notes, "Visible release notes");
    assert.equal("notesByLanguage" in parsed, false);
    assert.equal(parsed.buildNumber, null);
    assert.equal(parsed.sourceRevision, null);
    assert.equal(parsed.compatibility, null);
  }
});

test("skips array locales and whitespace-only locales.en, falling back to stripped body notes", () => {
  const arrayLocalesBody = [
    "Stripped body fallback",
    `<!-- turboism-notes-v1 ${JSON.stringify({ locales: ["en", "zh"] })} -->`,
  ].join("\n");

  for (const mode of ["history", "fallback"]) {
    const parsed = parseGitHubReleaseMetadata(arrayLocalesBody, { mode });
    assert.equal(parsed.notes, "Stripped body fallback");
    assert.equal("notesByLanguage" in parsed, false);
  }

  const blankEnglishBody = [
    "Stripped body fallback",
    `<!-- turboism-notes-v1 ${JSON.stringify({ locales: { en: "   \n\t  ", zh: "中文" } })} -->`,
  ].join("\n");

  for (const mode of ["history", "fallback"]) {
    const parsed = parseGitHubReleaseMetadata(blankEnglishBody, { mode });
    assert.equal(parsed.notes, "Stripped body fallback");
    assert.equal("notesByLanguage" in parsed, false);
  }

  // Non-English-only locale maps (missing `en`):
  // - fallback mode skips `notesByLanguage` directly
  // - history mode delegates the plain-object locale map to `optionalReleaseNotes`,
  //   which requires a non-whitespace string `locales.en` (matching pre-refactor history.mjs)
  const nonEnglishOnlyBody = [
    "Stripped body fallback",
    `<!-- turboism-notes-v1 ${JSON.stringify({ locales: { zh: "中文说明", ja: "日本語ノート", ko: "한국어 노트" } })} -->`,
  ].join("\n");

  for (const mode of ["history", "fallback"]) {
    const parsed = parseGitHubReleaseMetadata(nonEnglishOnlyBody, { mode });
    assert.equal(parsed.notes, "Stripped body fallback");
    assert.equal("notesByLanguage" in parsed, false);
  }
});

test("enforces mode validation differences for invalid buildNumber, compatibility, and oversized notes", () => {
  const longBody = "x".repeat(25000);
  const invalidCompat = { cubismEditor: { versions: ["bad"], ranges: [] }, platforms: [] };
  const body = [
    longBody,
    `<!-- turboism-compatibility-v1 ${JSON.stringify(invalidCompat)} -->`,
    `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 0, sourceRevision: "BAD" })} -->`,
  ].join("\n");

  const history = parseGitHubReleaseMetadata(body, { mode: "history" });
  assert.equal(history.notes.length, 24000);
  assert.equal(history.buildNumber, null);
  assert.equal(history.sourceRevision, null);
  assert.equal(history.compatibility, null);

  const fallback = parseGitHubReleaseMetadata(body, { mode: "fallback" });
  assert.equal(fallback.notes.length, 25000);
  assert.equal(fallback.buildNumber, 0);
  assert.equal(fallback.sourceRevision, "BAD");
  assert.deepEqual(fallback.compatibility, invalidCompat);

  const negativeBuildBody = `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: -5 })} -->`;
  assert.equal(
    parseGitHubReleaseMetadata(negativeBuildBody, { mode: "history" }).buildNumber,
    null,
  );
  assert.equal(parseGitHubReleaseMetadata(negativeBuildBody, { mode: "fallback" }).buildNumber, -5);

  const stringBuildBody = `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: "100" })} -->`;
  assert.equal(parseGitHubReleaseMetadata(stringBuildBody, { mode: "history" }).buildNumber, null);
  assert.equal(
    parseGitHubReleaseMetadata(stringBuildBody, { mode: "fallback" }).buildNumber,
    "100",
  );
});

test("handles null, undefined, and non-string body inputs safely", () => {
  for (const input of [null, undefined, 123, {}]) {
    const parsed = parseGitHubReleaseMetadata(input);
    assert.deepEqual(parsed, {
      notes: "",
      buildNumber: null,
      sourceRevision: null,
      compatibility: null,
    });
  }
});
