import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ReleaseNotes } from '../src/components/release-notes';

test('release notes render GitHub Markdown without executing embedded HTML or unsafe URLs', () => {
  const text = '# Changes\n\n- **Fixed** `apiVersion`\n\n[Details](https://github.com/turboism/Turboism)\n\n| Format | Included |\n| --- | --- |\n| ZIP | GraalJS |\n\n```js\nconst ready = true;\n```\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert)';
  const html = renderToStaticMarkup(createElement(ReleaseNotes, { text, language: 'en' }));
  assert.match(html, /data-notes-language="en"/);
  assert.match(html, /<h3>Changes<\/h3>/);
  assert.match(html, /<li><strong>Fixed<\/strong> <code>apiVersion<\/code><\/li>/);
  assert.match(html, /<a href="https:\/\/github.com\/turboism\/Turboism">Details<\/a>/);
  assert.match(html, /<table>/);
  assert.match(html, /<td>GraalJS<\/td>/);
  assert.match(html, /<pre><code class="language-js">const ready = true;/);
  assert.doesNotMatch(html, /<h1>|<script>|javascript:/);
});
