import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import {
  featuresCopy,
  getFeatureVideos,
  type FeaturePillarId,
} from "../src/components/features-copy";
import { docsPath } from "../src/data/home-copy";
import type { Language } from "../src/lib/i18n";

const LOCALES: Language[] = ["en", "zh", "ja", "ko"];
const EXPECTED_PILLARS: FeaturePillarId[] = ["modeling", "rigging", "assets", "workflow"];
const ALLOWED_DOC_HREFS = new Set([
  "reference/keyboard-shortcuts",
  "use/first-party-plugins#modeling",
  "use/first-party-plugins#workflow",
  "use/first-party-plugins#analysis-and-performance",
  "use/first-party-plugins#appearance",
]);
const EXPECTED_DOC_HREFS: Record<string, string> = {
  BV1rPnN6qEzy: "use/first-party-plugins#modeling",
  BV12YnN6mEqB: "use/first-party-plugins#modeling",
  BV1tYnz61Eyo: "use/first-party-plugins#modeling",
  BV1A9sL6UErQ: "use/first-party-plugins#modeling",
  BV1i7y2zpEDJ: "use/first-party-plugins#modeling",
  BV1c8WB66Ehi: "use/first-party-plugins#modeling",
  BV1r8WB6zE36: "use/first-party-plugins#modeling",
  BV13AnB67Ejw: "use/first-party-plugins#workflow",
  BV1wcnN66EfM: "use/first-party-plugins#modeling",
  BV1AFnN63EX3: "use/first-party-plugins#modeling",
  BV1pFyWziEZu: "use/first-party-plugins#modeling",
  BV1U2ni6uE3j: "reference/keyboard-shortcuts",
  BV11Xni6NEHn: "use/first-party-plugins#appearance",
  BV1A4WB6kE3Z: "use/first-party-plugins#workflow",
  BV1CFyWziED4: "use/first-party-plugins#workflow",
  BV1tk1szSE6e: "use/first-party-plugins#analysis-and-performance",
};

const MARKETPLACE_TERMS: Record<Language, RegExp> = {
  en: /Plugin Market/i,
  zh: /插件市场/,
  ja: /プラグインマーケット/,
  ko: /플러그인 마켓/,
};

const RUNTIME_BUILTIN_TERMS: Record<Language, RegExp> = {
  en: /runtime/i,
  zh: /运行时内置/,
  ja: /ランタイム組み込み/,
  ko: /런타임 내장/,
};

test("features-copy organizes all 16 features into 4 workflow pillars across all 4 locales", () => {
  const baselineIds = getFeatureVideos("en").map((video) => video.id);
  assert.equal(baselineIds.length, 16, "Expected all 16 feature videos");
  assert.equal(new Set(baselineIds).size, 16, "Feature IDs must be unique");

  for (const id of baselineIds) {
    assert.ok(
      existsSync(new URL(`../public/features/${id}.webp`, import.meta.url)),
      `Expected thumbnail public/features/${id}.webp to exist`,
    );
  }

  for (const locale of LOCALES) {
    const copy = featuresCopy[locale];
    assert.ok(copy.title.trim().length > 0, `${locale} title must be non-empty`);
    assert.ok(copy.lead.trim().length > 0, `${locale} lead must be non-empty`);
    assert.ok(copy.pillarNavLabel.trim().length > 0, `${locale} pillarNavLabel must be non-empty`);
    assert.ok(copy.readDocs.trim().length > 0, `${locale} readDocs must be non-empty`);
    assert.deepEqual(
      copy.pillars.map((pillar) => pillar.id),
      EXPECTED_PILLARS,
      `${locale} pillars must match expected workflow pillar order`,
    );

    for (const pillar of copy.pillars) {
      assert.ok(
        pillar.title.trim().length > 0,
        `${locale} pillar ${pillar.id} title must be non-empty`,
      );
      assert.ok(
        pillar.description.trim().length > 0,
        `${locale} pillar ${pillar.id} description must be non-empty`,
      );
    }

    const videos = getFeatureVideos(locale);
    assert.deepEqual(
      videos.map((video) => video.id),
      baselineIds,
      `${locale} feature list must preserve all 16 IDs`,
    );

    const normalizedTitles = videos.map((video) => video.title.trim());
    assert.equal(
      new Set(normalizedTitles).size,
      videos.length,
      `${locale} feature titles must be unique so card doc links have distinct accessible names`,
    );

    const counts = new Map<FeaturePillarId, number>();
    for (const video of videos) {
      assert.ok(
        EXPECTED_PILLARS.includes(video.pillar),
        `${locale} feature ${video.id} has unknown pillar ${video.pillar}`,
      );
      assert.ok(
        video.title.trim().length > 0,
        `${locale} feature ${video.id} title must be non-empty`,
      );
      assert.ok(
        video.summary.trim().length > 0,
        `${locale} feature ${video.id} summary must be non-empty`,
      );
      assert.ok(
        video.highlights.length >= 2 && video.highlights.every((item) => item.trim().length > 0),
        `${locale} feature ${video.id} must provide non-empty highlights`,
      );
      assert.ok(
        video.docHref && docsPath(locale, video.docHref).startsWith(`/docs/${locale}/`),
        `${locale} feature ${video.id} must have a valid locale-aware docHref`,
      );
      assert.ok(
        ALLOWED_DOC_HREFS.has(video.docHref),
        `${locale} feature ${video.id} docHref "${video.docHref}" must be a controlled doc route`,
      );
      assert.notEqual(
        video.docHref,
        "use/overview",
        `${locale} feature ${video.id} must not link to use/overview`,
      );
      assert.notEqual(
        video.docHref,
        "use/first-party-plugins",
        `${locale} feature ${video.id} must not link to unanchored use/first-party-plugins`,
      );
      assert.equal(
        video.docHref,
        EXPECTED_DOC_HREFS[video.id],
        `${locale} feature ${video.id} docHref must match expected target`,
      );
      assert.equal(
        docsPath(locale, video.docHref),
        `/docs/${locale}/${EXPECTED_DOC_HREFS[video.id]}`,
        `${locale} feature ${video.id} resolved docsPath must preserve locale and anchor`,
      );
      counts.set(video.pillar, (counts.get(video.pillar) ?? 0) + 1);
    }

    for (const pillarId of EXPECTED_PILLARS) {
      assert.ok(
        (counts.get(pillarId) ?? 0) >= 2,
        `${locale} pillar ${pillarId} must contain at least 2 features`,
      );
    }
  }
});

test("features-copy routes and localized capability descriptions stay aligned with docs and releases", () => {
  for (const locale of LOCALES) {
    const videosById = new Map(getFeatureVideos(locale).map((video) => [video.id, video]));

    const perfVideo = videosById.get("BV1tk1szSE6e");
    assert.ok(perfVideo, `${locale} must include BV1tk1szSE6e`);
    assert.equal(
      perfVideo.docHref,
      "use/first-party-plugins#analysis-and-performance",
      `${locale} BV1tk1szSE6e must link to use/first-party-plugins#analysis-and-performance`,
    );

    const shortcutsVideo = videosById.get("BV1U2ni6uE3j");
    assert.ok(shortcutsVideo, `${locale} must include BV1U2ni6uE3j`);
    assert.equal(
      shortcutsVideo.docHref,
      "reference/keyboard-shortcuts",
      `${locale} BV1U2ni6uE3j must link to reference/keyboard-shortcuts`,
    );
    assert.ok(
      shortcutsVideo.summary.includes("Ctrl+K") && shortcutsVideo.summary.includes("Cmd+K"),
      `${locale} BV1U2ni6uE3j summary must mention both Ctrl+K and Cmd+K`,
    );
    const shortcutsHighlights = shortcutsVideo.highlights.join(" ");
    assert.ok(
      shortcutsHighlights.includes("Ctrl+K") && shortcutsHighlights.includes("Cmd+K"),
      `${locale} BV1U2ni6uE3j highlights must mention both Ctrl+K and Cmd+K`,
    );

    const paramLockVideo = videosById.get("BV1r8WB6zE36");
    assert.ok(paramLockVideo, `${locale} must include BV1r8WB6zE36`);
    assert.match(
      paramLockVideo.summary,
      MARKETPLACE_TERMS[locale],
      `${locale} BV1r8WB6zE36 summary must clarify Plugin Market availability`,
    );
    assert.match(
      paramLockVideo.highlights.join(" "),
      MARKETPLACE_TERMS[locale],
      `${locale} BV1r8WB6zE36 highlights must clarify Plugin Market availability`,
    );

    const atlasLockVideo = videosById.get("BV1pFyWziEZu");
    assert.ok(atlasLockVideo, `${locale} must include BV1pFyWziEZu`);
    assert.match(
      atlasLockVideo.summary,
      RUNTIME_BUILTIN_TERMS[locale],
      `${locale} BV1pFyWziEZu summary must clarify built-in runtime capability`,
    );
    assert.match(
      atlasLockVideo.highlights.join(" "),
      RUNTIME_BUILTIN_TERMS[locale],
      `${locale} BV1pFyWziEZu highlights must clarify built-in runtime capability`,
    );

    const copy = featuresCopy[locale];
    assert.match(
      copy.lead,
      MARKETPLACE_TERMS[locale],
      `${locale} lead must distinguish Plugin Market extensions alongside built-in and first-party capabilities`,
    );
  }
});

test("FeaturesPage renders pillar navigation, card summaries, docs links, and deduplicated timeout fallback", () => {
  const source = readFileSync(
    new URL("../src/components/features-page.tsx", import.meta.url),
    "utf8",
  );

  assert.match(source, /aria-label=\{text\.pillarNavLabel\}/);
  assert.match(source, /href=\{`#pillar-\$\{pillar\.id\}`\}/);
  assert.match(source, /id=\{`pillar-\$\{pillar\.id\}`\}/);
  assert.match(source, /aria-labelledby=\{`pillar-heading-\$\{pillar\.id\}`\}/);
  assert.match(source, /docsPath\(lang,\s*docHref\)/);
  assert.match(source, /docsPath\(lang,\s*activeVideo\.docHref\)/);
  assert.match(source, /className=\{styles\.fallbackSummaryCard\}/);
  assert.match(source, /className=\{styles\.fallbackHighlights\}/);
  assert.match(source, /\{text\.readDocs\}/);

  const summaryMatches = source.match(/\{activeVideo\.summary\}/g) ?? [];
  assert.equal(
    summaryMatches.length,
    1,
    "activeVideo.summary should only render once in modalHeader, not duplicated in fallback",
  );
  assert.doesNotMatch(
    source,
    /fallbackSummaryText/,
    "fallbackSummaryCard must not duplicate activeVideo.summary",
  );
  assert.match(
    source,
    /playerState !== ['"]failed['"]\s*&&\s*\(\s*<div className=\{styles\.modalFooter\}>/,
    "modalFooter must be hidden when playerState === 'failed' to avoid duplicate action links",
  );
});
