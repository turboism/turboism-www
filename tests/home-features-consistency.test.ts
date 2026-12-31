import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  featureAnchorHref,
  featureAnchorId,
  getFeatureVideos,
} from "../src/components/features-copy";
import { panelsCopy } from "../src/components/home-panels-copy";
import type { Language } from "../src/lib/i18n";

const LOCALES: Language[] = ["en", "zh", "ja", "ko"];
const SEMANTIC_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const FORBIDDEN_COPY_PATTERNS: Record<string, RegExp[]> = {
  "native-tab-enhancements": [
    /manage open projects/i,
    /管理打开的工程/,
    /開いているプロジェクトをタブで管理/,
    /열어둔 프로젝트를 탭으로 관리/,
  ],
  "3d-model-import": [/reference underlays?/i, /参考底稿/, /参考下敷き/, /참조 밑그림/],
  "batch-parameter-transfer": [
    /copy values and keys/i,
    /复制数值与关键帧/,
    /値とキーをパラメータ間で一括コピー/,
    /값과 키를 파라미터 사이에 일괄 복사/,
  ],
  "frame-animation-import": [
    /timeline keyframes?/i,
    /时间轴关键帧/,
    /タイムラインのキー/,
    /타임라인 키/,
  ],
};

const REQUIRED_VERTEX_PATTERNS: Record<Language, RegExp> = {
  en: /vert(?:ex|ices)/i,
  zh: /顶点/,
  ja: /頂点/,
  ko: /정점/,
};

test("homepage FeaturesPanel items and /features catalog stay unified across all 4 locales", () => {
  const baselineVideos = getFeatureVideos("en");
  assert.equal(baselineVideos.length, 16, "Expected 16 canonical features");

  const slugs = baselineVideos.map((video) => video.slug);
  assert.equal(new Set(slugs).size, 16, "Feature slugs must be unique");
  for (const slug of slugs) {
    assert.match(
      slug,
      SEMANTIC_SLUG_PATTERN,
      `Slug "${slug}" must be semantic lowercase kebab-case`,
    );
    assert.doesNotMatch(slug, /^bv/i, `Slug "${slug}" must not expose Bilibili BV IDs`);
  }

  for (const locale of LOCALES) {
    const videos = getFeatureVideos(locale);
    const homeItems = panelsCopy[locale].features.items;

    assert.equal(
      homeItems.length,
      videos.length,
      `${locale}: homepage feature count must match /features`,
    );
    assert.deepEqual(
      homeItems.map((item) => item.id),
      videos.map((video) => video.id),
      `${locale}: homepage feature IDs must match /features`,
    );
    assert.deepEqual(
      homeItems.map((item) => item.slug),
      videos.map((video) => video.slug),
      `${locale}: homepage feature slugs must match /features`,
    );
    assert.deepEqual(
      homeItems.map((item) => item.title),
      videos.map((video) => video.title),
      `${locale}: homepage feature titles must match /features`,
    );

    for (let i = 0; i < videos.length; i++) {
      const video = videos[i];
      const item = homeItems[i];
      assert.equal(
        video.anchorId,
        featureAnchorId(video.slug),
        `${locale}: /features video ${video.slug} must expose anchorId=${featureAnchorId(video.slug)}`,
      );
      assert.equal(
        item.href,
        featureAnchorHref(video.slug),
        `${locale}: homepage item ${item.slug} must link to /features#${featureAnchorId(video.slug)}`,
      );
      assert.ok(
        item.detail.trim().length > 0,
        `${locale}: homepage item ${item.slug} detail must be non-empty`,
      );

      const forbiddenPatterns = FORBIDDEN_COPY_PATTERNS[video.slug];
      if (forbiddenPatterns) {
        for (const pattern of forbiddenPatterns) {
          assert.doesNotMatch(
            item.detail,
            pattern,
            `${locale}: homepage detail for ${video.slug} regressed to inaccurate copy (${pattern})`,
          );
          assert.doesNotMatch(
            video.summary,
            pattern,
            `${locale}: /features summary for ${video.slug} regressed to inaccurate copy (${pattern})`,
          );
        }
      }

      if (video.slug === "selection-brush") {
        assert.match(
          item.detail,
          REQUIRED_VERTEX_PATTERNS[locale],
          `${locale}: selection-brush homepage detail must mention vertex selection`,
        );
        assert.match(
          video.summary,
          REQUIRED_VERTEX_PATTERNS[locale],
          `${locale}: selection-brush /features summary must mention vertex selection`,
        );
      }
    }
  }
});

test("FeaturesPanel links cards to /features anchors and preserves header overview link", () => {
  const homePanelsSource = readFileSync(
    new URL("../src/components/home-panels.tsx", import.meta.url),
    "utf8",
  );
  const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

  assert.match(homePanelsSource, /<Link className="vh-panel-link" href="\/features">/);
  assert.match(homePanelsSource, /<Link className="vh-feat-card" href=\{item\.href\}>/);
  assert.match(homeCss, /\.vh-feat-card:hover\s*\{/);
  assert.match(homeCss, /\.vh-feat-card:focus-visible\s*\{[^}]*outline:\s*2px solid/);
});

test("FeaturesPage exposes card anchors with fixed-header scroll clearance and :target highlight", () => {
  const featuresPageSource = readFileSync(
    new URL("../src/components/features-page.tsx", import.meta.url),
    "utf8",
  );
  const featuresCss = readFileSync(
    new URL("../src/components/features-page.module.css", import.meta.url),
    "utf8",
  );

  assert.match(featuresPageSource, /<article\s+id=\{anchorId\}/);
  assert.match(featuresPageSource, /data-target=\{isTargeted \? ['"]true['"] : undefined\}/);
  assert.match(
    featuresCss,
    /\.pillarSection\{[^}]*scroll-margin-top:calc\(var\(--tb-header-height/,
  );
  assert.match(featuresCss, /\.card\{[^}]*scroll-margin-top:calc\(var\(--tb-header-height/);
  assert.match(
    featuresCss,
    /\.card:target,\.card\[data-target="true"\]\{[^}]*border-color:var\(--tb-violet\)/,
  );
  assert.match(
    featuresCss,
    /\.card:target \.cardTitle,\.card\[data-target="true"\] \.cardTitle\{color:var\(--tb-violet\)\}/,
  );
  assert.match(
    featuresCss,
    /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\.card,\.cardTitle[\s\S]*?transition:none/,
  );
});
