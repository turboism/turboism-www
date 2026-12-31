import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { panelsCopy } from "../src/components/home-panels-copy";
import { docsPath } from "../src/data/home-copy";

const LOCALES = ["en", "zh", "ja", "ko"] as const;

const FORBIDDEN_SNIPPETS = [
  /@TurboismPlugin/,
  /\bimplements\s+Plugin\b/,
  /\bonEnable\b/,
  /\bon_enable\b/,
  /\baddPanel\b/,
  /\badd_panel\b/,
];

const FEATURE_EXPECTATIONS = {
  en: {
    frameAnimation: {
      title: "Frame animation import",
      expected: [/sprite sheets|image sequences/i, /visibility/i, /parameter/i],
      forbidden: [/timeline keyframes/i],
    },
    model3d: {
      title: "3D model import",
      expected: [/GLB/, /glTF/, /OBJ/, /ZIP/, /meshes/i, /textures/i],
      forbidden: [/reference underlays/i],
    },
    nativeTab: {
      title: "Native tab enhancements",
      expected: [/keyword filtering/i, /Parameter/, /Deformer/, /Scene/, /Log/],
      forbidden: [/open projects/i],
    },
  },
  zh: {
    frameAnimation: {
      title: "帧动画导入",
      expected: [/精灵图/, /序列帧/, /可见性/, /参数/],
      forbidden: [/时间轴关键帧/],
    },
    model3d: {
      title: "3D 模型导入",
      expected: [/GLB/, /glTF/, /OBJ/, /ZIP/, /网格/, /贴图/],
      forbidden: [/参考底稿/],
    },
    nativeTab: {
      title: "原生 Tab 增强",
      expected: [/关键词过滤/, /参数/, /变形器/, /场景/, /日志/],
      forbidden: [/管理打开的工程/],
    },
  },
  ja: {
    frameAnimation: {
      title: "フレームアニメーションのインポート",
      expected: [/スプライトシート/, /連番画像/, /パラメータ/],
      forbidden: [/タイムラインのキー/],
    },
    model3d: {
      title: "3D モデルのインポート",
      expected: [/GLB/, /glTF/, /OBJ/, /ZIP/, /メッシュ/, /テクスチャ/],
      forbidden: [/参考下敷き/],
    },
    nativeTab: {
      title: "ネイティブ Tab 強化",
      expected: [/キーワード検索/, /パラメータ/, /デフォーマ/, /シーン/, /ログ/],
      forbidden: [/開いているプロジェクト/],
    },
  },
  ko: {
    frameAnimation: {
      title: "프레임 애니메이션 가져오기",
      expected: [/스프라이트 시트/, /연속 이미지/, /파라미터/],
      forbidden: [/타임라인 키/],
    },
    model3d: {
      title: "3D 모델 가져오기",
      expected: [/GLB/, /glTF/, /OBJ/, /ZIP/, /메쉬/, /텍스처/],
      forbidden: [/참조 밑그림/],
    },
    nativeTab: {
      title: "네이티브 Tab 강화",
      expected: [/키워드 필터/, /파라미터/, /디포머/, /씬/, /로그/],
      forbidden: [/열어둔 프로젝트/],
    },
  },
} as const;

test("homepage SDK samples use real TurboismPlugin lifecycle contracts and channel-aware docs paths across all locales", () => {
  const homePanelsSource = readFileSync(
    new URL("../src/components/home-panels.tsx", import.meta.url),
    "utf8",
  );
  assert.match(homePanelsSource, /<DocPanel\s+lang=\{lang\}\s+copy=\{copy\.sdk\}\s*\/>/);
  assert.match(homePanelsSource, /docsPath\(lang,\s*active\.docHref\)/);

  for (const locale of LOCALES) {
    const sdk = panelsCopy[locale].sdk;

    assert.equal("href" in sdk, false, `${locale}: sdk must not hardcode a static href field`);
    assert.doesNotMatch(
      JSON.stringify(sdk),
      /https?:\/\/turboism\.dev/,
      `${locale}: sdk copy must not hardcode production turboism.dev URLs`,
    );
    assert.match(sdk.subtitle, /0\.70\.16/, `${locale}: subtitle must clarify Stable 0.70.16`);
    assert.match(sdk.subtitle, /0\.70\.17\+/, `${locale}: subtitle must clarify Beta 0.70.17+`);

    const javaSample = sdk.code.langs.find((lang) => lang.key === "java");
    const pythonSample = sdk.code.langs.find((lang) => lang.key === "python");
    assert.ok(javaSample, `${locale}: missing java sample`);
    assert.ok(pythonSample, `${locale}: missing python sample`);
    assert.equal(
      sdk.code.langs[0]?.key,
      "java",
      `${locale}: default SDK sample must be java (Stable)`,
    );

    assert.equal(
      docsPath(locale, javaSample.docHref),
      `/docs/${locale}/build-a-plugin/overview`,
      `${locale}: java sample must route to Stable plugin overview`,
    );
    assert.equal(
      docsPath(locale, pythonSample.docHref),
      `/docs/${locale}/beta/build-a-plugin/overview`,
      `${locale}: python sample must route to Beta plugin overview`,
    );

    const javaText = javaSample.lines.join("\n");
    const pythonText = pythonSample.lines.join("\n");

    for (const pattern of FORBIDDEN_SNIPPETS) {
      assert.doesNotMatch(
        javaText,
        pattern,
        `${locale} Java sample must not match fictional ${pattern}`,
      );
      assert.doesNotMatch(
        pythonText,
        pattern,
        `${locale} Python sample must not match fictional ${pattern}`,
      );
    }

    assert.match(javaText, /implements TurboismPlugin/);
    assert.match(javaText, /plugin\.json/);
    assert.match(javaText, /void init\(PluginContext /);
    assert.match(javaText, /void enable\(\)/);
    assert.match(javaText, /void disable\(\)/);
    assert.match(javaText, /void shutdown\(\)/);

    assert.match(pythonText, /plugin\.json/);
    assert.match(pythonText, /def init\(self, ctx\)/);
    assert.match(pythonText, /def enable\(self\)/);
    assert.match(pythonText, /def disable\(self\)/);
    assert.match(pythonText, /def shutdown\(self\)/);
  }
});

test("homepage feature preview summaries match first-party plugin capabilities across all locales", () => {
  for (const locale of LOCALES) {
    const items = panelsCopy[locale].features.items;
    const expectations = FEATURE_EXPECTATIONS[locale];

    for (const [key, spec] of Object.entries(expectations)) {
      const item = items.find((entry) => entry.title === spec.title);
      assert.ok(item, `${locale}: missing feature preview item "${spec.title}" (${key})`);

      for (const pattern of spec.expected) {
        assert.match(
          item.detail,
          pattern,
          `${locale} "${spec.title}" detail must match ${pattern}`,
        );
      }

      for (const pattern of spec.forbidden) {
        assert.doesNotMatch(
          item.detail,
          pattern,
          `${locale} "${spec.title}" detail must not match outdated claim ${pattern}`,
        );
      }
    }
  }
});
