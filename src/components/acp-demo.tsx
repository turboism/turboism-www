"use client";
import { memo, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { Settings } from "lucide-react";
import type { BrandLocale } from "@/brand/shell";
import { docsPath } from "@/data/home-copy";
import type { AcpCopy } from "./acp-demo-copy";

type MenuKey = "approval" | "quick" | "agent" | "model" | "sdk";
type Phase = "working" | "done";
const INTRO_MS = 2600;
const CONNECT_MS = 1500;
const NOTICE_MS = 3200;
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute("inert") &&
      !element.closest("[inert]") &&
      (element.offsetParent !== null || element.getClientRects().length > 0),
  );
}

/** User turns in the transcript, one rail tick each, matching the ACP plugin's rail. */
function userTurns(transcript: HTMLElement): HTMLElement[] {
  return Array.from(transcript.querySelectorAll<HTMLElement>(".vh-acp-msg-user"));
}

/**
 * Layout offsets for each user turn, measured in layout space so the reveal transforms cannot
 * skew them. Returns null when the panel is hidden and no layout box exists.
 */
function turnOffsets(
  transcript: HTMLElement,
  turns: HTMLElement[] = userTurns(transcript),
): number[] | null {
  const parent = transcript.offsetParent;
  if (!parent) return null;
  const base = transcript.offsetTop;
  if (turns.some((turn) => turn.offsetParent !== parent)) return null;
  return turns.map((turn) => turn.offsetTop - base);
}

function transcriptInset(transcript: HTMLElement): number {
  return Number.parseFloat(getComputedStyle(transcript).paddingTop) || 0;
}

type TranscriptLayout = {
  offsets: number[];
  inset: number;
  clientHeight: number;
  scrollHeight: number;
};

/**
 * Separates transcript geometry measurement from scroll position syncing, caching layout metrics
 * and coalescing passive scroll events with requestAnimationFrame.
 */
export function attachTranscriptRailSync(
  node: HTMLElement,
  onRailCount: (count: number) => void,
  onRailCurrent: (current: number) => void,
): () => void {
  let layout: TranscriptLayout | null = null;
  let rafId: number | null = null;
  let lastCount: number | null = null;
  let lastCurrent: number | null = null;

  const syncScrollPosition = () => {
    if (!layout) {
      measureLayout();
      return;
    }
    const scrollTop = node.scrollTop;
    const { offsets, inset, clientHeight, scrollHeight } = layout;
    const atEnd = scrollTop + clientHeight >= scrollHeight - 1;
    let current = 0;
    if (offsets.length > 0) {
      if (atEnd) current = offsets.length - 1;
      else
        offsets.forEach((offset, turn) => {
          if (offset - inset <= scrollTop + 1) current = turn;
        });
    }
    if (current !== lastCurrent) {
      lastCurrent = current;
      onRailCurrent(current);
    }
  };

  const measureLayout = () => {
    const turns = userTurns(node);
    const nextCount = turns.length;
    if (nextCount !== lastCount) {
      lastCount = nextCount;
      onRailCount(nextCount);
    }
    const offsets = turnOffsets(node, turns);
    if (!offsets) {
      layout = null;
      return;
    }
    layout = {
      offsets,
      inset: transcriptInset(node),
      clientHeight: node.clientHeight,
      scrollHeight: node.scrollHeight,
    };
    syncScrollPosition();
  };

  const scheduleScrollSync = () => {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      syncScrollPosition();
    });
  };

  measureLayout();
  node.addEventListener("scroll", scheduleScrollSync, { passive: true });
  const observer = new ResizeObserver(measureLayout);
  observer.observe(node);
  if (node.firstElementChild) observer.observe(node.firstElementChild);

  return () => {
    node.removeEventListener("scroll", scheduleScrollSync);
    observer.disconnect();
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="13"
      height="13"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
const ReloadIcon = () => (
  <Glyph>
    <path d="M13.2 6.4A5.4 5.4 0 1 0 13 9.8" />
    <path d="M13.4 2.8v3.8H9.6" />
  </Glyph>
);
const GearIcon = () => <Settings size={13} strokeWidth={1.4} aria-hidden="true" />;
const MinimizeIcon = () => (
  <Glyph>
    <path d="M3 8h10" />
  </Glyph>
);
const MaximizeIcon = () => (
  <Glyph>
    <rect x="3.2" y="3.2" width="9.6" height="9.6" rx="0.6" />
  </Glyph>
);
const RestoreIcon = () => (
  <Glyph>
    <rect x="3" y="5.2" width="7.8" height="7.8" rx="0.6" />
    <path d="M5.4 3H13v7.6" />
  </Glyph>
);
const CloseIcon = () => (
  <Glyph>
    <path d="M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8" />
  </Glyph>
);
const PlusIcon = () => (
  <Glyph>
    <path d="M8 3v10M3 8h10" />
  </Glyph>
);
const CaretIcon = () => (
  <svg viewBox="0 0 10 6" width="8" height="5" aria-hidden="true" fill="currentColor">
    <path d="M1 1h8L5 5z" />
  </svg>
);
const CheckIcon = () => (
  <Glyph>
    <path d="M3.2 8.4l3 3 6.6-7" />
  </Glyph>
);
const WaitIcon = () => (
  <Glyph>
    <rect x="3.2" y="7" width="9.6" height="6" rx="1" />
    <path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" />
  </Glyph>
);
const CommandIcon = () => (
  <Glyph>
    <path d="M5.8 3.2H5a1.8 1.8 0 1 0 1.8 1.8v6a1.8 1.8 0 1 0 1.8-1.8H3.4a1.8 1.8 0 1 0 1.8 1.8V5a1.8 1.8 0 1 0-1.8 1.8h6.4" />
  </Glyph>
);
const SendIcon = () => (
  <svg
    viewBox="0 0 16 16"
    width="15"
    height="15"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 12.6V3.6M4.2 7.2L8 3.4l3.8 3.8" />
  </svg>
);
const AgentIcon = () => (
  <svg
    viewBox="0 0 16 16"
    width="14"
    height="14"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2.4" y="3.2" width="11.2" height="9.6" rx="1.8" />
    <path d="M5.2 6.6L7.1 8.1 5.2 9.6" />
    <path d="M8.8 9.6h2.2" />
  </svg>
);

export const AcpDemo = memo(function AcpDemo({ lang, copy }: { lang: BrandLocale; copy: AcpCopy }) {
  const [session, setSession] = useState(0);
  const [draftSession, setDraftSession] = useState(false);
  const [mode, setMode] = useState<"read" | "write">("read");
  const [approval, setApproval] = useState<"auto" | "ask">("auto");
  const [sdk, setSdk] = useState(0);
  const [model, setModel] = useState(0);
  const [railCount, setRailCount] = useState(0);
  const [railCurrent, setRailCurrent] = useState(0);
  const [tabEnd, setTabEnd] = useState<number | null>(null);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [closed, setClosed] = useState(false);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState(0);
  const [settingsNote, setSettingsNote] = useState(0);
  const [detecting, setDetecting] = useState(false);
  const [phase, setPhase] = useState<Phase>("working");
  const [connection, setConnection] = useState<"connecting" | "connected">("connecting");
  const [replay, setReplay] = useState(0);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const settingsTrigger = useRef<HTMLButtonElement>(null);
  const settingsReturnFocusRef = useRef<HTMLElement | null>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pendingWindowFocusRef = useRef<"reopen" | "close" | null>(null);
  const menuTriggerRefs = useRef<Partial<Record<MenuKey, HTMLButtonElement | null>>>({});
  const active = draftSession ? null : copy.sessions.items[session];
  const cardStyle = tabEnd
    ? ({
        "--vh-acp-tab-w": `${tabEnd}px`,
        "--vh-acp-tab-path": `path("M 0 14 Q 0 0 14 0 L ${tabEnd} 0 C ${tabEnd + 18} 0 ${tabEnd} 35 ${tabEnd + 18} 35 L 0 35 Z")`,
      } as CSSProperties)
    : undefined;

  useEffect(() => {
    if (draftSession) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setPhase("done"), reduced ? 0 : INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [session, replay, draftSession]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setConnection("connected"), reduced ? 0 : CONNECT_MS);
    return () => window.clearTimeout(timer);
  }, [session, replay, draftSession, lang]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(0), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!settingsNote) return;
    const timer = window.setTimeout(() => setSettingsNote(0), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [settingsNote]);

  useEffect(() => {
    if (!detecting) return;
    const timer = window.setTimeout(() => setDetecting(false), 900);
    return () => window.clearTimeout(timer);
  }, [detecting]);

  useEffect(() => {
    if (!menu) return;
    const closeOnOutsidePointer = (event: globalThis.PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("[data-acp-menu], [data-acp-trigger]")) return;
      setMenu(null);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer, true);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
  }, [menu]);

  useEffect(() => {
    const node = transcriptRef.current;
    if (!node) return;
    const frame = window.requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [session, replay, draftSession, lang]);

  useEffect(() => {
    const node = transcriptRef.current;
    if (!node) return;
    return attachTranscriptRailSync(
      node,
      (count) => setRailCount((value) => (value === count ? value : count)),
      (current) => setRailCurrent((value) => (value === current ? value : current)),
    );
  }, [session, draftSession, replay, phase, lang, closed]);

  // The composer tab hugs the access controls, like AcpComposerPanel.outline(): end = insets.left + tab width.
  useEffect(() => {
    const card = cardRef.current;
    const head = headRef.current;
    if (!card || !head) return;
    let cancelled = false;
    const sync = () => {
      const control = head.lastElementChild;
      if (cancelled || !(control instanceof HTMLElement)) return;
      if (
        !card.offsetParent ||
        !control.offsetParent ||
        card.offsetWidth === 0 ||
        control.offsetWidth === 0
      ) {
        return;
      }
      const end =
        Math.round(control.getBoundingClientRect().right - card.getBoundingClientRect().left) + 2;
      if (end <= 14) return;
      setTabEnd((value) => (value === end ? value : end));
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(head);
    if (head.lastElementChild) observer.observe(head.lastElementChild);
    void document.fonts.ready.then(sync);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [lang, closed]);

  useEffect(() => {
    if (!menu) return;
    menuPanelRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
  }, [menu]);

  useEffect(() => {
    if (!settingsOpen) return;
    dialogRef.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
  }, [settingsOpen]);

  useEffect(() => {
    const target = pendingWindowFocusRef.current;
    if (!target) return;
    pendingWindowFocusRef.current = null;
    if (closed && target === "reopen") {
      reopenRef.current?.focus();
    } else if (!closed && target === "close") {
      closeRef.current?.focus();
    }
  }, [closed]);

  function openSettings(returnTarget?: HTMLElement | null) {
    settingsReturnFocusRef.current =
      returnTarget ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null) ??
      settingsTrigger.current;
    setMenu(null);
    setSettingsOpen(true);
  }
  function closeMenuAndRefocus(key: MenuKey) {
    setMenu(null);
    window.requestAnimationFrame(() => menuTriggerRefs.current[key]?.focus());
  }
  function closeSettings() {
    setSettingsOpen(false);
    const target = settingsReturnFocusRef.current ?? settingsTrigger.current;
    settingsReturnFocusRef.current = null;
    window.requestAnimationFrame(() => target?.focus());
  }
  function onMenuTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>, key: MenuKey) {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    if (menu === key) {
      menuPanelRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    } else {
      setMenu(key);
    }
  }
  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      setMenu(null);
      return;
    }
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'),
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[currentIndex < 0 ? 0 : (currentIndex + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[currentIndex <= 0 ? items.length - 1 : currentIndex - 1]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }
  function onDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusables = getFocusableElements(dialog);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (event.shiftKey) {
      if (!current || current === first || !dialog.contains(current)) {
        event.preventDefault();
        last.focus();
      }
    } else if (!current || current === last || !dialog.contains(current)) {
      event.preventDefault();
      first.focus();
    }
  }
  function showNotice() {
    setNotice((value) => value + 1);
  }
  function replayIntro() {
    setMenu(null);
    setConnection("connecting");
    setPhase("working");
    setReplay((value) => value + 1);
  }
  function selectSession(index: number) {
    setConnection("connecting");
    setPhase("working");
    setDraftSession(false);
    setSession(index);
  }
  function startDraftSession() {
    setPhase("done");
    setDraftSession(true);
    setMenu(null);
    if (minimized) setMinimized(false);
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape") return;
    if (settingsOpen) {
      event.stopPropagation();
      closeSettings();
    } else if (menu) {
      event.stopPropagation();
      closeMenuAndRefocus(menu);
    } else if (maximized) {
      event.stopPropagation();
      setMaximized(false);
    }
  }
  function submitDraft() {
    showNotice();
    promptRef.current?.focus();
  }
  function jumpToTurn(turn: number) {
    const node = transcriptRef.current;
    if (!node) return;
    const offsets = turnOffsets(node);
    const offset = offsets?.[turn];
    if (offset === undefined) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({
      top: Math.max(0, offset - transcriptInset(node)),
      behavior: reduced ? "auto" : "smooth",
    });
  }

  function popup(key: MenuKey, side: "up" | "down") {
    if (menu !== key) return null;
    const items: { value: string; label: string; note?: string }[] =
      key === "quick"
        ? copy.quick.items.map((item, index) => ({
            value: String(index),
            label: item.label,
            note: item.body,
          }))
        : key === "approval"
          ? [
              { value: "auto", label: copy.approval.auto },
              { value: "ask", label: copy.approval.ask },
            ]
          : key === "agent"
            ? [
                { value: "pi", label: "Pi" },
                { value: "manage", label: copy.composer.manageAgents },
              ]
            : key === "model"
              ? copy.composer.models.map((item, index) => ({
                  value: String(index),
                  label: item.name,
                  note: item.channel,
                }))
              : copy.composer.sdks.map((item, index) => ({ value: String(index), label: item }));
    const selected =
      key === "quick" || key === "agent"
        ? ""
        : key === "approval"
          ? approval
          : key === "model"
            ? String(model)
            : String(sdk);
    const radio = key === "approval" || key === "model" || key === "sdk";
    const pick = (value: string) => {
      if (key === "quick") {
        setDraft(copy.quick.items[Number(value)].body);
        setMenu(null);
        promptRef.current?.focus();
      } else if (key === "agent") {
        if (value === "manage") openSettings(menuTriggerRefs.current.agent);
        else closeMenuAndRefocus("agent");
      } else {
        if (key === "approval") setApproval(value === "ask" ? "ask" : "auto");
        else if (key === "model") setModel(Number(value));
        else setSdk(Number(value));
        closeMenuAndRefocus(key);
      }
    };
    return (
      <div
        className="vh-acp-pop"
        data-side={side}
        data-align={key === "sdk" || key === "model" ? "end" : "start"}
        data-acp-menu
        data-wide={key === "quick" ? "true" : undefined}
        role="menu"
        aria-label={
          key === "quick"
            ? copy.quick.label
            : key === "approval"
              ? copy.approval.label
              : key === "agent"
                ? copy.composer.agent
                : key === "model"
                  ? copy.composer.model
                  : copy.composer.sdk
        }
        ref={menuPanelRef}
        onKeyDown={onMenuKeyDown}
      >
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            className="vh-acp-pop-item"
            role={radio ? "menuitemradio" : "menuitem"}
            aria-checked={radio ? selected === item.value : undefined}
            tabIndex={-1}
            onClick={() => pick(item.value)}
          >
            <span className="vh-acp-pop-text">
              <span>{item.label}</span>
              {item.note && <span className="vh-acp-pop-note">{item.note}</span>}
            </span>
            {radio && selected === item.value && (
              <span className="vh-acp-pop-check">
                <CheckIcon />
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  const block = (node: ReactNode, index: number, key: number) => (
    <div key={key} className="vh-acp-reveal" style={{ "--i": index } as CSSProperties}>
      {node}
    </div>
  );

  return (
    <div className="vh-acp-window" aria-label={copy.region} onKeyDown={onKeyDown}>
      {maximized && (
        <div className="vh-acp-backdrop" aria-hidden="true" onClick={() => setMaximized(false)} />
      )}
      <div className="vh-acp-stage">
        {closed ? (
          <div className="vh-acp-closed">
            <button
              ref={reopenRef}
              type="button"
              className="vh-acp-reopen"
              onClick={() => {
                pendingWindowFocusRef.current = "close";
                setClosed(false);
              }}
            >
              {copy.reopen}
            </button>
          </div>
        ) : (
          <div className="vh-acp-frame" data-minimized={minimized} data-maximized={maximized}>
            <div
              className="vh-acp-titlebar"
              inert={settingsOpen}
              onDoubleClick={(event) => {
                if (
                  event.target instanceof Element &&
                  event.target.closest(".vh-acp-window-actions")
                )
                  return;
                setMaximized((value) => !value);
              }}
            >
              <div className="vh-acp-window-actions">
                <button
                  type="button"
                  className="vh-acp-icon"
                  aria-label={copy.controls.reload}
                  title={copy.controls.reload}
                  onClick={replayIntro}
                  data-acp-trigger
                >
                  <ReloadIcon />
                </button>
                <button
                  ref={settingsTrigger}
                  type="button"
                  className="vh-acp-icon"
                  aria-label={copy.controls.settings}
                  title={copy.controls.settings}
                  onClick={() => openSettings(settingsTrigger.current)}
                  data-acp-trigger
                >
                  <GearIcon />
                </button>
                <button
                  type="button"
                  className="vh-acp-icon"
                  aria-label={minimized ? copy.controls.restore : copy.controls.minimize}
                  title={minimized ? copy.controls.restore : copy.controls.minimize}
                  onClick={() => {
                    setMinimized((value) => !value);
                    setMaximized(false);
                  }}
                >
                  <MinimizeIcon />
                </button>
                <button
                  type="button"
                  className="vh-acp-icon"
                  aria-label={maximized ? copy.controls.restore : copy.controls.maximize}
                  title={maximized ? copy.controls.restore : copy.controls.maximize}
                  onClick={() => setMaximized((value) => !value)}
                >
                  {maximized ? <RestoreIcon /> : <MaximizeIcon />}
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  className="vh-acp-icon vh-acp-close"
                  aria-label={copy.controls.close}
                  title={copy.controls.close}
                  onClick={() => {
                    pendingWindowFocusRef.current = "reopen";
                    setMenu(null);
                    setSettingsOpen(false);
                    setClosed(true);
                    setMaximized(false);
                  }}
                >
                  <CloseIcon />
                </button>
              </div>
            </div>
            <div className="vh-acp-body" inert={settingsOpen}>
              <aside className="vh-acp-sessions" aria-label={copy.sessions.listLabel}>
                <div className="vh-acp-sessions-head">
                  <span>{copy.sessions.label}</span>
                  <button
                    type="button"
                    className="vh-acp-new"
                    aria-label={copy.sessions.create}
                    title={copy.sessions.create}
                    onClick={startDraftSession}
                  >
                    <PlusIcon />
                  </button>
                </div>
                <ul className="vh-acp-session-list">
                  {copy.sessions.items.map((item, index) => (
                    <li key={item.title}>
                      <button
                        type="button"
                        className="vh-acp-session"
                        aria-current={!draftSession && index === session ? "true" : undefined}
                        onClick={() => selectSession(index)}
                      >
                        <span className="vh-acp-session-title">{item.title}</span>
                        <span className="vh-acp-session-date">{item.date}</span>
                      </button>
                    </li>
                  ))}
                  {draftSession && (
                    <li>
                      <button
                        type="button"
                        className="vh-acp-session"
                        aria-current="true"
                        onClick={() => setDraftSession(true)}
                      >
                        <span className="vh-acp-session-title">{copy.sessions.create}</span>
                        <span className="vh-acp-session-date">—</span>
                      </button>
                    </li>
                  )}
                </ul>
              </aside>
              <div className="vh-acp-workspace">
                {railCount > 0 && (
                  <div className="vh-acp-rail" role="group" aria-label={copy.rail.label}>
                    {Array.from({ length: railCount }, (_, turn) => (
                      <button
                        key={turn}
                        type="button"
                        data-active={turn === railCurrent ? "true" : undefined}
                        aria-current={turn === railCurrent ? "true" : undefined}
                        aria-label={copy.rail.jump.replace("{turn}", String(turn + 1))}
                        title={copy.rail.jump.replace("{turn}", String(turn + 1))}
                        onClick={() => jumpToTurn(turn)}
                      />
                    ))}
                  </div>
                )}
                <div
                  className="vh-acp-transcript"
                  tabIndex={0}
                  role="region"
                  aria-label={copy.transcriptLabel}
                  ref={transcriptRef}
                >
                  <div
                    className="vh-acp-messages"
                    role="log"
                    aria-live="polite"
                    key={`${draftSession ? "new" : session}-${replay}`}
                  >
                    {active ? (
                      <>
                        <div
                          className="vh-acp-msg vh-acp-msg-user vh-acp-reveal"
                          style={{ "--i": 0 } as CSSProperties}
                        >
                          <p>{active.prompt}</p>
                        </div>
                        <div className="vh-acp-thinking" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </div>
                        <div className="vh-acp-msg vh-acp-msg-agent">
                          {active.blocks.map((item, index) =>
                            item.kind === "prompt" ? (
                              <div
                                key={`prompt-${index}`}
                                className="vh-acp-msg vh-acp-msg-user vh-acp-reveal"
                                style={{ "--i": index + 1 } as CSSProperties}
                              >
                                <p>{item.text}</p>
                              </div>
                            ) : (
                              block(
                                item.kind === "text" ? (
                                  <p>{item.text}</p>
                                ) : item.kind === "list" ? (
                                  <ul className="vh-acp-list">
                                    {item.items.map((entry) => (
                                      <li key={entry}>{entry}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <div className="vh-acp-tools">
                                    {item.items.map((tool) => {
                                      const state =
                                        tool.state === "run" && phase === "done"
                                          ? "done"
                                          : tool.state;
                                      return (
                                        <div
                                          className="vh-acp-tool"
                                          data-state={state}
                                          key={tool.name}
                                        >
                                          <span className="vh-acp-tool-mark" aria-hidden="true">
                                            {state === "done" ? (
                                              <CheckIcon />
                                            ) : state === "wait" ? (
                                              <WaitIcon />
                                            ) : (
                                              <span className="vh-acp-tool-live" />
                                            )}
                                          </span>
                                          <span className="vh-acp-tool-copy">
                                            <span className="vh-acp-tool-name">{tool.name}</span>
                                            <span className="vh-acp-tool-detail">
                                              {tool.detail}
                                            </span>
                                          </span>
                                          <span className="vh-acp-tool-state">
                                            {copy.tools[state === "run" ? "running" : state]}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ),
                                index + 1,
                                index,
                              )
                            ),
                          )}
                          <p
                            className="vh-acp-meta vh-acp-reveal"
                            style={{ "--i": active.blocks.length + 2 } as CSSProperties}
                          >
                            {active.meta}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="vh-acp-empty">
                        <AgentIcon />
                        <p>{copy.status.connected} · Pi</p>
                        <span>{copy.composer.hint}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="vh-acp-composer">
                  {notice > 0 && (
                    <div className="vh-acp-notice" role="status" key={notice}>
                      {copy.notice}
                    </div>
                  )}
                  <div className="vh-acp-composer-card" ref={cardRef} style={cardStyle}>
                    <span className="vh-acp-card-shape" aria-hidden="true" />
                    <div className="vh-acp-composer-head" ref={headRef}>
                      <button
                        type="button"
                        className="vh-acp-access"
                        data-mode={mode}
                        aria-pressed={mode === "write"}
                        title={mode === "write" ? copy.modes.writeHint : copy.modes.readHint}
                        onClick={() => setMode((value) => (value === "write" ? "read" : "write"))}
                      >
                        <span className="vh-acp-access-text">
                          {mode === "write" ? copy.modes.write : copy.modes.read}
                        </span>
                        <span className="vh-acp-knob" aria-hidden="true" />
                      </button>
                      <span className="vh-acp-anchor">
                        <button
                          ref={(node) => {
                            menuTriggerRefs.current.approval = node;
                          }}
                          type="button"
                          className="vh-acp-ghost"
                          data-acp-trigger
                          aria-haspopup="menu"
                          aria-expanded={menu === "approval"}
                          title={copy.approval.label}
                          onClick={() => setMenu(menu === "approval" ? null : "approval")}
                          onKeyDown={(event) => onMenuTriggerKeyDown(event, "approval")}
                        >
                          {approval === "auto" ? copy.approval.auto : copy.approval.ask}
                          <CaretIcon />
                        </button>
                        {popup("approval", "down")}
                      </span>
                    </div>
                    <textarea
                      ref={promptRef}
                      className="vh-acp-prompt"
                      rows={2}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      placeholder={copy.composer.hint}
                      aria-label={copy.composer.hint}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                          event.preventDefault();
                          submitDraft();
                        }
                      }}
                    />
                    <div className="vh-acp-toolbar">
                      <div className="vh-acp-composer-tools">
                        <button
                          type="button"
                          className="vh-acp-tool-btn vh-acp-attach"
                          aria-label={copy.composer.attach}
                          title={copy.composer.attach}
                          onClick={showNotice}
                        >
                          <PlusIcon />
                        </button>
                        <span className="vh-acp-anchor">
                          <button
                            ref={(node) => {
                              menuTriggerRefs.current.quick = node;
                            }}
                            type="button"
                            className="vh-acp-tool-btn"
                            data-acp-trigger
                            aria-haspopup="menu"
                            aria-expanded={menu === "quick"}
                            onClick={() => setMenu(menu === "quick" ? null : "quick")}
                            onKeyDown={(event) => onMenuTriggerKeyDown(event, "quick")}
                          >
                            <CommandIcon />
                            <span className="vh-acp-tool-btn-text">{copy.quick.label}</span>
                            <CaretIcon />
                          </button>
                          {popup("quick", "up")}
                        </span>
                        <span className="vh-acp-anchor">
                          <button
                            ref={(node) => {
                              menuTriggerRefs.current.agent = node;
                            }}
                            type="button"
                            className="vh-acp-tool-btn"
                            data-acp-trigger
                            aria-haspopup="menu"
                            aria-expanded={menu === "agent"}
                            aria-label={`${copy.composer.agent}: Pi`}
                            title={copy.composer.agent}
                            onClick={() => setMenu(menu === "agent" ? null : "agent")}
                            onKeyDown={(event) => onMenuTriggerKeyDown(event, "agent")}
                          >
                            <AgentIcon />
                            <span className="vh-acp-tool-btn-text">Pi</span>
                            <CaretIcon />
                          </button>
                          {popup("agent", "up")}
                        </span>
                        <span className="vh-acp-anchor">
                          <button
                            ref={(node) => {
                              menuTriggerRefs.current.model = node;
                            }}
                            type="button"
                            className="vh-acp-tool-btn"
                            data-acp-trigger
                            data-acp-option="model"
                            aria-haspopup="menu"
                            aria-expanded={menu === "model"}
                            aria-label={`${copy.composer.model}: ${copy.composer.models[model].name}`}
                            title={`${copy.composer.model}: ${copy.composer.models[model].name} · ${copy.composer.models[model].channel}`}
                            onClick={() => setMenu(menu === "model" ? null : "model")}
                            onKeyDown={(event) => onMenuTriggerKeyDown(event, "model")}
                          >
                            <span className="vh-acp-tool-btn-text">
                              {copy.composer.models[model].name}
                            </span>
                            <CaretIcon />
                          </button>
                          {popup("model", "up")}
                        </span>
                        <span className="vh-acp-anchor">
                          <button
                            ref={(node) => {
                              menuTriggerRefs.current.sdk = node;
                            }}
                            type="button"
                            className="vh-acp-tool-btn"
                            data-acp-trigger
                            aria-haspopup="menu"
                            aria-expanded={menu === "sdk"}
                            title={copy.composer.sdk}
                            onClick={() => setMenu(menu === "sdk" ? null : "sdk")}
                            onKeyDown={(event) => onMenuTriggerKeyDown(event, "sdk")}
                          >
                            <span className="vh-acp-tool-btn-text">
                              SDK {copy.composer.sdks[sdk]}
                            </span>
                            <CaretIcon />
                          </button>
                          {popup("sdk", "up")}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="vh-acp-send"
                        aria-label={copy.composer.send}
                        title={`${copy.composer.send} — ${copy.notice}`}
                        onClick={submitDraft}
                      >
                        <SendIcon />
                      </button>
                    </div>
                  </div>
                  <div className="vh-acp-statusbar">
                    <span className="vh-acp-connection" data-connection={connection}>
                      <span className="vh-acp-dot" aria-hidden="true" />
                      <span aria-live="polite">
                        {connection === "connecting"
                          ? copy.status.connecting
                          : copy.status.connected}
                      </span>
                    </span>
                    <span className="vh-acp-status-actions">
                      {connection === "connecting" ? (
                        <span className="vh-acp-status-note">{copy.status.connectingShort}</span>
                      ) : (
                        <button type="button" onClick={replayIntro}>
                          {copy.status.reconnect}
                        </button>
                      )}
                      <a href={docsPath(lang)}>{copy.status.guide}</a>
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {settingsOpen && (
              <div
                className="vh-acp-modal"
                onPointerDown={(event) => {
                  if (event.target === event.currentTarget) closeSettings();
                }}
              >
                <div
                  className="vh-acp-dialog"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="acp-settings-title"
                  ref={dialogRef}
                  onKeyDown={onDialogKeyDown}
                >
                  <div className="vh-acp-dialog-head">
                    <h2 id="acp-settings-title">{copy.settings.title}</h2>
                    <button
                      type="button"
                      className="vh-acp-icon"
                      aria-label={copy.settings.close}
                      title={copy.settings.close}
                      onClick={closeSettings}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                  <div className="vh-acp-dialog-body">
                    <div className="vh-acp-field">
                      <span>{copy.settings.agent}</span>
                      <div className="vh-acp-agent-row">
                        <span className="vh-acp-select">
                          <AgentIcon />
                          Pi
                        </span>
                        <button
                          type="button"
                          className="vh-acp-outline"
                          aria-busy={detecting}
                          onClick={() => setDetecting(true)}
                        >
                          {detecting ? `${copy.settings.detect}…` : copy.settings.detect}
                        </button>
                      </div>
                      <p className="vh-acp-hint">{copy.settings.detected}</p>
                    </div>
                    <label className="vh-acp-field">
                      <span>{copy.settings.custom}</span>
                      <input type="text" placeholder="pi" />
                      <span className="vh-acp-hint">{copy.settings.customHint}</span>
                    </label>
                    <p className="vh-acp-install">{copy.settings.install}</p>
                    <label className="vh-acp-field">
                      <span>{copy.settings.proxy}</span>
                      <input type="text" placeholder={copy.settings.proxyHint} />
                    </label>
                    <div className="vh-acp-dialog-actions">
                      <button
                        type="button"
                        className="vh-acp-outline"
                        onClick={() => setSettingsNote((value) => value + 1)}
                      >
                        {copy.settings.signIn}
                      </button>
                      <button
                        type="button"
                        className="vh-acp-outline"
                        onClick={() => setSettingsNote((value) => value + 1)}
                      >
                        {copy.settings.signOut}
                      </button>
                    </div>
                    <label className="vh-acp-field vh-acp-field-prompt">
                      <span>{copy.settings.initial}</span>
                      <textarea key={lang} rows={3} defaultValue={copy.settings.initialValue} />
                    </label>
                  </div>
                  <div className="vh-acp-dialog-foot">
                    <span className="vh-acp-connection" aria-live="polite">
                      <span className="vh-acp-dot" aria-hidden="true" />
                      <span>
                        {settingsNote > 0 ? copy.settings.preview : copy.status.connected}
                      </span>
                    </span>
                    <span className="vh-acp-dialog-buttons">
                      <button type="button" className="vh-acp-outline" onClick={closeSettings}>
                        {copy.settings.save}
                      </button>
                      <button
                        type="button"
                        className="vh-acp-primary"
                        onClick={() => {
                          closeSettings();
                          replayIntro();
                        }}
                      >
                        {copy.settings.reconnect}
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
