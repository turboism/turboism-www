import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function countMatches(source: string, pattern: RegExp): number {
  return [...source.matchAll(pattern)].length;
}

test('root layout defines a default and templated page title', () => {
  const layout = readFileSync('src/app/layout.tsx', 'utf8');
  assert.match(layout, /title:\s*\{[\s\S]*default:\s*siteConfig\.name[\s\S]*template:\s*['"]%s · Turboism['"][\s\S]*\}/);
  assert.equal(countMatches(layout, /<main\b/g), 0, 'RootLayout must not render <main> directly when pages own their shell');
});

test('PageShell renders SiteHeader, a single main landmark, and SiteFooter', () => {
  const shell = readFileSync('src/components/page-shell.tsx', 'utf8');
  assert.match(shell, /<SiteHeader\b/);
  assert.match(shell, /<SiteFooter\b/);
  assert.equal(countMatches(shell, /<main\b/g), 1);
  assert.equal(countMatches(shell, /<\/main>/g), 1);
});

test('/roadmap and /changelog wrap content in PageShell, export unique metadata titles, and have a single h1', () => {
  const routes = [
    { file: 'src/app/roadmap/page.tsx', expectedTitle: 'Roadmap' },
    { file: 'src/app/changelog/page.tsx', expectedTitle: 'Changelog' },
  ];

  for (const { file, expectedTitle } of routes) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /import\s*\{\s*PageShell\s*\}\s*from\s*["']@\/components\/page-shell["']/);
    assert.match(source, /<PageShell[\s>]/);
    assert.equal(countMatches(source, /<main\b/g), 0, `${file} must delegate <main> to PageShell`);
    assert.equal(countMatches(source, /<h1\b/g), 1, `${file} must render exactly one <h1>`);
    assert.match(
      source,
      new RegExp(`export const metadata:\\s*Metadata\\s*=\\s*\\{[\\s\\S]*title:\\s*["']${expectedTitle}["']`),
      `${file} must export route-specific metadata title "${expectedTitle}"`,
    );
  }
});

test('/features renders a visible localized h1 inside a single main landmark across all locales', () => {
  const features = readFileSync('src/components/features-page.tsx', 'utf8');
  assert.equal(countMatches(features, /<main\b/g), 1);
  assert.equal(countMatches(features, /<h1\b/g), 1);
  assert.match(features, /<h1[^>]*>\{text\.title\}<\/h1>/);
  assert.match(features, /\{text\.eyebrow\}/);
  assert.match(features, /\{text\.lead\}/);

  const mainStart = features.indexOf('<main');
  const h1Index = features.indexOf('<h1');
  const h2Index = features.indexOf('<h2');
  assert.ok(mainStart !== -1 && h1Index > mainStart, '<h1> must appear inside <main>');
  assert.ok(h2Index === -1 || h1Index < h2Index, '<h1> must precede any <h2>');

  for (const locale of ['en', 'zh', 'ja', 'ko']) {
    assert.match(
      features,
      new RegExp(`${locale}:\\s*\\{[^}]*eyebrow:[^}]*title:[^}]*lead:`),
      `FeaturesPage copy must define eyebrow, title, and lead for ${locale}`,
    );
  }
});

test('route metadata titles do not duplicate the root "· Turboism" template suffix', () => {
  const routePages = [
    'src/app/features/page.tsx',
    'src/app/about/page.tsx',
    'src/app/sponsor/page.tsx',
    'src/app/privacy/page.tsx',
    'src/app/terms/page.tsx',
    'src/app/roadmap/page.tsx',
    'src/app/changelog/page.tsx',
  ];

  for (const file of routePages) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /title:\s*['"][^'"]*· Turboism['"]/, `${file} should rely on root layout title template`);
  }
});
