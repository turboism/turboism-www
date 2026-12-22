import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { featureDemos } from '../src/data/feature-demos';
import type { Language } from '../src/lib/i18n';

const LOCALES: readonly Language[] = ['en', 'zh', 'ja', 'ko'];

const featuresPageSource = readFileSync(
  new URL('../src/components/features-page.tsx', import.meta.url),
  'utf8',
);
const featuresPageCss = readFileSync(
  new URL('../src/components/features-page.module.css', import.meta.url),
  'utf8',
);

test('featureDemos catalog defines all 16 demos with complete localized titles, summaries, and transcripts', () => {
  assert.equal(featureDemos.length, 16);

  const seenIds = new Set<string>();
  for (const demo of featureDemos) {
    assert.match(demo.id, /^BV[0-9A-Za-z]+$/, `invalid Bilibili bvid: ${demo.id}`);
    assert.ok(!seenIds.has(demo.id), `duplicate demo id: ${demo.id}`);
    seenIds.add(demo.id);
    assert.equal(typeof demo.hasAudio, 'boolean');

    for (const locale of LOCALES) {
      const entry = demo.locales[locale];
      assert.ok(entry, `missing ${locale} locale for ${demo.id}`);
      assert.ok(entry.title.trim().length > 0, `empty title for ${demo.id} (${locale})`);
      assert.ok(entry.summary.trim().length > 0, `empty summary for ${demo.id} (${locale})`);
      assert.ok(
        Array.isArray(entry.transcript) && entry.transcript.length >= 3,
        `expected at least 3 transcript steps for ${demo.id} (${locale})`,
      );
      for (const step of entry.transcript) {
        assert.ok(step.trim().length > 0, `empty transcript step for ${demo.id} (${locale})`);
      }
    }
  }
});

test('FeaturesPage renders shared Accordion transcript disclosure, media-alternative label, and card text alternatives', () => {
  assert.match(featuresPageSource, /from '@\/data\/feature-demos'/);
  assert.match(
    featuresPageSource,
    /Accordion,\s*AccordionContent,\s*AccordionItem,\s*AccordionTrigger[\s\S]*from '@\/components\/ui\/accordion'/,
  );

  // Media-alternative label appears below the modal iframe and covers all 4 locales.
  const iframeIndex = featuresPageSource.indexOf('<iframe');
  const mediaNoteIndex = featuresPageSource.indexOf('{mediaNote}');
  const accordionIndex = featuresPageSource.indexOf('<Accordion');
  assert.ok(iframeIndex > -1, 'modal iframe must be rendered');
  assert.ok(mediaNoteIndex > iframeIndex, 'media-alternative note must render below the modal iframe');
  assert.ok(accordionIndex > mediaNoteIndex, 'Accordion transcript must render inside the modal transcript section');

  assert.match(featuresPageSource, /<AccordionTrigger[^>]*>[\s\S]*?\{text\.transcript\}/);
  assert.match(featuresPageSource, /<AccordionContent[^>]*>[\s\S]*?activeLocale\.transcript\.map/);
  assert.match(featuresPageSource, /mediaAlternativeNote:/);
  assert.match(featuresPageSource, /mediaAlternativeAudioNote:/);

  // VideoCard exposes both localized summary and transcript trigger.
  assert.match(featuresPageSource, /className=\{styles\.cardSummary\}>\{summary\}/);
  assert.match(featuresPageSource, /className=\{styles\.cardTranscriptButton\}/);
  assert.match(featuresPageSource, /aria-label=\{`\$\{transcriptLabel\}: \$\{title\}`\}/);
});

test('FeaturesPage modal styles support vertical scrolling when transcripts expand', () => {
  assert.match(featuresPageCss, /\.modalContent\{[^}]*max-height:calc\(100dvh - 48px\)/);
  assert.match(featuresPageCss, /\.modalBody\{[^}]*overflow-y:auto/);
  assert.match(featuresPageCss, /@media\(max-width:700px\)\{[\s\S]*\.modalContent\{max-height:calc\(100dvh - 24px\)\}/);
});
