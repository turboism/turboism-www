"use client";
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { KeyboardEvent } from "react";
import type { BrandLocale } from "@/brand/shell";
import { docsPath } from "@/data/home-copy";
import { AcpDemo } from "./acp-demo";
import { highlightCode } from "./code-highlight";
import { optimizedShare, PERF_AXIS_MAX, PERF_AXIS_TICKS } from "./perf-chart";
import type { PanelsCopy, PanelsTabKey } from "./home-panels-copy";
import type { AcpCopy } from "./acp-demo-copy";

const TABS: PanelsTabKey[] = ["acp", "perf", "features", "sdk"];

/** Dwell time per tab; the CSS underline uses the same duration through --vh-tab-rotate. */
const ROTATE_MS = 12000;

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function readMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function readHidden() {
  return document.hidden;
}

function readFalse() {
  return false;
}

/** The play/pause control must not count as reading: pressing it has to resume the rotation. */
function onRotateControl(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(".vh-acp-rotate"));
}

const PerfPanel = memo(function PerfPanel({ copy }: { copy: PanelsCopy["perf"] }) {
  const columns = `repeat(${copy.rows.length}, minmax(0, 172px))`;
  return (
    <div className="vh-panel-frame">
      <div className="vh-panel-paper">
        <header className="vh-panel-head">
          <h2>{copy.title}</h2>
          <span className="vh-panel-chip">{copy.demo}</span>
          <span className="vh-perf-legend">
            <span>
              <i className="vh-perf-swatch" />
              {copy.columns.before}
            </span>
            <span>
              <i className="vh-perf-swatch vh-perf-swatch-after" />
              {copy.columns.after}
            </span>
          </span>
        </header>
        <p className="vh-panel-sub">{copy.scope}</p>
        <figure className="vh-perf-chart">
          <figcaption className="vh-sr-only">{`${copy.title} — ${copy.scope}`}</figcaption>
          <div className="vh-perf-yaxis" aria-hidden="true">
            {PERF_AXIS_TICKS.map((tick) => (
              <span key={tick} style={{ bottom: `${(tick / PERF_AXIS_MAX) * 100}%` }}>
                {tick}%
              </span>
            ))}
          </div>
          <div className="vh-perf-plot" aria-hidden="true">
            {PERF_AXIS_TICKS.map((tick) => (
              <span
                className="vh-perf-gridline"
                key={tick}
                data-base={tick === PERF_AXIS_MAX ? "true" : undefined}
                style={{ bottom: `${(tick / PERF_AXIS_MAX) * 100}%` }}
              />
            ))}
            <div
              className="vh-perf-groups"
              style={{ gridTemplateColumns: columns, justifyContent: "center" }}
            >
              {copy.rows.map((row) => (
                <div className="vh-perf-group" key={row.label}>
                  <span className="vh-perf-bar vh-perf-bar-before">
                    <i className="vh-perf-bar-value vh-perf-bar-value-before">{row.before}</i>
                  </span>
                  <span
                    className="vh-perf-bar vh-perf-bar-after"
                    style={{ height: `${optimizedShare(row.before, row.after)}%` }}
                  >
                    <i className="vh-perf-bar-value">{row.after}</i>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div
            className="vh-perf-xaxis"
            aria-hidden="true"
            style={{ gridTemplateColumns: columns, justifyContent: "center" }}
          >
            {copy.rows.map((row) => (
              <span className="vh-perf-xlabel" key={row.label}>
                <b>{row.label}</b>
                {row.note && <em>{row.note}</em>}
              </span>
            ))}
          </div>
          <table className="vh-sr-only">
            <thead>
              <tr>
                <th scope="col">{copy.columns.metric}</th>
                <th scope="col">{copy.columns.before}</th>
                <th scope="col">{copy.columns.after}</th>
                <th scope="col">{copy.columns.change}</th>
              </tr>
            </thead>
            <tbody>
              {copy.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.before}</td>
                  <td>{row.after}</td>
                  <td>{row.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
    </div>
  );
});

const FeaturesPanel = memo(function FeaturesPanel({ copy }: { copy: PanelsCopy["features"] }) {
  return (
    <div className="vh-panel-frame">
      <div className="vh-panel-paper">
        <header className="vh-panel-head">
          <h2>{copy.title}</h2>
          <Link className="vh-panel-link" href="/features">
            {copy.more}
            <span aria-hidden="true"> →</span>
          </Link>
        </header>
        <p className="vh-feat-sub">{copy.subtitle}</p>
        <ul className="vh-feat-grid">
          {copy.items.map((item, index) => (
            <li className="vh-feat-item" key={item.slug}>
              <Link className="vh-feat-card" href={item.href}>
                <span className="vh-feat-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="vh-feat-title">{item.title}</span>
                <span className="vh-feat-detail">{item.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});

const DocPanel = memo(function DocPanel({
  lang,
  copy,
}: {
  lang: BrandLocale;
  copy: PanelsCopy["sdk"];
}) {
  const [sample, setSample] = useState(copy.code.langs[0].key);
  const active = copy.code.langs.find((item) => item.key === sample) ?? copy.code.langs[0];
  const docHref = docsPath(lang, active.docHref);
  const highlightedLines = useMemo(
    () => active.lines.map((line) => highlightCode(line, active.key)),
    [active],
  );
  return (
    <div className="vh-panel-frame">
      <div className="vh-panel-paper">
        <header className="vh-panel-head">
          <h2>{copy.title}</h2>
          <a className="vh-panel-link" href={docHref}>
            {copy.more}
            <span aria-hidden="true"> →</span>
          </a>
        </header>
        <p className="vh-panel-sub">{copy.subtitle}</p>
        <ul className="vh-doc-rows">
          {copy.rows.map((row) => (
            <li key={row.title}>
              <span className="vh-doc-title">{row.title}</span>
              <span className="vh-doc-detail">{row.detail}</span>
            </li>
          ))}
        </ul>
        <div className="vh-code">
          <div className="vh-code-head">
            <span className="vh-code-file" id="vh-sdk-code-caption">
              {active.caption}
            </span>
            <span className="vh-code-langs" role="group" aria-label={copy.code.label}>
              {copy.code.langs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="vh-code-lang"
                  aria-pressed={item.key === sample}
                  onClick={() => setSample(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </span>
          </div>
          <pre
            className="vh-code-pre"
            tabIndex={0}
            role="region"
            aria-labelledby="vh-sdk-code-caption"
          >
            {highlightedLines.map((tokens, lineIndex) => (
              <span className="vh-code-line" key={lineIndex}>
                {tokens.map((token, tokenIndex) =>
                  token.kind === "plain" ? (
                    token.text
                  ) : (
                    <span className={`vh-code-${token.kind}`} key={tokenIndex}>
                      {token.text}
                    </span>
                  ),
                )}
                {lineIndex < highlightedLines.length - 1 ? "\n" : null}
              </span>
            ))}
          </pre>
        </div>
      </div>
    </div>
  );
});

export function HomePanels({
  lang,
  panels,
  acp,
}: {
  lang: BrandLocale;
  panels: PanelsCopy;
  acp: AcpCopy;
}) {
  const copy = panels;
  const [tab, setTab] = useState<PanelsTabKey>("acp");
  const [intent, setIntent] = useState<"auto" | "playing" | "paused">("auto");
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeMotion, readMotion, readFalse);
  const hidden = useSyncExternalStore(subscribeVisibility, readHidden, readFalse);
  const section = useRef<HTMLElement>(null);
  const rotating = intent === "paused" ? false : intent === "playing" ? true : !reducedMotion;
  const held = hovered || focused || hidden || offscreen;

  function select(next: PanelsTabKey) {
    setIntent("paused");
    setTab(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!(event.target instanceof Element) || !event.target.closest('[role="tab"]')) return;
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = TABS.indexOf(tab);
    const next =
      event.key === "Home"
        ? TABS[0]
        : event.key === "End"
          ? TABS[TABS.length - 1]
          : TABS[
              event.key === "ArrowRight"
                ? (index + 1) % TABS.length
                : (index - 1 + TABS.length) % TABS.length
            ];
    select(next);
    window.requestAnimationFrame(() => document.getElementById(`vh-tab-${next}`)?.focus());
  }

  useEffect(() => {
    const node = section.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry.isIntersecting), {
      threshold: 0.25,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!rotating || held) return;
    const timer = window.setTimeout(() => {
      setTab((current) => TABS[(TABS.indexOf(current) + 1) % TABS.length]);
    }, ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [rotating, held, tab]);

  return (
    <section
      className="vh-acp"
      lang={lang === "zh" ? "zh-CN" : lang}
      aria-label={copy.region}
      ref={section}
      onFocus={(event) => {
        if (!onRotateControl(event.target)) setFocused(true);
      }}
      onBlur={() => setFocused(false)}
      onPointerDown={(event) => {
        if (event.pointerType !== "mouse" && !onRotateControl(event.target)) {
          setIntent("paused");
        }
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
    >
      <div className="vh-acp-tabbar">
        <div
          className="vh-acp-tabs"
          role="tablist"
          aria-label={copy.tabsLabel}
          onKeyDown={onKeyDown}
        >
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`vh-tab-${key}`}
              className="vh-acp-tab"
              aria-selected={tab === key}
              aria-controls={`vh-panel-${key}`}
              data-progress={tab === key && rotating && !held ? "true" : undefined}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => select(key)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="vh-acp-rotate"
          aria-label={rotating ? copy.rotate.pause : copy.rotate.resume}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") setHovered(false);
          }}
          onPointerLeave={(event) => {
            if (
              event.pointerType === "mouse" &&
              event.relatedTarget instanceof Node &&
              section.current?.contains(event.relatedTarget)
            ) {
              setHovered(true);
            }
          }}
          onClick={() => setIntent(rotating ? "paused" : "playing")}
        >
          <span
            className="vh-acp-rotate-glyph"
            data-state={rotating ? "pause" : "play"}
            aria-hidden="true"
          />
        </button>
      </div>
      <div
        className="vh-acp-panel"
        role="tabpanel"
        id="vh-panel-acp"
        aria-labelledby="vh-tab-acp"
        hidden={tab !== "acp"}
      >
        <AcpDemo lang={lang} copy={acp} />
      </div>
      <div
        className="vh-acp-panel"
        role="tabpanel"
        id="vh-panel-perf"
        aria-labelledby="vh-tab-perf"
        hidden={tab !== "perf"}
      >
        <PerfPanel copy={copy.perf} />
      </div>
      <div
        className="vh-acp-panel"
        role="tabpanel"
        id="vh-panel-features"
        aria-labelledby="vh-tab-features"
        hidden={tab !== "features"}
      >
        <FeaturesPanel copy={copy.features} />
      </div>
      <div
        className="vh-acp-panel"
        role="tabpanel"
        id="vh-panel-sdk"
        aria-labelledby="vh-tab-sdk"
        hidden={tab !== "sdk"}
      >
        <DocPanel lang={lang} copy={copy.sdk} />
      </div>
      <p className="vh-acp-caption">
        <span className="vh-acp-caption-mark" aria-hidden="true" />
        {copy.caption[tab]}
      </p>
    </section>
  );
}
