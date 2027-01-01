import test from "node:test";
import assert from "node:assert/strict";
import { QQ_GROUP, qqLink, qqMarkup, qqStaticScript } from "./qq.mjs";
test("QQ group is fixed and native requests do not need expiring invitation links", () => {
  assert.equal(QQ_GROUP, "726739398");
  const phone = new URL(qqLink("iPhone", 1000));
  assert.equal(phone.protocol, "mqqapi:");
  assert.equal(phone.searchParams.get("uin"), QQ_GROUP);
  assert.equal(phone.searchParams.get("card_type"), "group");
  const desktop = new URL(qqLink("Windows NT 10.0", 1000));
  assert.equal(desktop.protocol, "tencent:");
  assert.equal(
    JSON.parse(Buffer.from(desktop.searchParams.get("param"), "hex").toString()).groupUin,
    Number(QQ_GROUP),
  );
});
test("all four languages keep the QQ panel but the icon itself never launches QQ", () => {
  const forbiddenStatus = [
    "Opening QQ was requested. You can also copy the group ID",
    "已尝试打开 QQ，未跳转时可复制群号",
    "QQ の起動を要求しました。番号をコピーすることもできます",
    "QQ 실행을 요청했습니다. 그룹 번호를 복사할 수도 있습니다",
  ];
  for (const locale of ["zh", "en", "ja", "ko"]) {
    const markup = qqMarkup(locale);
    assert.match(markup, /726739398/);
    assert.match(markup, /aria-expanded="false"/);
    assert.match(markup, /role="dialog"/);
    assert.match(markup, /data-qq-copy/);
    assert.match(markup, /fill="currentColor"/);
    assert.doesNotMatch(markup, /https?:\/\/(?:qm|shang)\.qq\.com/);
    const trigger = markup.match(/<button[^>]*data-qq-trigger[^>]*>/)?.[0];
    assert.ok(trigger, `QQ trigger should be a button for ${locale}`);
    assert.doesNotMatch(trigger, /href=/);
    assert.doesNotMatch(
      markup,
      /data-qq-launch|data-qq-text="(?:title|open|hint)"/,
      `the panel keeps only the group label, number and copy control for ${locale}`,
    );
    assert.match(markup, /data-qq-text="subtitle"/);
    for (const status of forbiddenStatus)
      assert.doesNotMatch(markup, new RegExp(status.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(qqMarkup("invalid"), /QQ/);
  new Function(qqStaticScript());
});

test("QQ copy button hover state uses high-contrast --tb-ink text on --tb-yellow background", () => {
  const markup = qqMarkup("en");
  const hoverRule = markup.match(/\.tb-qq-copy:hover\{([^}]+)\}/)?.[1] ?? "";
  assert.ok(hoverRule, "expected .tb-qq-copy:hover rule in QQ markup");
  assert.ok(
    hoverRule.includes("background:var(--tb-yellow)"),
    "QQ copy hover state should keep --tb-yellow highlight background",
  );
  assert.ok(
    hoverRule.includes("color:var(--tb-ink)"),
    "QQ copy hover state must set --tb-ink text color for WCAG 2.2 SC 1.4.3 contrast",
  );

  const luminance = (hex) => {
    const clean = hex.replace(/^#/, "");
    const channels = [0, 2, 4].map((offset) => {
      const value = Number.parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const l1 = luminance("#EEE8AA");
  const l2 = luminance("#30294B");
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  assert.ok(ratio >= 10.8, `expected #30294B on #EEE8AA contrast >= 10.8:1, got ${ratio}`);
});
