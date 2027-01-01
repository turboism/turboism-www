import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attachTranscriptRailSync } from "../src/components/acp-demo";
import { acpCopy } from "../src/components/acp-demo-copy";
import { panelsCopy } from "../src/components/home-panels-copy";
import { docsPath } from "../src/data/home-copy";

const source = readFileSync(new URL("../src/components/acp-demo.tsx", import.meta.url), "utf8");
const hero = readFileSync(new URL("../src/components/violet-hero.tsx", import.meta.url), "utf8");
const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
const panelsSource = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);

test("ACP preview ships localized sessions and interface copy in every locale", () => {
  const expectedSdks = {
    en: ["5.0", "5.3", "Auto"],
    zh: ["5.0", "5.3", "自动"],
    ja: ["5.0", "5.3", "自動"],
    ko: ["5.0", "5.3", "자동"],
  } as const;
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const copy = acpCopy[locale];
    assert.equal(copy.sessions.items.length, 10, `${locale} sessions`);
    assert.ok(copy.sessions.label.length > 0);
    assert.ok(copy.composer.hint.length > 0);
    assert.ok(copy.status.connected.length > 0);
    assert.ok(copy.notice.length > 0);
    assert.equal(copy.quick.items.length, 4);
    assert.ok(copy.composer.manageAgents.length > 0);
    assert.deepEqual(copy.composer.sdks, expectedSdks[locale], `${locale} sdks`);
    assert.ok(copy.rail.label.length > 0, `${locale} rail label`);
    assert.match(copy.rail.jump, /\{turn\}/, `${locale} rail jump template`);
    assert.ok(copy.composer.model.length > 0, `${locale} model label`);
    assert.equal(copy.composer.models.length, 4, `${locale} model choices`);
    for (const choice of copy.composer.models) {
      assert.ok(choice.name.length > 0);
      assert.match(choice.channel, /^[a-z]+\/[a-z0-9.-]+$/, `${locale} model channel`);
    }
    const titles = new Set(copy.sessions.items.map((sessionCopy) => sessionCopy.title));
    assert.equal(
      titles.size,
      copy.sessions.items.length,
      `${locale} session titles must be unique`,
    );
    for (const sessionCopy of copy.sessions.items) {
      assert.ok(sessionCopy.title.length > 0);
      assert.ok(sessionCopy.prompt.length > 0);
      assert.ok(sessionCopy.blocks.length > 0);
    }
  }
});

test("ACP preview is a local demo and cannot send or fetch messages", () => {
  assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket\(/);
  assert.doesNotMatch(source, /<form\b|action=\{/);
  assert.match(source, /function submitDraft\(\) \{\s*showNotice\(\);/);
  assert.match(source, /Demo window|copy\.notice/);
  assert.match(source, /aria-label=\{copy\.composer\.send\}/);
});

test("the homepage documents the left welcome and right ACP preview, still single-screen", () => {
  assert.match(hero, /<HomePanels lang=\{lang\}/);
  assert.match(panelsSource, /<AcpDemo lang=\{lang\}/);
  assert.match(source, /className="vh-acp-session"/);
  assert.match(
    hero,
    /<HomePanels\s+lang=\{lang\}\s+panels=\{panelsCopy\[lang\]\}\s+acp=\{acpCopy\[lang\]\}\s*\/>/,
  );
  // The fluid shell owns the height; the homepage fills one viewport band without locking scroll.
  assert.match(
    homeCss,
    /\.tb-homepage \.violet-home \{ min-height: calc\(100svh - var\(--tb-header-height\) - 96px\); \}/,
  );
  assert.doesNotMatch(homeCss, /html:has\(\.tb-homepage\)|overscroll-behavior: none/);
  assert.match(homeCss, /\.vh-acp-frame\s*\{[^}]*height:\s*clamp\(/);
  assert.match(homeCss, /@media \(max-width: 1023px\)[\s\S]*?\.vh-acp \{ display: none; \}/);
});

test("ACP chrome keeps the lavender title bar, paper card and tabbed composer", () => {
  assert.match(source, /className="vh-acp-card-shape"/);
  assert.match(homeCss, /\.vh-acp-titlebar \{[^}]*background: #EFF0FA/);
  assert.match(
    homeCss,
    /\.vh-acp-workspace \{[^}]*margin: 9px 9px 9px 9px;[^}]*border-radius: 20px/,
  );
  // The composer tab uses the plugin's rounded cubic outline, not a straight diagonal cut.
  assert.match(
    homeCss,
    /\.vh-acp-card-shape::before \{[^}]*clip-path: var\(--vh-acp-tab-path, path\("M 0 14 Q 0 0 14 0 L 176 0 C 194 0 176 35 194 35 L 0 35 Z"\)\)/,
  );
  assert.match(homeCss, /--vh-acp-tab-w: 176px; --vh-acp-tab-h: 35px;/);
  assert.doesNotMatch(homeCss, /\.vh-acp-card-shape::before \{[^}]*clip-path: polygon/);
  // Like the plugin, the tab ends at the access controls instead of leaving a fixed empty tail.
  assert.match(
    source,
    /control\.getBoundingClientRect\(\)\.right - card\.getBoundingClientRect\(\)\.left/,
  );
  assert.match(source, /!card\.offsetParent \|\|\s*!control\.offsetParent/);
  assert.match(source, /if \(end <= 14\) return;/);
  assert.match(source, /void document\.fonts\.ready\.then\(sync\);[\s\S]*?\}, \[lang, closed\]\);/);
  assert.match(source, /"--vh-acp-tab-path": `path\("M 0 14/);
  assert.match(
    homeCss,
    /\.vh-acp-card-shape::after \{[^}]*top: calc\(var\(--vh-acp-tab-h\) - 1px\)/,
  );
  assert.match(homeCss, /\.vh-acp-access \{[^}]*width: 64px[^}]*background: #B74B06/);
  assert.match(homeCss, /\.vh-acp-access\[data-mode='read'\] \{ background: #16774C; \}/);
});

test("homepage panel tabs ship ACP, performance and features copy in every locale", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const copy = panelsCopy[locale];
    assert.equal(copy.tabs.acp, locale === "en" ? "MCP & ACP" : "MCP&ACP", `${locale} default tab`);
    assert.ok(copy.tabs.perf.length > 0, `${locale} perf tab`);
    assert.ok(copy.tabs.features.length > 0, `${locale} features tab`);
    assert.ok(copy.tabs.sdk.length > 0, `${locale} sdk tab`);
    assert.ok(copy.tabs.acp.length > 0, `${locale} default tab label`);
    assert.equal(copy.perf.rows.length, 5);
    assert.equal(copy.features.items.length, 16);
    assert.ok(copy.perf.scope.length > 0);
    assert.ok(copy.perf.demo.length > 0);
    assert.ok(copy.features.more.length > 0);
    for (const row of copy.perf.rows)
      assert.ok(
        row.label.length > 0 &&
          row.before.length > 0 &&
          row.after.length > 0 &&
          row.delta.length > 0,
      );
    for (const item of copy.features.items)
      assert.ok(item.title.length > 0 && item.detail.length > 0);
    for (const doc of [copy.sdk]) {
      assert.equal(doc.rows.length, 4);
      assert.match(doc.subtitle, /Python/);
      assert.deepEqual(
        doc.code.langs.map((sample) => sample.key),
        ["java", "python"],
      );
      for (const sample of doc.code.langs) {
        assert.ok(sample.label.length > 0 && sample.caption.length > 0 && sample.lines.length >= 4);
        assert.ok(docsPath(locale, sample.docHref).startsWith(`/docs/${locale}/`));
      }
      for (const row of doc.rows) assert.ok(row.title.length > 0 && row.detail.length > 0);
    }
  }
  assert.match(panelsSource, /href=\{docHref\}/);
  assert.match(panelsSource, /docsPath\(lang,\s*active\.docHref\)/);
  assert.doesNotMatch(panelsSource, /https:\/\/turboism\.dev\/docs/);
  assert.match(source, /href=\{docsPath\(lang\)\}/);
  assert.doesNotMatch(source, /https:\/\/turboism\.dev\/docs/);
  assert.match(panelsSource, /role="tablist"/);
  assert.match(panelsSource, /role="tabpanel"/);
  assert.match(panelsSource, /useState<PanelsTabKey>\(["']acp["']\)/);
  assert.match(homeCss, /\.vh-acp-tab\[aria-selected='true'\]::after \{ background: #6051CF; \}/);
});

test("ACP preview tool calls only use registered turboism.* MCP tool names and avoid fictional CLI snippets", () => {
  const forbidden = [
    "turboism-mcp --workspace",
    "parameters.batch_transfer",
    "atlas.auto_pack",
    "masks.check_duplicates",
    "masks.import_relations",
    "runtime.inspect",
    "pose_grid.preview",
    "deformers.bind",
    "mcp.attach",
    "params.batch_copy",
  ];
  const serialized = JSON.stringify({ acpCopy, panelsCopy });
  for (const token of forbidden) {
    assert.ok(!serialized.includes(token), `forbidden fictional MCP token present: ${token}`);
  }

  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    let toolCount = 0;
    for (const sessionCopy of acpCopy[locale].sessions.items) {
      for (const block of sessionCopy.blocks) {
        if (block.kind !== "tools") continue;
        for (const tool of block.items) {
          toolCount += 1;
          assert.match(
            tool.name,
            /^turboism\.[a-z_]+(?:\.[a-z_]+)+$/,
            `${locale}: tool "${tool.name}" must use the registered turboism.<domain>.<action> namespace`,
          );
        }
      }
    }
    assert.ok(toolCount >= 8, `${locale} must showcase registered MCP tool calls`);
  }
});

test("ACP preview caption and connection status clearly communicate preview boundaries in every locale", () => {
  assert.doesNotMatch(panelsCopy.en.caption.acp, /\blive\b/i);
  assert.doesNotMatch(panelsCopy.zh.caption.acp, /实时/);
  assert.doesNotMatch(panelsCopy.ja.caption.acp, /ライブ/);
  assert.doesNotMatch(panelsCopy.ko.caption.acp, /실시간/);

  assert.match(acpCopy.en.status.connected, /preview/i);
  assert.match(acpCopy.zh.status.connected, /示意|预览/);
  assert.match(acpCopy.ja.status.connected, /プレビュー/);
  assert.match(acpCopy.ko.status.connected, /미리보기/);
});

test("ACP preview defaults to read-only mode, localizes non-English copy, and avoids personal paths", () => {
  assert.match(source, /useState<"read" \| "write">\("read"\)/);
  assert.match(
    source,
    /<textarea\s+key=\{lang\}\s+rows=\{3\}\s+defaultValue=\{copy\.settings\.initialValue\}\s*\/>/,
  );

  const serialized = JSON.stringify(acpCopy);
  assert.ok(!serialized.includes("C:\\\\Users\\\\Tan\\\\"), "must not ship personal Windows path");

  for (const locale of ["zh", "ja", "ko"] as const) {
    const copy = acpCopy[locale];
    assert.ok(
      copy.sessions.items.every((item) => item.title !== "Session 10"),
      `${locale} must localize "Session 10"`,
    );
    assert.notEqual(
      copy.settings.initialValue,
      acpCopy.en.settings.initialValue,
      `${locale} must localize settings.initialValue`,
    );
    assert.doesNotMatch(
      copy.settings.initialValue,
      /^You are an Agent assisting users/,
      `${locale} settings.initialValue must not remain in English`,
    );
  }
});

test("ACP preview transcript is keyboard-focusable with region semantics, live log inner container, and focus-visible styling", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    assert.ok(
      acpCopy[locale].transcriptLabel.length > 0,
      `${locale} must provide a localized transcriptLabel`,
    );
  }
  assert.match(
    source,
    /<div\s+className="vh-acp-transcript"\s+tabIndex=\{0\}\s+role="region"\s+aria-label=\{copy\.transcriptLabel\}\s+ref=\{transcriptRef\}\s*>/,
  );
  assert.match(source, /<div\s+className="vh-acp-messages"\s+role="log"\s+aria-live="polite"/);
  assert.match(
    homeCss,
    /\.vh-acp-transcript:focus-visible\s*\{\s*outline:\s*2px solid var\(--tb-violet\);\s*outline-offset:\s*-2px;\s*\}/,
  );
});

test("ACP message rail counts user turns, marks the current turn and jumps to it", () => {
  assert.match(source, /querySelectorAll<HTMLElement>\("\.vh-acp-msg-user"\)/);
  assert.match(source, /const turns = userTurns\(node\);[\s\S]*?const nextCount = turns\.length;/);
  assert.match(source, /setRailCount\(\(value\) => \(value === count \? value : count\)\)/);
  assert.match(source, /aria-label=\{copy\.rail\.label\}/);
  assert.match(source, /aria-current=\{turn === railCurrent \? "true" : undefined\}/);
  assert.match(source, /onClick=\{\(\) => jumpToTurn\(turn\)\}/);
  assert.match(
    source,
    /node\.scrollTo\(\{\s*top: Math\.max\(0, offset - transcriptInset\(node\)\)/,
  );
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(homeCss, /\.vh-acp-rail button \{[^}]*width: 27px; height: 24px;/);
  assert.match(homeCss, /\.vh-acp-rail button::before \{[^}]*width: 15px; height: 3px;/);
  assert.match(
    homeCss,
    /\.vh-acp-rail button\[data-active='true'\]::before \{ width: 27px; opacity: 1; \}/,
  );
  assert.doesNotMatch(homeCss, /\.vh-acp-rail \{[^}]*pointer-events: none/);
  assert.match(
    homeCss,
    /\.vh-acp-rail button:focus-visible::before \{ outline: 2px solid var\(--tb-violet\)/,
  );
});

test("ACP composer puts the model selector next to the agent chip with channel subtitles", () => {
  assert.match(source, /menuTriggerRefs\.current\.model = node/);
  assert.match(
    source,
    /aria-label=\{`\$\{copy\.composer\.model\}: \$\{copy\.composer\.models\[model\]\.name\}`\}/,
  );
  assert.match(source, /note: item\.channel/);
  assert.match(source, /onClick=\{\(\) => setMenu\(menu === "model" \? null : "model"\)\}/);
  assert.match(source, /data-align=\{key === "sdk" \|\| key === "model" \? "end" : "start"\}/);
  assert.doesNotMatch(homeCss, /\.vh-acp-sdk\b/);
});

test("ACP Agent Settings modal traps Tab focus, applies inert to background chrome, and restores focus to the actual opener", () => {
  assert.match(source, /className="vh-acp-titlebar"\s+inert=\{settingsOpen\}/);
  assert.match(source, /<div className="vh-acp-body" inert=\{settingsOpen\}>/);
  assert.match(
    source,
    /role="dialog"\s+aria-modal="true"\s+aria-labelledby="acp-settings-title"\s+ref=\{dialogRef\}\s+onKeyDown=\{onDialogKeyDown\}/,
  );
  assert.match(source, /function onDialogKeyDown\(event: KeyboardEvent<HTMLDivElement>\)/);
  assert.match(source, /if \(event\.key !== "Tab"\) return;/);
  assert.match(source, /settingsReturnFocusRef\.current/);
  assert.match(source, /openSettings\(menuTriggerRefs\.current\.agent\)/);
  assert.match(source, /openSettings\(settingsTrigger\.current\)/);
  assert.match(source, /window\.requestAnimationFrame\(\(\) => target\?\.focus\(\)\)/);
});

test("ACP popup menus support WAI-ARIA keyboard navigation and close/reopen buttons transfer focus via refs", () => {
  assert.match(source, /ref=\{menuPanelRef\}\s+onKeyDown=\{onMenuKeyDown\}/);
  assert.match(source, /role=\{radio \? "menuitemradio" : "menuitem"\}[\s\S]*?tabIndex=\{-1\}/);
  assert.match(source, /function onMenuKeyDown\(event: KeyboardEvent<HTMLDivElement>\)/);
  assert.match(source, /if \(event\.key === "Tab"\) \{\s*setMenu\(null\);/);
  assert.match(source, /event\.key === "ArrowDown"/);
  assert.match(source, /event\.key === "ArrowUp"/);
  assert.match(source, /event\.key === "Home"/);
  assert.match(source, /event\.key === "End"/);
  for (const key of ["approval", "quick", "agent", "model", "sdk"]) {
    assert.match(
      source,
      new RegExp(`onKeyDown=\\{\\(event\\) => onMenuTriggerKeyDown\\(event, "${key}"\\)\\}`),
      `${key} menu trigger must handle ArrowDown`,
    );
  }
  assert.match(source, /ref=\{reopenRef\}[\s\S]*?className="vh-acp-reopen"/);
  assert.match(source, /ref=\{closeRef\}[\s\S]*?className="vh-acp-icon vh-acp-close"/);
  assert.match(source, /pendingWindowFocusRef\.current = "reopen"/);
  assert.match(source, /pendingWindowFocusRef\.current = "close"/);
  assert.match(source, /reopenRef\.current\?\.focus\(\)/);
  assert.match(source, /closeRef\.current\?\.focus\(\)/);
  assert.doesNotMatch(homeCss, /\.vh-acp-pop-item:focus-visible\s*\{[^}]*outline:\s*none/);
  assert.match(
    homeCss,
    /\.vh-acp-pop-item:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--tb-violet\);[^}]*outline-offset:\s*-2px;/,
  );
});

test("ACP transcript scroll sync splits layout measurement from rAF-coalesced scroll syncing", () => {
  assert.match(source, /const syncScrollPosition = \(\) => \{/);
  assert.match(source, /const measureLayout = \(\) => \{/);
  assert.match(source, /const scheduleScrollSync = \(\) => \{/);
  assert.match(
    source,
    /node\.addEventListener\("scroll", scheduleScrollSync, \{ passive: true \}\)/,
  );
  assert.match(source, /new ResizeObserver\(measureLayout\)/);
  assert.match(source, /window\.requestAnimationFrame\(\(\) => \{/);
  assert.match(source, /window\.cancelAnimationFrame\(rafId\)/);
});

test("attachTranscriptRailSync caches layout geometry, coalesces scroll with rAF, recovers from hidden panels, and cancels pending rAF on cleanup", () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalGetComputedStyle = (globalThis as { getComputedStyle?: unknown }).getComputedStyle;
  const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;

  let nextRafId = 1;
  const rafQueue = new Map<number, FrameRequestCallback>();
  const canceledRafIds: number[] = [];
  let getComputedStyleCalls = 0;

  const resizeObservers: Array<{
    callback: () => void;
    observed: unknown[];
    disconnected: boolean;
  }> = [];

  class MockResizeObserver {
    private readonly record: { callback: () => void; observed: unknown[]; disconnected: boolean };

    constructor(callback: () => void) {
      this.record = { callback, observed: [], disconnected: false };
      resizeObservers.push(this.record);
    }

    observe(target: unknown) {
      this.record.observed.push(target);
    }

    disconnect() {
      this.record.disconnected = true;
    }
  }

  const flushRaf = () => {
    const entries = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, cb] of entries) {
      cb(16);
    }
  };

  Object.defineProperty(globalThis, "window", {
    value: {
      requestAnimationFrame(cb: FrameRequestCallback) {
        const id = nextRafId;
        nextRafId += 1;
        rafQueue.set(id, cb);
        return id;
      },
      cancelAnimationFrame(id: number) {
        canceledRafIds.push(id);
        rafQueue.delete(id);
      },
    },
    configurable: true,
    writable: true,
  });

  Object.defineProperty(globalThis, "getComputedStyle", {
    value: () => {
      getComputedStyleCalls += 1;
      return { paddingTop: "16px" };
    },
    configurable: true,
    writable: true,
  });

  Object.defineProperty(globalThis, "ResizeObserver", {
    value: MockResizeObserver,
    configurable: true,
    writable: true,
  });

  try {
    const stats = {
      querySelectorAll: 0,
      offsetTop: 0,
      offsetParent: 0,
      clientHeight: 0,
      scrollHeight: 0,
      scrollTop: 0,
    };

    const sharedParent = {};
    let visible = true;
    let scrollTop = 0;
    const clientHeight = 300;
    let scrollHeight = 1000;
    let turnTops = [16, 216, 466, 716];

    const createTurn = (top: number) =>
      ({
        get offsetParent() {
          stats.offsetParent += 1;
          return visible ? sharedParent : null;
        },
        get offsetTop() {
          stats.offsetTop += 1;
          return top;
        },
      }) as unknown as HTMLElement;

    const listeners = new Map<
      string,
      Array<{ listener: () => void; options?: AddEventListenerOptions | boolean }>
    >();
    const firstChild = {};

    const node = {
      firstElementChild: firstChild,
      get offsetParent() {
        stats.offsetParent += 1;
        return visible ? sharedParent : null;
      },
      get offsetTop() {
        stats.offsetTop += 1;
        return 0;
      },
      get clientHeight() {
        stats.clientHeight += 1;
        return clientHeight;
      },
      get scrollHeight() {
        stats.scrollHeight += 1;
        return scrollHeight;
      },
      get scrollTop() {
        stats.scrollTop += 1;
        return scrollTop;
      },
      querySelectorAll(selector: string) {
        assert.equal(selector, ".vh-acp-msg-user");
        stats.querySelectorAll += 1;
        return turnTops.map(createTurn);
      },
      addEventListener(
        type: string,
        listener: () => void,
        options?: AddEventListenerOptions | boolean,
      ) {
        const list = listeners.get(type) ?? [];
        list.push({ listener, options });
        listeners.set(type, list);
      },
      removeEventListener(type: string, listener: () => void) {
        const list = listeners.get(type);
        if (!list) return;
        listeners.set(
          type,
          list.filter((entry) => entry.listener !== listener),
        );
      },
    } as unknown as HTMLElement;

    const dispatchScroll = () => {
      for (const entry of listeners.get("scroll") ?? []) {
        entry.listener();
      }
    };

    const counts: number[] = [];
    const currents: number[] = [];
    const cleanup = attachTranscriptRailSync(
      node,
      (count) => counts.push(count),
      (current) => currents.push(current),
    );

    // Initial mount performs exactly one querySelectorAll and one getComputedStyle
    assert.deepEqual(counts, [4]);
    assert.deepEqual(currents, [0]);
    assert.equal(stats.querySelectorAll, 1);
    assert.equal(getComputedStyleCalls, 1);
    assert.equal(stats.clientHeight, 1);
    assert.equal(stats.scrollHeight, 1);
    assert.equal(stats.scrollTop, 1);
    assert.deepEqual(listeners.get("scroll")?.[0]?.options, { passive: true });
    assert.equal(resizeObservers.length, 1);
    assert.deepEqual(resizeObservers[0]?.observed, [node, firstChild]);

    // Multiple rapid scroll events in the same frame coalesce into one rAF and zero layout/DOM queries
    scrollTop = 100;
    dispatchScroll();
    scrollTop = 210;
    dispatchScroll();
    scrollTop = 450;
    dispatchScroll();
    assert.equal(rafQueue.size, 1, "same-frame scroll events must coalesce into a single rAF");
    assert.equal(stats.querySelectorAll, 1);
    assert.equal(getComputedStyleCalls, 1);
    assert.equal(stats.scrollTop, 1, "scrollTop must not be read until rAF executes");

    flushRaf();
    assert.deepEqual(currents, [0, 2]);
    assert.equal(stats.querySelectorAll, 1, "hot-path scroll must not call querySelectorAll");
    assert.equal(getComputedStyleCalls, 1, "hot-path scroll must not call getComputedStyle");
    assert.equal(stats.clientHeight, 1, "hot-path scroll must reuse cached clientHeight");
    assert.equal(stats.scrollHeight, 1, "hot-path scroll must reuse cached scrollHeight");
    assert.equal(stats.scrollTop, 2, "hot-path scroll must read scrollTop exactly once per frame");

    // Scrolling within the same turn must not emit redundant railCurrent updates
    scrollTop = 460;
    dispatchScroll();
    flushRaf();
    assert.deepEqual(currents, [0, 2]);
    assert.equal(stats.scrollTop, 3);

    // Scrolling to the bottom activates the last turn via cached clientHeight/scrollHeight
    scrollTop = 700;
    dispatchScroll();
    flushRaf();
    assert.deepEqual(currents, [0, 2, 3]);
    assert.equal(stats.querySelectorAll, 1);

    // ResizeObserver refreshes cached geometry when turn count or container dimensions change
    turnTops = [16, 180, 360, 540, 720];
    scrollHeight = 1200;
    scrollTop = 350;
    resizeObservers[0]?.callback();
    assert.deepEqual(counts, [4, 5]);
    assert.deepEqual(currents, [0, 2, 3, 2]);
    assert.equal(stats.querySelectorAll, 2);
    assert.equal(getComputedStyleCalls, 2);

    // Hidden panel (offsetParent === null) clears cached layout, then lazily re-measures on first scroll after becoming visible
    visible = false;
    resizeObservers[0]?.callback();
    assert.equal(stats.querySelectorAll, 3);
    visible = true;
    scrollTop = 530;
    dispatchScroll();
    flushRaf();
    assert.deepEqual(currents, [0, 2, 3, 2, 3]);
    assert.equal(stats.querySelectorAll, 4, "first scroll after hidden state lazily re-measures");

    // Unmount cleanup cancels any pending rAF, detaches scroll listener, and disconnects ResizeObserver
    scrollTop = 0;
    dispatchScroll();
    assert.equal(rafQueue.size, 1);
    cleanup();
    assert.equal(rafQueue.size, 0);
    assert.equal(canceledRafIds.length, 1);
    assert.equal(listeners.get("scroll")?.length, 0);
    assert.equal(resizeObservers[0]?.disconnected, true);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
    if (originalGetComputedStyle === undefined) {
      delete (globalThis as { getComputedStyle?: unknown }).getComputedStyle;
    } else {
      Object.defineProperty(globalThis, "getComputedStyle", {
        value: originalGetComputedStyle,
        configurable: true,
        writable: true,
      });
    }
    if (originalResizeObserver === undefined) {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    } else {
      Object.defineProperty(globalThis, "ResizeObserver", {
        value: originalResizeObserver,
        configurable: true,
        writable: true,
      });
    }
  }
});

test("ACP prompt textarea keeps a visible high-contrast focus-visible outline", () => {
  assert.doesNotMatch(homeCss, /\.vh-acp-prompt\s*\{[^}]*outline:\s*none/);
  assert.match(homeCss, /\.vh-acp-prompt\s*\{[^}]*border-radius:\s*6px;/);
  assert.match(
    homeCss,
    /\.vh-acp-prompt:focus-visible\s*\{\s*outline:\s*2px solid var\(--tb-violet\);\s*outline-offset:\s*2px;\s*\}/,
  );
});

test("ACP toolbar and adjacent interactive controls meet the 24px WCAG 2.2 minimum target size", () => {
  const pxAtLeast = (css: string, selectorPattern: RegExp, prop: string, minPx: number) => {
    const block = selectorPattern.exec(css)?.[0];
    assert.ok(block, `expected CSS rule matching ${selectorPattern}`);
    const value = new RegExp(`(?:^|[;{\\s])${prop}:\\s*(\\d+(?:\\.\\d+)?)px\\b`).exec(block)?.[1];
    assert.ok(value, `expected ${prop} in px inside ${block}`);
    assert.ok(Number(value) >= minPx, `expected ${prop} >= ${minPx}px, got ${value}px in ${block}`);
  };

  // Composer toolbar buttons (.vh-acp-tool-btn) and icon-only attach button (.vh-acp-attach)
  pxAtLeast(homeCss, /\.vh-acp-tool-btn\s*\{[^}]*\}/, "min-width", 24);
  pxAtLeast(homeCss, /\.vh-acp-tool-btn\s*\{[^}]*\}/, "min-height", 24);
  assert.match(homeCss, /\.vh-acp-tool-btn\s*\{[^}]*box-sizing:\s*border-box;/);
  assert.match(homeCss, /\.vh-acp-attach\s*\{[^}]*justify-content:\s*center;/);
  pxAtLeast(homeCss, /\.vh-acp-composer-tools\s*\{[^}]*\}/, "gap", 4);

  // Adjacent compact controls inside AcpDemo / HomePanels
  pxAtLeast(homeCss, /\.vh-acp-rotate\s*\{[^}]*\}/, "width", 24);
  pxAtLeast(homeCss, /\.vh-acp-rotate\s*\{[^}]*\}/, "height", 24);
  pxAtLeast(homeCss, /\.vh-acp-ghost\s*\{[^}]*\}/, "min-height", 24);
  pxAtLeast(
    homeCss,
    /\.vh-acp-status-actions\s+button,\s*\.vh-acp-status-actions\s+a\s*\{[^}]*\}/,
    "min-width",
    24,
  );
  pxAtLeast(
    homeCss,
    /\.vh-acp-status-actions\s+button,\s*\.vh-acp-status-actions\s+a\s*\{[^}]*\}/,
    "min-height",
    24,
  );
  assert.match(
    homeCss,
    /\.vh-acp-status-actions\s+button,\s*\.vh-acp-status-actions\s+a\s*\{[^}]*display:\s*inline-flex;/,
  );
});
