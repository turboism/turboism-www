"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { BrandLocale } from "@/brand/shell";
import { homeSectionCopy, type PreviewTabId } from "@/data/home-copy";

const TAB_ORDER: readonly PreviewTabId[] = ["workflow", "performance", "mcp"];

export function WorkspacePreview({ lang }: { lang: BrandLocale }) {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("workflow");
  const baseId = useId();
  const preview = homeSectionCopy[lang].preview;

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % TAB_ORDER.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TAB_ORDER.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TAB_ORDER[nextIndex];
    setActiveTab(nextTab);
    const nextButton = document.getElementById(`${baseId}-tab-${nextTab}`);
    nextButton?.focus();
  };

  return (
    <div className="vh-preview" role="region" aria-label={preview.ariaLabel}>
      <div className="vh-window">
        <div className="vh-window-bar">
          <div className="vh-window-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p className="vh-window-title">{preview.windowTitle}</p>
          <div className="vh-window-meta">
            <span className="vh-agent-pill">{preview.agentBadge}</span>
            <span className="vh-status-note">{preview.statusRight}</span>
          </div>
        </div>

        <div className="vh-tabs" role="tablist" aria-label={preview.ariaLabel}>
          {TAB_ORDER.map((tabId, index) => {
            const selected = activeTab === tabId;
            return (
              <button
                key={tabId}
                id={`${baseId}-tab-${tabId}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${tabId}`}
                tabIndex={selected ? 0 : -1}
                className="vh-tab"
                data-tab={tabId}
                onClick={() => setActiveTab(tabId)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {preview.tabs[tabId]}
              </button>
            );
          })}
        </div>

        {activeTab === "workflow" && (
          <div
            id={`${baseId}-panel-workflow`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-workflow`}
            className="vh-panel vh-panel-workflow"
          >
            <div className="vh-dock">
              <div className="vh-dock-head">
                <span className="vh-dock-title">{preview.workflow.paramsHeading}</span>
                <span className="vh-dock-chip">{preview.workflow.actionBadge}</span>
              </div>
              <ul className="vh-param-list">
                {preview.workflow.paramRows.map((row) => (
                  <li
                    key={row.name}
                    className="vh-param-row"
                    data-synced={row.synced ? "true" : undefined}
                  >
                    <span className="vh-param-name">{row.name}</span>
                    <span className="vh-param-track" aria-hidden="true">
                      <span className="vh-param-thumb" />
                    </span>
                    <span className="vh-param-val">{row.value}</span>
                  </li>
                ))}
              </ul>
              <div className="vh-menu-card">
                <p className="vh-menu-card-title">{preview.workflow.contextTitle}</p>
                <ul>
                  {preview.workflow.contextItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="vh-canvas">
              <div className="vh-canvas-stage" aria-hidden="true">
                <div className="vh-canvas-axis" />
                <div className="vh-mesh-box vh-mesh-left">
                  <span className="vh-mesh-handle vh-h-tl" />
                  <span className="vh-mesh-handle vh-h-tr" />
                  <span className="vh-mesh-handle vh-h-bl" />
                  <span className="vh-mesh-handle vh-h-br" />
                </div>
                <div className="vh-mesh-box vh-mesh-right" />
                <div className="vh-mesh-diamond" />
              </div>
              <p className="vh-canvas-caption">{preview.workflow.canvasCaption}</p>
            </div>

            <div className="vh-dock vh-dock-right">
              <div className="vh-dock-head">
                <span className="vh-dock-title">{preview.workflow.historyHeading}</span>
              </div>
              <ul className="vh-history-list">
                {preview.workflow.historyItems.map((item, idx) => (
                  <li key={item}>
                    <span className="vh-step-num" aria-hidden="true">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === "performance" && (
          <div
            id={`${baseId}-panel-performance`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-performance`}
            className="vh-panel vh-panel-perf"
          >
            <div className="vh-perf-header">
              <div>
                <span className="vh-dock-chip">{preview.performance.summaryBadge}</span>
                <p className="vh-perf-headline">{preview.performance.headline}</p>
                <p className="vh-perf-subline">{preview.performance.subline}</p>
              </div>
              <div className="vh-perf-metrics">
                {preview.performance.metrics.map((metric) => (
                  <div key={metric.label} className="vh-metric-card">
                    <span className="vh-metric-label">{metric.label}</span>
                    <strong className="vh-metric-value">{metric.value}</strong>
                    <span className="vh-metric-note">{metric.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="vh-chart-card">
              <div className="vh-chart-head">
                <span className="vh-dock-title">{preview.performance.barsTitle}</span>
                <span className="vh-target-pill">{preview.performance.targetLine}</span>
              </div>
              <div className="vh-bars">
                {preview.performance.bars.map((bar) => (
                  <div
                    key={bar.label}
                    className="vh-bar-row"
                    data-active={bar.active ? "true" : undefined}
                  >
                    <span className="vh-bar-label">{bar.label}</span>
                    <div className="vh-bar-track" aria-hidden="true">
                      <div className="vh-bar-fill" style={{ width: `${bar.pct}%` }} />
                    </div>
                    <span className="vh-bar-val">{bar.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "mcp" && (
          <div
            id={`${baseId}-panel-mcp`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-mcp`}
            className="vh-panel vh-panel-mcp"
          >
            <div className="vh-palette-card">
              <div className="vh-palette-input">
                <span className="vh-palette-prompt" aria-hidden="true">
                  &gt;
                </span>
                <span className="vh-palette-placeholder">{preview.mcp.palettePlaceholder}</span>
                <kbd className="vh-kbd">{preview.mcp.shortcutHint}</kbd>
              </div>
              <ul className="vh-command-list">
                {preview.mcp.commands.map((command, idx) => (
                  <li
                    key={command.label}
                    className="vh-command-row"
                    data-active={idx === 0 ? "true" : undefined}
                  >
                    <span className="vh-command-label">{command.label}</span>
                    <span className="vh-command-meta">
                      <span className="vh-command-cat">{command.category}</span>
                      {command.shortcut && <kbd className="vh-kbd">{command.shortcut}</kbd>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="vh-agent-card">
              <div className="vh-dock-head">
                <span className="vh-dock-title">{preview.mcp.agentHeading}</span>
                <span className="vh-dock-chip">{preview.mcp.agentStatus}</span>
              </div>
              <ul className="vh-tool-list">
                {preview.mcp.toolCalls.map((call) => (
                  <li key={call.tool} className="vh-tool-row">
                    <code className="vh-tool-name">{call.tool}</code>
                    <span className="vh-tool-result">{call.result}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
