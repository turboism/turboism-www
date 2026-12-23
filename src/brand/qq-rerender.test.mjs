import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// React rewrites innerHTML whenever the dangerouslySetInnerHTML object identity changes. A fresh
// object per render therefore wipes the QQ behaviour attachQQ installed whenever a parent re-renders.
test("the QQ host keeps one innerHTML object per locale across re-renders", () => {
  const shell = readFileSync(new URL("shell.tsx", import.meta.url), "utf8");
  assert.match(shell, /useMemo\(\(\) => \(\{ __html: qqMarkup\(locale\) \}\), \[locale\]\)/);
  assert.match(shell, /dangerouslySetInnerHTML=\{html\}/);
  assert.doesNotMatch(shell, /dangerouslySetInnerHTML=\{\{/);
});
