"use client";

import { useEffect, useRef, type RefObject } from "react";
import { formatLocalTicketDate } from "@/lib/contributors";
import { prefersReducedMotion } from "@/lib/tilt-3d";
import type { SponsorPlatformId } from "./sponsor-copy";
import {
  drawStubFrame,
  getStubStripTextures,
  PAD_BOTTOM_PX,
  PAD_LEFT_PX,
  PAD_RIGHT_PX,
  PAD_TOP_PX,
  PLATFORM_PALETTES,
  STATIC_PROGRESS_EPSILON,
} from "./sponsor-ticket-stub-renderer";
import styles from "./sponsor-page.module.css";

const MIN_DPR = 2;

const SERRATION_WIDTH_PX = 5.5;
const SERRATION_PITCH_PX = 10;
const NOTCH_RADIUS_DESKTOP_PX = 7;
const NOTCH_RADIUS_COMPACT_PX = 6;
const COMPACT_STUB_HEIGHT_PX = 90;
const PERFORATION_MARGIN_PX = 3;
const PERFORATION_PITCH_PX = 7;
const PERFORATION_RADIUS_PX = 1;
const BOTTOM_ACCENT_HEIGHT_PX = 2.5;
const PAPER_LINE_STEP_PX = 3;
const FLECK_COUNT = 26;

const HOVER_PEEK_RATIO = 0.44;
const HOVER_LERP_FACTOR = 0.14;
const HOVER_SETTLE_EPSILON = 0.002;
const REFERENCE_FRAME_MS = 1000 / 60;
const MAX_FRAME_DELTA_MS = 100;

const MAIN_PULL_X_PX = 2.4;
const MAIN_PULL_Y_PX = 1.4;
const MAIN_PULL_ROT_DEG = 0.45;

const PAPER_BASE_COLOR = "#fbf9f4";
const PAPER_TOP_TINT = "rgba(255, 255, 255, 0.56)";
const PAPER_BOTTOM_TINT = "rgba(241, 238, 249, 0.44)";
const PAPER_ACCENT_YELLOW = "#eee8aa";
const INK_COLOR = "#30294b";
const VIOLET_COLOR = "#6a5acd";
const LAVENDER_COLOR = "#7561c9";
const BORDER_COLOR = "rgba(106, 90, 205, 0.24)";
const INNER_FRAME_COLOR = "rgba(106, 90, 205, 0.14)";
const PERFORATION_COLOR = "rgba(106, 90, 205, 0.5)";
const PAPER_LINE_COLOR = "rgba(48, 41, 75, 0.024)";
const DATE_TEXT_COLOR = "rgba(48, 41, 75, 0.78)";
const BARCODE_COLOR = "rgba(48, 41, 75, 0.56)";

const DISPLAY_FONT_STACK =
  "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Songti SC', 'Noto Serif CJK SC', serif";
const MONO_FONT_STACK =
  "ui-monospace, 'SFMono-Regular', 'Cascadia Mono', 'JetBrains Mono', Consolas, monospace";

const BARCODE_PATTERN = [2, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 3, 1, 2] as const;

export interface SponsorTicketStubProps {
  readonly platformId: SponsorPlatformId;
  readonly index: string;
  readonly ticketNumber: string;
  readonly isHovered: boolean;
  readonly pointerXNormRef: RefObject<number>;
  readonly requestRedrawRef?: RefObject<(() => void) | null>;
  readonly onPullChange?: (pullX: number, pullY: number, pullRot: number) => void;
}

/**
 * Traces the left ticket stub silhouette with a serrated left edge and semicircular right notches.
 */
function traceStubShapePath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  notchRadius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(SERRATION_WIDTH_PX, 0);
  ctx.lineTo(width - notchRadius, 0);
  ctx.arc(width, 0, notchRadius, Math.PI, Math.PI / 2, true);
  ctx.lineTo(width, height - notchRadius);
  ctx.arc(width, height, notchRadius, -Math.PI / 2, -Math.PI, true);
  ctx.lineTo(SERRATION_WIDTH_PX, height);

  const halfPitch = SERRATION_PITCH_PX / 2;
  for (let y = height; y > 0; y -= SERRATION_PITCH_PX) {
    const midY = Math.max(0, y - halfPitch);
    const topY = Math.max(0, y - SERRATION_PITCH_PX);
    ctx.lineTo(0, midY);
    ctx.lineTo(SERRATION_WIDTH_PX, topY);
  }
  ctx.closePath();
}

/**
 * Pre-renders the high-DPI static ticket stub onto an offscreen canvas before mesh deformation.
 */
function buildOffscreenStub(
  offCtx: CanvasRenderingContext2D,
  dpr: number,
  width: number,
  height: number,
  platformId: SponsorPlatformId,
  index: string,
  ticketNumber: string,
  currentDate: string,
): void {
  const palette = PLATFORM_PALETTES[platformId];
  const notchRadius =
    height <= COMPACT_STUB_HEIGHT_PX ? NOTCH_RADIUS_COMPACT_PX : NOTCH_RADIUS_DESKTOP_PX;
  const usableWidth = width - SERRATION_WIDTH_PX;
  const contentCenterX = SERRATION_WIDTH_PX + usableWidth * 0.5;
  const metaLeftX = SERRATION_WIDTH_PX + Math.max(5, usableWidth * 0.08);
  const innerInsetY = height <= COMPACT_STUB_HEIGHT_PX ? 4 : 5;

  offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  offCtx.clearRect(0, 0, width, height);

  offCtx.save();
  traceStubShapePath(offCtx, width, height, notchRadius);
  offCtx.clip();

  offCtx.fillStyle = PAPER_BASE_COLOR;
  offCtx.fillRect(0, 0, width, height);

  const paperGrad = offCtx.createLinearGradient(0, 0, 0, height);
  paperGrad.addColorStop(0, PAPER_TOP_TINT);
  paperGrad.addColorStop(1, PAPER_BOTTOM_TINT);
  offCtx.fillStyle = paperGrad;
  offCtx.fillRect(0, 0, width, height);

  offCtx.strokeStyle = PAPER_LINE_COLOR;
  offCtx.lineWidth = 1;
  for (let y = 0; y < height; y += PAPER_LINE_STEP_PX) {
    offCtx.beginPath();
    offCtx.moveTo(0, y + 0.5);
    offCtx.lineTo(width, y + 0.5);
    offCtx.stroke();
  }

  for (let i = 0; i < FLECK_COUNT; i += 1) {
    const sx = ((i * 73.13) % 1) * width;
    const sy = ((i * 191.77) % 1) * height;
    const sr = 0.5 + ((i * 19.3) % 1) * 0.85;
    offCtx.fillStyle =
      i % 2 === 0 ? "rgba(255, 255, 255, 0.72)" : palette.holo[i % palette.holo.length];
    offCtx.beginPath();
    offCtx.arc(sx, sy, sr, 0, Math.PI * 2);
    offCtx.fill();
  }

  offCtx.fillStyle = PAPER_ACCENT_YELLOW;
  offCtx.fillRect(0, height - BOTTOM_ACCENT_HEIGHT_PX, width, BOTTOM_ACCENT_HEIGHT_PX);

  offCtx.strokeStyle = BORDER_COLOR;
  offCtx.lineWidth = 1;
  offCtx.beginPath();
  offCtx.moveTo(SERRATION_WIDTH_PX, 0.5);
  offCtx.lineTo(width - notchRadius, 0.5);
  offCtx.moveTo(SERRATION_WIDTH_PX, height - 0.5);
  offCtx.lineTo(width - notchRadius, height - 0.5);
  offCtx.stroke();

  offCtx.strokeStyle = INNER_FRAME_COLOR;
  offCtx.beginPath();
  offCtx.moveTo(SERRATION_WIDTH_PX, innerInsetY + 0.5);
  offCtx.lineTo(width, innerInsetY + 0.5);
  offCtx.moveTo(SERRATION_WIDTH_PX, height - innerInsetY - 0.5);
  offCtx.lineTo(width, height - innerInsetY - 0.5);
  offCtx.stroke();

  // Continuous micro-perforation holes along the right tear edge.
  offCtx.fillStyle = PERFORATION_COLOR;
  const perfStartY = notchRadius + PERFORATION_MARGIN_PX;
  const perfEndY = height - notchRadius - PERFORATION_MARGIN_PX;
  for (let y = perfStartY; y <= perfEndY; y += PERFORATION_PITCH_PX) {
    offCtx.beginPath();
    offCtx.arc(width - PERFORATION_RADIUS_PX, y, PERFORATION_RADIUS_PX, 0, Math.PI * 2);
    offCtx.fill();
  }

  // Top-left supporter ticket number (#N).
  const numberFontPx = Math.max(10, Math.min(13.5, width * 0.15));
  const metaTopY = Math.max(7, height * 0.085);

  if (ticketNumber) {
    offCtx.textAlign = "left";
    offCtx.textBaseline = "top";
    offCtx.fillStyle = palette.accent;
    offCtx.font = `700 ${numberFontPx.toFixed(1)}px ${MONO_FONT_STACK}`;
    offCtx.fillText(ticketNumber, metaLeftX, metaTopY);
  }

  // Center edition index (01 / 02 / 03).
  const indexFontPx = Math.max(19, Math.min(28, height * 0.255));
  const indexCenterY = height * 0.48;
  const indexGrad = offCtx.createLinearGradient(
    contentCenterX - indexFontPx * 0.6,
    indexCenterY - indexFontPx * 0.5,
    contentCenterX + indexFontPx * 0.6,
    indexCenterY + indexFontPx * 0.5,
  );
  indexGrad.addColorStop(0.08, INK_COLOR);
  indexGrad.addColorStop(0.58, VIOLET_COLOR);
  indexGrad.addColorStop(1, LAVENDER_COLOR);

  offCtx.textAlign = "center";
  offCtx.textBaseline = "middle";
  offCtx.fillStyle = indexGrad;
  offCtx.font = `700 ${indexFontPx.toFixed(1)}px ${DISPLAY_FONT_STACK}`;
  offCtx.fillText(index, contentCenterX, indexCenterY);

  // Micro-barcode placed directly underneath the edition index.
  const barcodeWidth = Math.min(40, usableWidth * 0.52);
  const barcodeHeight = Math.max(5.5, Math.min(8, height * 0.072));
  const barcodeLeft = contentCenterX - barcodeWidth * 0.5;
  const barcodeTop = indexCenterY + indexFontPx * 0.48;
  const totalUnits = BARCODE_PATTERN.reduce((sum, unit) => sum + unit, 0);

  offCtx.fillStyle = BARCODE_COLOR;
  let barX = barcodeLeft;
  for (let i = 0; i < BARCODE_PATTERN.length; i += 1) {
    const barW = (BARCODE_PATTERN[i] / totalUnits) * barcodeWidth;
    if (i % 2 === 0) {
      offCtx.fillRect(barX, barcodeTop, barW, barcodeHeight);
    }
    barX += barW;
  }

  // User's local date stamped along the bottom edge of the stub.
  if (currentDate) {
    const dateFontPx = Math.max(6.5, Math.min(8.2, width * 0.09));
    const dateBottomY = height - innerInsetY - 4;
    offCtx.textAlign = "center";
    offCtx.textBaseline = "bottom";
    offCtx.fillStyle = DATE_TEXT_COLOR;
    offCtx.font = `500 ${dateFontPx.toFixed(1)}px ${MONO_FONT_STACK}`;
    offCtx.fillText(currentDate, contentCenterX, dateBottomY);
  }

  offCtx.restore();
}

/**
 * Renders the left ticket stub onto a high-DPI canvas with adaptive curved paper
 * peel deformation, pre-rendered crease shading, holographic shimmer, and a
 * zero-allocation static fast path.
 */
export function SponsorTicketStub({
  platformId,
  index,
  ticketNumber,
  isHovered,
  pointerXNormRef,
  requestRedrawRef,
  onPullChange,
}: SponsorTicketStubProps) {
  const stageRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 88, height: 110, dpr: MIN_DPR });
  const hoverStateRef = useRef({
    isHovered: false,
    hoverPeek: 0,
    targetHoverPeek: 0,
    rafId: null as number | null,
    pointerRafId: null as number | null,
  });
  const onPullChangeRef = useRef(onPullChange);

  useEffect(() => {
    onPullChangeRef.current = onPullChange;
  }, [onPullChange]);

  const renderStubFrame = useRef<() => void>(() => {});

  useEffect(() => {
    const textures = getStubStripTextures(platformId);

    renderStubFrame.current = () => {
      const canvas = canvasRef.current;
      const offscreen = offscreenRef.current;
      if (!canvas || !offscreen) return;

      let ctx = ctxRef.current;
      if (!ctx) {
        ctx = canvas.getContext("2d");
        ctxRef.current = ctx;
      }
      if (!ctx) return;

      const { width, height, dpr } = sizeRef.current;
      const reducedMotion = prefersReducedMotion();
      const { hoverPeek } = hoverStateRef.current;

      const effectiveProgress = reducedMotion
        ? 0
        : Math.min(1, Math.max(0, hoverPeek * HOVER_PEEK_RATIO));

      const pullForce =
        effectiveProgress <= STATIC_PROGRESS_EPSILON ? 0 : Math.sin(effectiveProgress * Math.PI);
      onPullChangeRef.current?.(
        pullForce * MAIN_PULL_X_PX,
        pullForce * MAIN_PULL_Y_PX,
        pullForce * MAIN_PULL_ROT_DEG,
      );

      drawStubFrame({
        ctx,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        offscreen,
        width,
        height,
        dpr,
        effectiveProgress,
        pointerXNorm: pointerXNormRef.current ?? 0.5,
        textures,
      });
    };

    if (requestRedrawRef) {
      requestRedrawRef.current = () => {
        const state = hoverStateRef.current;
        if (
          state.rafId !== null ||
          state.pointerRafId !== null ||
          state.hoverPeek <= STATIC_PROGRESS_EPSILON ||
          prefersReducedMotion()
        ) {
          return;
        }
        state.pointerRafId = requestAnimationFrame(() => {
          state.pointerRafId = null;
          if (state.rafId === null) {
            renderStubFrame.current();
          }
        });
      };
    }

    return () => {
      if (requestRedrawRef) {
        requestRedrawRef.current = null;
      }
    };
  }, [platformId, pointerXNormRef, requestRedrawRef]);

  // Size canvases responsively and rebuild offscreen stub texture when dimensions or copy change.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    ctxRef.current = canvas.getContext("2d");

    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement("canvas");
    }
    const offscreen = offscreenRef.current;
    const offCtx = offscreen.getContext("2d");
    if (!offCtx) return;

    const syncSizeAndPaint = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || 88));
      const height = Math.max(1, Math.round(rect.height || 110));
      const dpr = Math.max(MIN_DPR, window.devicePixelRatio || 1);

      sizeRef.current = { width, height, dpr };

      const canvasCssW = width + PAD_LEFT_PX + PAD_RIGHT_PX;
      const canvasCssH = height + PAD_TOP_PX + PAD_BOTTOM_PX;
      canvas.style.width = `${canvasCssW}px`;
      canvas.style.height = `${canvasCssH}px`;
      canvas.width = Math.round(canvasCssW * dpr);
      canvas.height = Math.round(canvasCssH * dpr);

      offscreen.width = Math.round(width * dpr);
      offscreen.height = Math.round(height * dpr);

      buildOffscreenStub(
        offCtx,
        dpr,
        width,
        height,
        platformId,
        index,
        ticketNumber,
        formatLocalTicketDate(),
      );
      renderStubFrame.current();
    };

    syncSizeAndPaint();

    const observer = new ResizeObserver(syncSizeAndPaint);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [platformId, index, ticketNumber]);

  // Drive the one-shot elastic hover/focus peel transition and stop rAF once settled.
  useEffect(() => {
    const state = hoverStateRef.current;
    const reducedMotion = prefersReducedMotion();
    state.isHovered = isHovered;
    state.targetHoverPeek = isHovered && !reducedMotion ? 1 : 0;

    if (reducedMotion) {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      if (state.pointerRafId !== null) {
        cancelAnimationFrame(state.pointerRafId);
        state.pointerRafId = null;
      }
      state.hoverPeek = 0;
      renderStubFrame.current();
      return;
    }

    if (state.pointerRafId !== null) {
      cancelAnimationFrame(state.pointerRafId);
      state.pointerRafId = null;
    }

    if (state.rafId !== null) return;

    let lastFrameTime: number | null = null;
    const step = (now: number) => {
      if (prefersReducedMotion()) {
        state.hoverPeek = 0;
        renderStubFrame.current();
        state.rafId = null;
        return;
      }

      const deltaMs =
        lastFrameTime === null
          ? REFERENCE_FRAME_MS
          : Math.max(0, Math.min(MAX_FRAME_DELTA_MS, now - lastFrameTime));
      lastFrameTime = now;
      const lerpAlpha = 1 - Math.pow(1 - HOVER_LERP_FACTOR, deltaMs / REFERENCE_FRAME_MS);

      state.hoverPeek += (state.targetHoverPeek - state.hoverPeek) * lerpAlpha;
      const settled = Math.abs(state.targetHoverPeek - state.hoverPeek) < HOVER_SETTLE_EPSILON;
      if (settled) {
        state.hoverPeek = state.targetHoverPeek;
      }

      renderStubFrame.current();

      if (settled) {
        state.rafId = null;
      } else {
        state.rafId = requestAnimationFrame(step);
      }
    };

    state.rafId = requestAnimationFrame(step);
  }, [isHovered]);

  useEffect(() => {
    const state = hoverStateRef.current;
    return () => {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      if (state.pointerRafId !== null) {
        cancelAnimationFrame(state.pointerRafId);
        state.pointerRafId = null;
      }
    };
  }, []);

  return (
    <span ref={stageRef} className={styles.ticketStubStage} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.ticketStubCanvas} />
    </span>
  );
}
