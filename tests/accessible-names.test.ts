import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const downloadPage = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const sponsorPage = readFileSync(
  new URL("../src/components/sponsor-page.tsx", import.meta.url),
  "utf8",
);

test("PortableDownloadSection uses visible text for accessible name and aria-describedby for file details", () => {
  const portableSectionMatch = downloadPage.match(
    /function PortableDownloadSection\([\s\S]*?\n\}\n\nfunction AssetCard/,
  );
  assert.ok(portableSectionMatch, "PortableDownloadSection must exist");
  const section = portableSectionMatch[0];

  assert.doesNotMatch(section, /aria-label=/);
  assert.match(section, /aria-describedby=\{descriptionId\}/);
  assert.match(section, /<span id=\{descriptionId\} className="sr-only">/);
  assert.match(section, /\{`\$\{text\.download\} \$\{asset\.name\}`\}/);
});

test("AssetCard retains its aria-label starting with visible download text", () => {
  const assetCardMatch = downloadPage.match(/function AssetCard\([\s\S]*$/);
  assert.ok(assetCardMatch, "AssetCard must exist");
  assert.match(assetCardMatch[0], /aria-label=\{`\$\{text\.download\} \$\{asset\.name\}`\}/);
});

test("SponsorPage platform cards use visible labels and expose action context via aria-describedby", () => {
  assert.doesNotMatch(sponsorPage, /aria-label=\{getPlatformAriaLabel/);
  assert.match(sponsorPage, /aria-describedby=\{descriptionId\}/);
  assert.match(
    sponsorPage,
    /<span id=\{descriptionId\} className="sr-only">\s*\{getPlatformAriaLabel\(platform\.id, text\)\}\s*<\/span>/,
  );
});
