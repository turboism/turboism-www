import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sponsorCopy } from "../src/components/sponsor-copy";
import {
  formatLocalTicketDate,
  formatSupporterTicketNumber,
  parseContributors,
  pickRandomContributors,
} from "../src/lib/contributors";

const hero = readFileSync(new URL("../src/components/violet-hero.tsx", import.meta.url), "utf8");
const sponsor = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);
const sponsorCopySource = readFileSync(
  new URL("../src/components/sponsor-copy.ts", import.meta.url),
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

const sponsorRoute = readFileSync(new URL("../src/app/sponsor/page.tsx", import.meta.url), "utf8");

test("sponsor page removes English lyric placeholders and renders payment hints", () => {
  assert.doesNotMatch(sponsorCopySource, /Help!/);
  assert.doesNotMatch(sponsorCopySource, /And I do appreciate you being round\./);
  assert.doesNotMatch(sponsorCopySource, /MADE POSSIBLE BY YOU|여러분 덕분에 가능합니다|eyebrow/);
  assert.doesNotMatch(sponsorCopySource, /自愿支持，金额由你决定/);
  assert.doesNotMatch(sponsorCopySource, /看看一起走来的人/);
  assert.doesNotMatch(sponsor, /className=\{styles\.note\}/);
  assert.match(sponsor, /THANKS_PAGE_HREF = '\/thanks'/);
  assert.match(sponsor, /labelHint=\{label\.hint\}/);
  assert.match(sponsor, /<span className=\{styles\.cardHint\}>\{labelHint\}<\/span>/);
  assert.doesNotMatch(sponsorRoute, /description:\s*["']Support the development of Turboism\.["']/);
});

for (const language of ["zh", "en", "ja", "ko"] as const) {
  test(`${language} sponsor page provides localized value prop, payment hints, funding, tiers, and FAQ`, () => {
    const entry = sponsorCopy[language] as Record<string, unknown>;
    assert.equal(entry.lead, undefined);
    assert.equal(entry.eyebrow, undefined);
    assert.notEqual(sponsorCopy[language].mark, "Help!");
    assert.notEqual(sponsorCopy[language].body, "And I do appreciate you being round.");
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
    ] as const) {
      assert.ok(sponsorCopy[language][key].trim(), `${language} ${key} must be retained`);
    }
    assert.equal(entry.github, undefined);
    assert.equal(entry.footer, undefined);
    for (const platform of ["afdian", "kofi", "unifans"] as const) {
      assert.ok(
        sponsorCopy[language].platforms[platform].name.trim(),
        `${language} ${platform} name must be retained`,
      );
      assert.ok(
        sponsorCopy[language].platforms[platform].hint.trim(),
        `${language} ${platform} hint must be retained`,
      );
    }

    const { funding, tiers, faq } = sponsorCopy[language];
    assert.ok(funding.title.trim(), `${language} funding.title must be populated`);
    assert.ok(funding.summary.trim(), `${language} funding.summary must be populated`);
    assert.equal(funding.items.length, 3, `${language} must define 3 funding allocation items`);
    for (const item of funding.items) {
      assert.ok(item.title.trim() && item.description.trim());
    }

    assert.ok(tiers.title.trim(), `${language} tiers.title must be populated`);
    assert.ok(tiers.summary.trim(), `${language} tiers.summary must be populated`);
    assert.ok(tiers.noPaywall.trim(), `${language} tiers.noPaywall must be populated`);
    assert.deepEqual(
      tiers.items.map((tier) => tier.id),
      ["individual-once", "individual-monthly", "studio-enterprise"],
      `${language} must define individual-once, individual-monthly, and studio-enterprise tiers`,
    );
    for (const tier of tiers.items) {
      assert.ok(tier.badge.trim() && tier.name.trim() && tier.audience.trim());
      assert.ok(tier.channelLabel.trim() && tier.channelValue.trim());
      assert.ok(tier.description.trim() && tier.ctaLabel.trim());
      assert.ok(tier.benefits.length >= 3, `${language} tier ${tier.id} must list benefits`);
    }

    assert.ok(faq.title.trim(), `${language} faq.title must be populated`);
    assert.equal(faq.items.length, 4, `${language} must define 4 sponsor FAQ entries`);
    for (const item of faq.items) {
      assert.ok(item.question.trim() && item.answer.trim());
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

test("pickRandomContributors samples unique contributors without mutating the source list", () => {
  const roster = ["A", "B", "C", "D", "E"].map((name) => ({ name }));
  const snapshot = roster.map((entry) => entry.name);
  const picked = pickRandomContributors(roster, 3, () => 0.5);

  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map((entry) => entry.name)).size, 3);
  for (const entry of picked) assert.ok(snapshot.includes(entry.name));
  assert.deepEqual(
    roster.map((entry) => entry.name),
    snapshot,
  );
  assert.deepEqual(
    pickRandomContributors(roster, 3, () => 0).map((entry) => entry.name),
    ["A", "B", "C"],
  );
  assert.equal(pickRandomContributors(roster, 10, () => 0.5).length, roster.length);
  assert.deepEqual(pickRandomContributors([], 3), []);
  assert.match(sponsor, /const parsed = parseContributors\(payload\);/);
  assert.match(sponsor, /pickRandomContributors\(parsed, MAX_VISIBLE_SUPPORTERS\)/);
  assert.doesNotMatch(sponsor, /contributors\.slice\(0, MAX_VISIBLE_SUPPORTERS\)/);
});

test("sponsor ticket stub formats next supporter number and user local date", () => {
  const sponsorTicketStub = readFileSync(
    new URL("../src/components/sponsor-ticket-stub.tsx", import.meta.url),
    "utf8",
  );
  assert.equal(formatSupporterTicketNumber(0), "#1");
  assert.equal(formatSupporterTicketNumber(41), "#42");
  assert.equal(formatSupporterTicketNumber(-3), "#1");
  assert.equal(formatLocalTicketDate(new Date(2026, 0, 5)), "2026.01.05");
  assert.equal(formatLocalTicketDate(new Date(2026, 11, 26)), "2026.12.26");
  assert.match(sponsor, /formatSupporterTicketNumber\(totalSupporters\)/);
  assert.match(sponsorTicketStub, /formatLocalTicketDate\(\)/);
});
