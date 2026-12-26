import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseContributors } from "../src/lib/contributors";

const hero = readFileSync(new URL("../src/components/violet-hero.tsx", import.meta.url), "utf8");
const sponsor = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);

test("homepage supporting copy is intentionally reduced in every locale", () => {
  for (const text of [
    "为 Live2D Cubism，多添一点可能",
    "少一点重复，把时间留给真正喜欢的事",
    "A little more possibility for Live2D Cubism.",
    "Less repetition. More time for what you love.",
    "Live2D Cubism に、もう少しの可能性を。",
    "繰り返しを減らし、好きなことに時間を。",
    "Live2D Cubism에 더 많은 가능성을.",
    "반복은 줄이고, 좋아하는 일에 더 많은 시간을.",
  ])
    assert.doesNotMatch(hero, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("sponsor page explains personal maintenance and omits secondary support links", () => {
  assert.match(sponsor, /And I do appreciate you being round\./);
  assert.doesNotMatch(sponsor, /MADE POSSIBLE BY YOU|여러분 덕분에 가능합니다|eyebrow/);
  assert.doesNotMatch(sponsor, /自愿支持，金额由你决定/);
  assert.doesNotMatch(sponsor, /看看一起走来的人/);
  assert.doesNotMatch(sponsor, /className=\{styles\.note\}/);
  assert.match(sponsor, /THANKS_PAGE_HREF = '\/thanks'/);
});

// Read the actual localized data without importing the client component or CSS.
const sponsorMatch = sponsor.match(/const copy = (\{[\s\S]*?\n\});/);
assert.ok(sponsorMatch, "Sponsor localization data must be present");
const sponsorCopy = JSON.parse(
  JSON.stringify(runInNewContext(`(${sponsorMatch[1]})`, {}, { timeout: 1000 })),
);
for (const language of ["zh", "en", "ja", "ko"]) {
  test(`${language} sponsor page removes only the introductory tagline and eyebrow`, () => {
    assert.equal(sponsorCopy[language].lead, undefined);
    assert.equal(sponsorCopy[language].eyebrow, undefined);
    assert.equal(sponsorCopy[language].mark, "Help!");
    for (const key of [
      "mark",
      "body",
      "button",
      "kofi",
      "unifans",
      "githubStar",
      "other",
      "contribute",
      "supportersTitle",
      "viewAllSupporters",
    ]) {
      assert.ok(sponsorCopy[language][key].trim(), `${language} ${key} must be retained`);
    }
    assert.equal(sponsorCopy[language].github, undefined);
    assert.equal(sponsorCopy[language].footer, undefined);
    for (const platform of ["afdian", "kofi", "unifans"]) {
      assert.ok(
        sponsorCopy[language].platforms[platform].name.trim(),
        `${language} ${platform} name must be retained`,
      );
      assert.ok(
        sponsorCopy[language].platforms[platform].hint.trim(),
        `${language} ${platform} hint must be retained`,
      );
    }
  });
}
test("sponsor page omits the tagline paragraph and retired copy while retaining support destinations", () => {
  assert.doesNotMatch(sponsor, /text\.lead|styles\.lead/);
  assert.doesNotMatch(sponsor, /同样珍贵|前往 GitHub|感谢你，让更多可能慢慢发生/);
  assert.match(sponsor, /<p className=\{styles\.body\}>\{text\.body\}<\/p>/);
  assert.match(sponsor, /https:\/\/ifdian\.net\/a\/raintrap341/);
  assert.match(sponsor, /https:\/\/ko-fi\.com\/raintrap341/);
  assert.match(sponsor, /https:\/\/app\.unifans\.io\/c\/raintrap341/);
  assert.match(sponsor, /https:\/\/github\.com\/turboism\/Turboism/);
});

test("parseContributors deduplicates entries and keeps only safe HTTP(S) profile URLs", () => {
  const parsed = parseContributors([
    { name: "Alice", profileUrl: "https://example.com/alice" },
    { name: "Alice", profileUrl: "https://example.com/duplicate" },
    { name: "Bob" },
    { name: "Mallory", profileUrl: "javascript:alert(1)" },
    { name: "  " },
    null,
  ]);
  assert.deepEqual(parsed, [
    { name: "Alice", profileUrl: "https://example.com/alice" },
    { name: "Bob" },
    { name: "Mallory" },
  ]);
});
