import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('chat is absent and sponsorship is a route of www',()=>{
  const nav=JSON.parse(readFileSync(new URL('navigation.json',import.meta.url),'utf8'));
  assert.deepEqual(nav.links.map(([key])=>key),['home','docs','sdk','plugins','learn','sponsor','thanks','download','about']);
  assert.equal(nav.links.find(([key])=>key==='sponsor')[1],'https://turboism.dev/sponsor');
  assert.ok(!JSON.stringify(nav).includes('chat.turboism.dev'));
  for(const locale of ['en','zh','ja']){assert.ok(nav.labels[locale].sponsor);assert.ok(!('chat' in nav.labels[locale]));}
});
