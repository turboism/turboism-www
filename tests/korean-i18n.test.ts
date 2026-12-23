import test from "node:test";
import assert from "node:assert/strict";
import { isLanguage, translations } from "../src/lib/i18n";
import { downloadCopy } from "../src/components/download-copy";
import { capabilities } from "../src/components/violet-hero";
import navigation from "../src/brand/navigation.json";
import { qqMarkup } from "../src/brand/qq.mjs";

test("Korean is a supported persisted website language", () => {
  assert.equal(isLanguage("ko"), true);
  for (const locale of ["en", "zh", "ja"]) assert.equal(isLanguage(locale), true);
  for (const locale of ["kr", "unknown", "", null]) assert.equal(isLanguage(locale), false);
});

test("Korean copy covers every existing download and navigation field", () => {
  const downloads = downloadCopy as Record<string, Record<string, string>>;
  const labels = navigation.labels as Record<string, Record<string, string>>;
  assert.ok(downloads.ko);
  assert.ok(labels.ko);
  assert.deepEqual(Object.keys(downloads.ko).sort(), Object.keys(downloads.en).sort());
  assert.deepEqual(Object.keys(labels.ko).sort(), Object.keys(labels.en).sort());
  for (const [key, value] of Object.entries(downloads.ko)) {
    if (key === "intro")
      assert.equal(value, "", "The introductory tagline is intentionally removed");
    else assert.ok(value.trim().length > 0, `Korean ${key} must remain translated`);
  }
  assert.match(downloads.ko.notes, /[가-힣]/);
  assert.ok((translations as Record<string, unknown>).ko);
  const words = capabilities as Record<string, string[]>;
  assert.equal(words.ko?.length, words.en.length);
});

test("Korean QQ controls do not silently render English labels", () => {
  const markup = qqMarkup("ko");
  assert.match(markup, /[가-힣]/);
  assert.match(markup, /726739398/);
  assert.doesNotMatch(markup, /Copy ID|Join the Turboism QQ group/);
});
