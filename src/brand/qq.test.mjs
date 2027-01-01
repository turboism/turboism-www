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
  assert.ok(
    hoverRule.includes("background:var(--tb-yellow)"),
    ".tb-qq-copy:hover must preserve --tb-yellow background",
  );
  assert.ok(
    hoverRule.includes("color:var(--tb-ink)"),
    ".tb-qq-copy:hover must set --tb-ink text color for WCAG AA/AAA contrast",
  );

  const luminance = (hex) => {
    const [r, g, b] = [0, 2, 4]
      .map((i) => Number.parseInt(hex.slice(1 + i, 3 + i), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const l1 = luminance(a);
    const l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  assert.ok(
    contrast("#30294B", "#EEE8AA") >= 10.8,
    "--tb-ink on --tb-yellow must achieve >= 10.8:1 (>= 4.5:1 WCAG SC 1.4.3)",
  );
});
