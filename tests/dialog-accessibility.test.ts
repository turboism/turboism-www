import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dialogWrapper = readFileSync(
  new URL("../src/components/ui/dialog.tsx", import.meta.url),
  "utf8",
);
const featuresPage = readFileSync(
  new URL("../src/components/features-page.tsx", import.meta.url),
  "utf8",
);
const featuresCss = readFileSync(
  new URL("../src/components/features-page.module.css", import.meta.url),
  "utf8",
);

test("Dialog wrapper uses @base-ui/react/dialog primitives", () => {
  assert.match(dialogWrapper, /from "@base-ui\/react\/dialog"/);
  assert.match(dialogWrapper, /DialogPrimitive\.Root/);
  assert.match(dialogWrapper, /DialogPrimitive\.Backdrop/);
  assert.match(dialogWrapper, /DialogPrimitive\.Viewport/);
  assert.match(dialogWrapper, /DialogPrimitive\.Popup/);
  assert.match(dialogWrapper, /DialogPrimitive\.Title/);
  assert.match(dialogWrapper, /DialogPrimitive\.Close/);
});

test("FeaturesPage renders video modal with Base UI Dialog, DialogTitle, and initialFocus on close button", () => {
  assert.match(featuresPage, /from '@\/components\/ui\/dialog'/);
  assert.match(featuresPage, /<Dialog\b/);
  assert.match(featuresPage, /<DialogContent\b/);
  assert.match(featuresPage, /initialFocus=\{closeButtonRef\}/);
  assert.match(featuresPage, /finalFocus=\{lastTriggerRef\}/);
  assert.match(featuresPage, /<DialogTitle\b/);
  assert.match(featuresPage, /<DialogClose\b/);
  assert.doesNotMatch(featuresPage, /role="dialog"/);
  assert.doesNotMatch(featuresPage, /e\.key === 'Escape'/);
});

test("FeaturesPage CSS restores a visible :focus-visible outline on .modalClose", () => {
  assert.match(
    featuresCss,
    /\.modalClose:focus-visible\{outline:2px solid var\(--tb-violet\);outline-offset:2px\}/,
  );
});
