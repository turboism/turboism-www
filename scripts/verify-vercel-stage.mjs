import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const origin = new URL(process.argv[2]);
assert.equal(origin.protocol, 'https:');
assert.ok(origin.hostname.endsWith('.vercel.app') || origin.hostname === 'turboism.dev');
const authenticated = origin.hostname !== 'turboism.dev';
if (authenticated) assert.ok(process.env.VERCEL_TOKEN, 'VERCEL_TOKEN is required for staged verification');

async function read(path) {
  assert.ok(path.startsWith('/') && !path.startsWith('//'), 'Only same-origin paths may be checked');
  if (authenticated) {
    // The CLI reads VERCEL_TOKEN from its inherited environment. Its curl
    // passthrough forwards --token to system curl, which rejects the flag.
    // Keep credentials out of argv and preserve deployment protection.
    return execFileSync('vercel', ['curl', path, '--deployment', origin.origin,
      '--', '--fail', '--silent', '--show-error', '--max-time', '45'], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 60000 });
  }
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(45000), cache: 'no-store' });
  assert.ok(response.ok, `${path}: HTTP ${response.status}`);
  assert.equal(new URL(response.url).origin, origin.origin, 'Production checks must not leave the canonical origin');
  return response.text();
}

const html = await read('/');
assert.match(html, /id="violet-heading"/, 'The deployed homepage must be Violet');
assert.match(html, /class="vh-primary"[^>]*href="\/download"/, 'Keep the verified download page entry point');
const styles = [...new Set([...html.matchAll(/<link\b[^>]*href="([^"]+\.css(?:\?[^"]*)?)"[^>]*>/g)].map(match => match[1]))];
assert.ok(styles.length > 0, 'The homepage must reference CSS');
let css = '';
for (const path of styles) {
  assert.ok(path.startsWith('/_next/static/'), 'Only Next.js CSS assets are expected');
  css += await read(path.replaceAll('&amp;', '&'));
}
for (const variable of ['--font-violet-latin', '--font-violet-zh', '--font-violet-ja']) {
  assert.ok(css.includes(variable), `Missing deployed webfont variable: ${variable}`);
}
assert.ok(css.includes('text-underline-offset'), 'The borderless keyboard focus treatment must be present');
const download = await read('/download');
assert.ok(download.includes('Turboism'), 'The download route must render the product page');
assert.ok(!download.includes('data-download-count'), 'Download statistics must stay hidden from anonymous requests');
console.log(`Verified homepage, self-hosted font CSS, focus treatment and download route at ${origin.origin}`);
