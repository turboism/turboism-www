import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { panelsCopy } from "../src/components/home-panels-copy";

const panelsSource = readFileSync(
  new URL("../src/components/home-panels.tsx", import.meta.url),
  "utf8",
);
const homeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");

const dwell = /const ROTATE_MS = (\d+);/.exec(panelsSource)?.[1];

test("the preview tabs advance on their own after a fixed dwell time", () => {
  assert.equal(dwell, "12000");
  assert.match(
    panelsSource,
    /setTab\(\(current\) => TABS\[\(TABS\.indexOf\(current\) \+ 1\) % TABS\.length\]\)/,
  );
  assert.match(homeCss, /\.vh-acp \{[^}]*--vh-tab-rotate: 12000ms/);
  assert.match(
    homeCss,
    /\.vh-acp-tab\[aria-selected='true'\]\[data-progress='true'\]::after \{[^}]*animation: vh-tab-progress var\(--vh-tab-rotate\)/,
  );
  assert.match(homeCss, /@keyframes vh-tab-progress \{/);
  assert.match(
    panelsSource,
    /data-progress=\{tab === key && rotating && !held \? ["']true["'] : undefined\}/,
  );
});

test("reading holds the rotation: hover, focus, background tab and scrolled away", () => {
  assert.match(panelsSource, /const held = hovered \|\| focused \|\| hidden \|\| offscreen;/);
  assert.match(panelsSource, /if \(event\.pointerType === ["']mouse["']\) setHovered\(true\);/);
  assert.match(
    panelsSource,
    /onFocus=\{\(event\) => \{\s*if \(!onRotateControl\(event\.target\)\) setFocused\(true\);/,
  );
  assert.match(panelsSource, /document\.addEventListener\(["']visibilitychange["'], onChange\)/);
  assert.match(
    panelsSource,
    /new IntersectionObserver\(\(\[entry\]\) => setOffscreen\(!entry\.isIntersecting\)/,
  );
  assert.match(panelsSource, /if \(!rotating \|\| held\) return;/);
});

test("non-mouse pointerdown pauses rotation while excluding the rotate control", () => {
  assert.match(
    panelsSource,
    /onPointerDown=\{\(event\) => \{\s*if \(event\.pointerType !== ["']mouse["'] && !onRotateControl\(event\.target\)\) \{\s*setIntent\(["']paused["']\);\s*\}\s*\}\}/,
  );
});

test("picking a tab or pressing an arrow key stops the rotation, and the button can restart it", () => {
  assert.match(
    panelsSource,
    /function select\(next: PanelsTabKey\) \{\s+setIntent\(["']paused["']\);/,
  );
  assert.match(
    panelsSource,
    /className="vh-acp-rotate"\s+aria-label=\{rotating \? copy\.rotate\.pause : copy\.rotate\.resume\}/,
  );
  assert.match(
    panelsSource,
    /onClick=\{\(\) => setIntent\(rotating \? ["']paused["'] : ["']playing["']\)\}/,
  );
  assert.match(homeCss, /\.vh-acp-rotate:focus-visible \{ outline: 2px solid/);
});

test("reduced motion keeps the tabs still until the play button is pressed", () => {
  assert.match(
    panelsSource,
    /window\.matchMedia\(["']\(prefers-reduced-motion: reduce\)["']\)\.matches/,
  );
  assert.match(
    panelsSource,
    /const rotating =\s*intent === ["']paused["']\s*\?\s*false\s*:\s*intent === ["']playing["']\s*\?\s*true\s*:\s*!reducedMotion;/,
  );
  assert.match(
    homeCss,
    /@media\(prefers-reduced-motion:reduce\)\{[\s\S]{0,200}?\.vh-acp,\.vh-acp \*\{animation:none!important/,
  );
});

test("the rotation control is labelled in every locale", () => {
  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const { pause, resume } = panelsCopy[locale].rotate;
    assert.ok(pause.length > 0 && resume.length > 0, `${locale} rotate labels`);
    assert.notEqual(pause, resume, `${locale} pause and resume must differ`);
  }
});

test("HomePanels scopes tab keyboard shortcuts to role=tablist and ignores non-tab or modified events", () => {
  const sectionOpenTag = /<section\b[\s\S]*?(?=<div className="vh-acp-tabbar">)/.exec(
    panelsSource,
  )?.[0];
  assert.ok(sectionOpenTag, "outer HomePanels <section> opening tag must exist");
  assert.doesNotMatch(
    sectionOpenTag,
    /\bonKeyDown=/,
    "outer <section> must not bind onKeyDown so tabpanel inputs and scrollable code blocks are not hijacked",
  );

  const tablistOpenTag = /<div\b[^>]*role="tablist"[^>]*>/.exec(panelsSource)?.[0];
  assert.ok(tablistOpenTag, 'role="tablist" opening tag must exist');
  assert.match(tablistOpenTag, /\bonKeyDown=\{onKeyDown\}/);

  assert.match(
    panelsSource,
    /if\s*\(event\.defaultPrevented\s*\|\|\s*event\.altKey\s*\|\|\s*event\.ctrlKey\s*\|\|\s*event\.metaKey\)\s*return;/,
  );
  assert.match(
    panelsSource,
    /if \(!\(event\.target instanceof Element\) \|\| !event\.target\.closest\('\[role="tab"\]'\)\) return;/,
  );
});

test("hero tab progress uses composited scaleX, backdrop avoids filter blur, and outer section drops onPointerMove", () => {
  const keyframesBlock = /@keyframes vh-tab-progress \{[^}]*\{[^}]*\}[^}]*\{[^}]*\}[^}]*\}/.exec(
    homeCss,
  )?.[0];
  assert.ok(keyframesBlock, "@keyframes vh-tab-progress block must exist");
  assert.match(keyframesBlock, /transform:\s*scaleX\(0\)/);
  assert.match(keyframesBlock, /transform:\s*scaleX\(1\)/);
  assert.doesNotMatch(keyframesBlock, /background-size/);

  const progressAfterRule =
    /\.vh-acp-tab\[aria-selected='true'\]\[data-progress='true'\]::after \{[^}]*\}/.exec(
      homeCss,
    )?.[0];
  assert.ok(progressAfterRule, "active progress ::after rule must exist");
  assert.match(progressAfterRule, /transform-origin:\s*left center/);
  assert.match(progressAfterRule, /will-change:\s*transform/);
  assert.doesNotMatch(progressAfterRule, /background-size/);

  const progressBeforeRule =
    /\.vh-acp-tab\[aria-selected='true'\]\[data-progress='true'\]::before \{[^}]*\}/.exec(
      homeCss,
    )?.[0];
  assert.ok(progressBeforeRule, "active progress ::before track rule must exist");
  assert.match(progressBeforeRule, /background:\s*#E9E4F9/);
  assert.match(progressBeforeRule, /pointer-events:\s*none/);

  const backdropRule = /\.vh-acp::before \{[^}]*\}/.exec(homeCss)?.[0];
  assert.ok(backdropRule, ".vh-acp::before rule must exist");
  assert.doesNotMatch(backdropRule, /filter:\s*blur/);

  const sectionOpenTag = /<section\b[\s\S]*?(?=<div className="vh-acp-tabbar">)/.exec(
    panelsSource,
  )?.[0];
  assert.ok(sectionOpenTag, "outer HomePanels <section> opening tag must exist");
  assert.doesNotMatch(
    sectionOpenTag,
    /\bonPointerMove=/,
    "outer <section> must not bind onPointerMove",
  );

  const rotateButtonOpenTag =
    /<button\b[^>]*className="vh-acp-rotate"[\s\S]*?(?=<span\s+className="vh-acp-rotate-glyph")/.exec(
      panelsSource,
    )?.[0];
  assert.ok(rotateButtonOpenTag, ".vh-acp-rotate button opening tag must exist");
  assert.match(rotateButtonOpenTag, /\bonPointerEnter=/);
  assert.match(rotateButtonOpenTag, /\bonPointerLeave=/);
  assert.match(rotateButtonOpenTag, /section\.current\?\.contains\(event\.relatedTarget\)/);
});
