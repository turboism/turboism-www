import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { optimizedShare, PERF_AXIS_MAX, PERF_AXIS_TICKS } from "../src/components/perf-chart";
import { panelsCopy } from "../src/components/home-panels-copy";

const panelsSource = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);
const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

function expectedShare(before: string, after: string): number {
  const from = Number.parseFloat(before);
  const to = Number.parseFloat(after);
  return (before.endsWith("fps") ? from / to : to / from) * 100;
}

test("bars measure the optimised run against the original", () => {
  assert.equal(optimizedShare("14.2s", "6.8s"), 47.9);
  assert.equal(optimizedShare("37.5s", "5.3s"), 14.1);
  assert.equal(optimizedShare("60fps", "60fps"), 100);
  assert.equal(optimizedShare("24fps", "60fps"), 40);
  assert.equal(optimizedShare("159s", "17.5s"), 11);
  assert.equal(optimizedShare("173s", "2.6s"), 1.5);
  assert.equal(optimizedShare("8.7GB", "4.1GB"), 47.1);
  assert.throws(() => optimizedShare("6 s", "nope"), /Unsupported performance value/);
  assert.throws(() => optimizedShare("42s", "6fps"), /Mismatched units/);
});

test("every shipped benchmark keeps its optimised value inside the axis", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const rows = panelsCopy[locale].perf.rows;
    assert.equal(rows.length, 5, `${locale} measured benchmarks`);
    for (const row of rows) {
      const share = optimizedShare(row.before, row.after);
      assert.ok(share > 0 && share <= PERF_AXIS_MAX, `${locale} ${row.label} share ${share}%`);
    }
  }
});

test("bar heights match the before and after values printed in the copy", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    for (const row of panelsCopy[locale].perf.rows) {
      const computed = expectedShare(row.before, row.after);
      assert.ok(
        Math.abs(computed - optimizedShare(row.before, row.after)) <= 0.1,
        `${locale} ${row.label}: ${row.before} → ${row.after} should plot at ${computed.toFixed(1)}%`,
      );
    }
  }
});

test("the measured project keeps both bars inside the baseline axis", () => {
  assert.equal(PERF_AXIS_MAX, 100);
  assert.deepEqual([...PERF_AXIS_TICKS], [0, 25, 50, 75, 100]);
  const rows = panelsCopy.zh.perf.rows;
  assert.deepEqual(
    rows.map((row) => row.label),
    ["工程打开耗时", "工程保存耗时", "纹理集窗口", "导出运行档", "内存峰值"],
  );
  for (const row of rows) {
    const share = optimizedShare(row.before, row.after);
    assert.ok(share >= 1 && share < 50, `${row.label} plots at ${share}%`);
  }
});

test("the panel pairs a grey original bar with a violet optimised bar", () => {
  assert.match(panelsSource, /className="vh-perf-bar vh-perf-bar-before"/);
  assert.match(panelsSource, /height: `\$\{optimizedShare\(row\.before, row\.after\)\}%`/);
  assert.match(
    panelsSource,
    /<i className="vh-perf-bar-value vh-perf-bar-value-before">\{row\.before\}<\/i>/,
  );
  assert.match(panelsSource, /<i className="vh-perf-bar-value">\{row\.after\}<\/i>/);
  assert.match(panelsSource, /vh-perf-legend/);
  assert.match(panelsSource, /<table className="vh-sr-only">/);
  assert.match(
    homeCss,
    /\.vh-perf-bar-before \{[^}]*height: 100%;[^}]*background: var\(--color-slate-400\)/,
  );
  assert.match(homeCss, /\.vh-perf-bar-after \{[^}]*linear-gradient/);
  assert.match(homeCss, /\.vh-perf-bar \{[^}]*animation: vh-perf-grow/);
  assert.match(
    homeCss,
    /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.vh-perf-bar\{animation:none\}/,
  );
});
