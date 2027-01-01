import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getFeatureAnchorId,
  getFeatureVideos,
  getHomeFeatureItems,
} from "../src/components/features-copy";
import { panelsCopy } from "../src/components/home-panels-copy";
import type { Language } from "../src/lib/i18n";

const LOCALES: Language[] = ["en", "zh", "ja", "ko"];

const FORBIDDEN_COPY_BY_SLUG: Record<string, RegExp[]> = {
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

const SELECTION_BRUSH_VERTEX_PATTERNS: Record<Language, RegExp> = {
  en: /vert(?:ex|ices)/i,
  zh: /顶点/,
  ja: /頂点/,
  ko: /정점/,
};

test("homepage FeaturesPanel items match /features catalog IDs, slugs, titles, and semantic anchors in all 4 locales", () => {
  const baselineVideos = getFeatureVideos("en");
  const baselineSlugs = baselineVideos.map((video) => video.slug);

  assert.equal(baselineSlugs.length, 16, "Expected all 16 features");
  assert.equal(new Set(baselineSlugs).size, 16, "Feature slugs must be unique");

  for (const slug of baselineSlugs) {
    assert.match(
      slug,
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      `Feature slug "${slug}" must be lowercase kebab-case`,
    );
    assert.doesNotMatch(
      slug,
      /^bv1/i,
      `Feature slug "${slug}" must not expose external Bilibili BV video IDs`,
    );
  }

  for (const locale of LOCALES) {
    const videos = getFeatureVideos(locale);
    const homeItems = panelsCopy[locale].features.items;

    assert.deepEqual(
      homeItems,
      getHomeFeatureItems(locale),
      `${locale}: panelsCopy.features.items must be derived from getHomeFeatureItems`,
    );
    assert.equal(homeItems.length, 16, `${locale}: expected 16 homepage feature items`);
    assert.deepEqual(
      homeItems.map((item) => item.id),
      videos.map((video) => video.id),
      `${locale}: homepage feature IDs must match /features catalog`,
    );
    assert.deepEqual(
      homeItems.map((item) => item.slug),
      videos.map((video) => video.slug),
      `${locale}: homepage feature slugs must match /features catalog`,
    );
    assert.deepEqual(
      homeItems.map((item) => item.title),
      videos.map((video) => video.title),
      `${locale}: homepage feature titles must match /features catalog`,
    );

    for (const item of homeItems) {
      assert.equal(
        item.href,
        `/features#${getFeatureAnchorId(item.slug)}`,
        `${locale}: feature "${item.slug}" must link to /features#feature-${item.slug}`,
      );
      assert.ok(
        item.detail.trim().length > 0,
        `${locale}: feature "${item.slug}" must have a non-empty concise detail`,
      );
    }
  }
});

test("unified feature copy blocks known inaccurate descriptions and covers vertex selection in all 4 locales", () => {
  for (const locale of LOCALES) {
    const homeBySlug = new Map(panelsCopy[locale].features.items.map((item) => [item.slug, item]));
    const videoBySlug = new Map(getFeatureVideos(locale).map((video) => [video.slug, video]));

    for (const [slug, forbiddenPatterns] of Object.entries(FORBIDDEN_COPY_BY_SLUG)) {
      const homeItem = homeBySlug.get(slug);
      const video = videoBySlug.get(slug);
      assert.ok(homeItem, `${locale}: missing homepage item for "${slug}"`);
      assert.ok(video, `${locale}: missing /features video for "${slug}"`);

      for (const pattern of forbiddenPatterns) {
        assert.doesNotMatch(
          homeItem.detail,
          pattern,
          `${locale} homepage detail for "${slug}" must not match inaccurate pattern ${pattern}`,
        );
        assert.doesNotMatch(
          video.summary,
          pattern,
          `${locale} /features summary for "${slug}" must not match inaccurate pattern ${pattern}`,
        );
      }
    }

    const selectionBrushHome = homeBySlug.get("selection-brush");
    const selectionBrushVideo = videoBySlug.get("selection-brush");
    assert.ok(selectionBrushHome, `${locale}: missing selection-brush homepage item`);
    assert.ok(selectionBrushVideo, `${locale}: missing selection-brush /features video`);
    assert.match(
      selectionBrushHome.detail,
      SELECTION_BRUSH_VERTEX_PATTERNS[locale],
      `${locale}: selection-brush homepage detail must mention vertex selection`,
    );
    assert.match(
      selectionBrushVideo.summary,
      SELECTION_BRUSH_VERTEX_PATTERNS[locale],
      `${locale}: selection-brush /features summary must mention vertex selection`,
    );
  }
});

test("homepage FeaturesPanel links each card to its /features anchor while keeping the header link and /features scroll/target styles", () => {
  const homePanelsSource = readFileSync(
    new URL("../src/components/home-panels.tsx", import.meta.url),
    "utf8",
  );
  const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
  const featuresPageSource = readFileSync(
    new URL("../src/components/features-page.tsx", import.meta.url),
    "utf8",
  );
  const featuresCss = readFileSync(
    new URL("../src/components/features-page.module.css", import.meta.url),
    "utf8",
  );

  // Homepage retains the overview link and turns each card into an accessible Link.
  assert.match(homePanelsSource, /<Link className="vh-panel-link" href="\/features">/);
  assert.match(homePanelsSource, /<Link className="vh-feat-card" href=\{item\.href\}>/);
  assert.match(homeCss, /\.vh-feat-card:hover\s*\{/);
  assert.match(homeCss, /\.vh-feat-card:focus-visible\s*\{[^}]*outline:\s*2px solid/);

  // /features cards expose matching feature-<slug> anchors with header clearance and :target highlight.
  assert.match(featuresPageSource, /id=\{`feature-\$\{slug\}`\}/);
  assert.match(featuresPageSource, /data-targeted=\{isTargeted \? ["']true["'] : undefined\}/);
  assert.match(
    featuresCss,
    /\.pillarSection\{[^}]*scroll-margin-top:calc\(var\(--tb-header-height/,
  );
  assert.match(featuresCss, /\.card\{[^}]*scroll-margin-top:calc\(var\(--tb-header-height/);
  assert.match(
    featuresCss,
    /\.card:target,\.card\[data-targeted="true"\]\{[^}]*border-color:var\(--tb-violet\)/,
  );
  assert.match(
    featuresCss,
    /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\.card[\s\S]*?transition:none/,
  );
});
