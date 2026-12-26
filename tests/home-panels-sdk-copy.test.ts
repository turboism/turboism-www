import assert from "node:assert/strict";
import test from "node:test";
import { panelsCopy } from "../src/components/home-panels-copy";

const LOCALES = ["en", "zh", "ja", "ko"] as const;

const FORBIDDEN_SNIPPETS = [
  /@TurboismPlugin/,
  /\bimplements\s+Plugin\b/,
  /\bonEnable\b/,
  /\bon_enable\b/,
  /\baddPanel\b/,
  /\badd_panel\b/,
];

test("homepage SDK samples use real TurboismPlugin lifecycle contracts across all locales", () => {
  for (const locale of LOCALES) {
    const sdk = panelsCopy[locale].sdk;

    assert.notEqual(
      sdk.href,
      "https://turboism.dev/docs",
      `${locale}: sdk.href must not point to bare Stable https://turboism.dev/docs`,
    );
    assert.equal(
      sdk.href,
      `https://turboism.dev/docs/${locale}/beta/build-a-plugin/overview`,
      `${locale}: sdk.href must point to the localized Beta plugin overview`,
    );
    assert.match(sdk.subtitle, /0\.70\.16/, `${locale}: subtitle must clarify Stable 0.70.16`);
    assert.match(sdk.subtitle, /0\.70\.17\+/, `${locale}: subtitle must clarify Beta 0.70.17+`);

    const javaSample = sdk.code.langs.find((lang) => lang.key === "java");
    const pythonSample = sdk.code.langs.find((lang) => lang.key === "python");
    assert.ok(javaSample, `${locale}: missing java sample`);
    assert.ok(pythonSample, `${locale}: missing python sample`);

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
