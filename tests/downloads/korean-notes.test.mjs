import test from "node:test";
import assert from "node:assert/strict";
import {
  optionalReleaseNotes,
  selectReleaseNotes,
} from "../../src/lib/releases/release-details.mjs";

const sourceRevision = "a".repeat(40);
const localize = (notesByLanguage) => ({
  notes: "Original release notes",
  ...optionalReleaseNotes({ sourceRevision, notesByLanguage }),
});

test("Korean release metadata preserves all four supported translations", () => {
  const notes = { en: "Changes", zh: "更新", ja: "更新内容", ko: "변경 사항" };
  const release = localize(notes);
  assert.deepEqual(release.notesByLanguage, notes);
  for (const language of Object.keys(notes)) {
    assert.deepEqual(selectReleaseNotes(release, language), {
      text: notes[language],
      language,
      fallback: false,
    });
  }
});

test("an additional API locale does not discard supported release notes", () => {
  const release = localize({ en: "Changes", ko: "변경 사항", fr: "Modifications" });
  assert.deepEqual(release.notesByLanguage, { en: "Changes", ko: "변경 사항" });
  assert.equal(selectReleaseNotes(release, "ko").text, "변경 사항");
});

test("older releases without Korean explicitly fall back to English", () => {
  assert.deepEqual(selectReleaseNotes(localize({ en: "English changes", ja: "更新内容" }), "ko"), {
    text: "English changes",
    language: "en",
    fallback: true,
  });
  assert.deepEqual(selectReleaseNotes(localize(undefined), "ko"), {
    text: "Original release notes",
    language: "en",
    fallback: true,
  });
});

test("optional Korean metadata retains type and size validation", () => {
  for (const ko of [42, "", "   ", "x".repeat(20001), { text: "invalid" }]) {
    assert.equal(
      optionalReleaseNotes({ sourceRevision, notesByLanguage: { en: "Changes", ko } })
        .notesByLanguage,
      undefined,
    );
  }
});
