import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { changelogCopy } from "../src/components/changelog-copy";
import { downloadCopy } from "../src/components/download-copy";
import type { Language } from "../src/lib/i18n";

const downloadPage = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const changelogPage = readFileSync(
  new URL("../src/components/changelog-page.tsx", import.meta.url),
  "utf8",
);

const LANGUAGES: Language[] = ["en", "ko", "zh", "ja"];

test("downloadCopy and changelogCopy define distinct localized per-asset SHA-256 labels", () => {
  for (const lang of LANGUAGES) {
    const dl = downloadCopy[lang];
    const cl = changelogCopy[lang];

    assert.ok(dl.installerChecksum.trim().length > 0, `${lang} download installerChecksum`);
    assert.ok(dl.portableChecksum.trim().length > 0, `${lang} download portableChecksum`);
    assert.notEqual(
      dl.installerChecksum,
      dl.portableChecksum,
      `${lang} download checksum labels must be distinct`,
    );
    assert.match(dl.installerChecksum, /SHA-256/);
    assert.match(dl.portableChecksum, /SHA-256/);

    assert.ok(cl.installerChecksum.trim().length > 0, `${lang} changelog installerChecksum`);
    assert.ok(cl.portableChecksum.trim().length > 0, `${lang} changelog portableChecksum`);
    assert.notEqual(
      cl.installerChecksum,
      cl.portableChecksum,
      `${lang} changelog checksum labels must be distinct`,
    );
    assert.match(cl.installerChecksum, /SHA-256/);
    assert.match(cl.portableChecksum, /SHA-256/);
    assert.equal(
      "checksum" in cl,
      false,
      `${lang} changelogCopy must not retain the unlabeled checksum field`,
    );
  }
});

test("DownloadPageView renders installer and portable checksumUrl links independently and omits null checksums", () => {
  const archiveSectionMatch = downloadPage.match(
    /<div className=\{styles\.archiveLinks\}>([\s\S]*?)<\/div>/,
  );
  assert.ok(archiveSectionMatch, "archiveLinks container must exist in download-page.tsx");
  const archiveLinks = archiveSectionMatch[1];

  assert.doesNotMatch(
    downloadPage,
    /item\.installer\?\.checksumUrl\s*\?\?\s*item\.portable\?\.checksumUrl/,
    "DownloadPageView must not collapse installer and portable checksum URLs",
  );
  assert.match(
    archiveLinks,
    /\{item\.installer\?\.checksumUrl && \(\s*<a className=\{styles\.archiveLink\} href=\{item\.installer\.checksumUrl\}[^>]*>\s*\{text\.installerChecksum\}\s*<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>\s*<\/a>\s*\)\}/,
  );
  assert.match(
    archiveLinks,
    /\{item\.portable\?\.checksumUrl && \(\s*<a className=\{styles\.archiveLink\} href=\{item\.portable\.checksumUrl\}[^>]*>\s*\{text\.portableChecksum\}\s*<span className="sr-only">\{` \(v\$\{item\.version\}\)`\}<\/span>\s*<\/a>\s*\)\}/,
  );
  assert.doesNotMatch(archiveLinks, />\s*SHA-256\s*</);

  const installerIndex = archiveLinks.indexOf("href={item.installer.url}");
  const installerChecksumIndex = archiveLinks.indexOf("href={item.installer.checksumUrl}");
  const portableIndex = archiveLinks.indexOf("href={item.portable.url}");
  const portableChecksumIndex = archiveLinks.indexOf("href={item.portable.checksumUrl}");

  assert.ok(
    installerIndex !== -1 &&
      installerChecksumIndex > installerIndex &&
      portableIndex > installerChecksumIndex &&
      portableChecksumIndex > portableIndex,
    "Each checksum link must appear beside its matching package link",
  );
});

test("ChangelogPageView renders installer and portable checksumUrl links independently and omits null checksums", () => {
  const entryLinksMatch = changelogPage.match(
    /<div className=\{styles\.entryLinks\}>([\s\S]*?)<\/div>/,
  );
  assert.ok(entryLinksMatch, "entryLinks container must exist in changelog-page.tsx");
  const entryLinks = entryLinksMatch[1];

  assert.doesNotMatch(
    changelogPage,
    /entry\.installer\?\.checksumUrl\s*\?\?\s*entry\.portable\?\.checksumUrl/,
    "ChangelogPageView must not collapse installer and portable checksum URLs",
  );
  assert.match(
    entryLinks,
    /\{entry\.installer\?\.checksumUrl && \(\s*<a[\s\S]*?className=\{styles\.secondaryLink\}[\s\S]*?href=\{entry\.installer\.checksumUrl\}[\s\S]*?>\s*\{text\.installerChecksum\}\s*<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>\s*<\/a>\s*\)\}/,
  );
  assert.match(
    entryLinks,
    /\{entry\.portable\?\.checksumUrl && \(\s*<a[\s\S]*?className=\{styles\.secondaryLink\}[\s\S]*?href=\{entry\.portable\.checksumUrl\}[\s\S]*?>\s*\{text\.portableChecksum\}\s*<span className="sr-only">\{` \(v\$\{entry\.version\}\)`\}<\/span>\s*<\/a>\s*\)\}/,
  );
  assert.doesNotMatch(entryLinks, /\{text\.checksum\}/);

  const installerIndex = entryLinks.indexOf("href={entry.installer.url}");
  const installerChecksumIndex = entryLinks.indexOf("href={entry.installer.checksumUrl}");
  const portableIndex = entryLinks.indexOf("href={entry.portable.url}");
  const portableChecksumIndex = entryLinks.indexOf("href={entry.portable.checksumUrl}");

  assert.ok(
    installerIndex !== -1 &&
      installerChecksumIndex > installerIndex &&
      portableIndex > installerChecksumIndex &&
      portableChecksumIndex > portableIndex,
    "Each checksum link must appear beside its matching package link",
  );
});
