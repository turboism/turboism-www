import test from 'node:test';
import assert from 'node:assert/strict';
import { QQ_GROUP, qqLink, qqMarkup, qqStaticScript } from './qq.mjs';
test('QQ group is fixed and native requests do not need expiring invitation links', () => {
  assert.equal(QQ_GROUP, '726739398');
  const phone = new URL(qqLink('iPhone', 1000));
  assert.equal(phone.protocol, 'mqqapi:');assert.equal(phone.searchParams.get('uin'), QQ_GROUP);assert.equal(phone.searchParams.get('card_type'), 'group');
  const desktop = new URL(qqLink('Windows NT 10.0', 1000));assert.equal(desktop.protocol, 'tencent:');
  assert.equal(JSON.parse(Buffer.from(desktop.searchParams.get('param'), 'hex').toString()).groupUin, Number(QQ_GROUP));
});
test('all four languages retain accessible fallback controls and a theme-colored vector icon', () => {
  for (const locale of ['zh','en','ja','ko']) {
    const markup=qqMarkup(locale);assert.match(markup,/726739398/);assert.match(markup,/aria-expanded="false"/);assert.match(markup,/role="dialog"/);assert.match(markup,/data-qq-copy/);assert.match(markup,/fill="currentColor"/);assert.doesNotMatch(markup,/https?:\/\/(?:qm|shang)\.qq\.com/);
  }
  assert.match(qqMarkup('invalid'),/QQ/);new Function(qqStaticScript());
});
