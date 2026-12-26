"use client";

import { useEffect, useRef, type RefObject } from "react";
import { formatLocalTicketDate } from "@/lib/contributors";
import type { SponsorPlatformId } from "./sponsor-copy";
import styles from "./sponsor-page.module.css";

const MIN_DPR = 2;
const SAMPLE_ROWS = 96;
const ROW_OVERLAP_PX = 1.4;
const PAD_LEFT_PX = 48;
const PAD_TOP_PX = 32;
const PAD_RIGHT_PX = 24;
const PAD_BOTTOM_PX = 40;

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
const BREATH_FREQUENCY = 0.0042;
const BREATH_AMPLITUDE = 0.022;

const CURL_SMOOTHSTEP_SCALE = 3;
const CURL_SMOOTHSTEP_FACTOR = 2;
const DEEP_CURL_EXPONENT = 1.55;
const MAX_BEND_DEG = 64;
const MIN_SCALE_X = 0.56;
const CURL_OFFSET_X_PX = 28;
const DEEP_CURL_OFFSET_X_PX = 16;
const CURL_OFFSET_Y_PX = 14;
const DEEP_CURL_OFFSET_Y_PX = 10;
const SKEW_Y_FACTOR = 0.16;
const NORMAL_CURVE_FREQ = 1.15;
const LIGHT_ALPHA_MAX = 0.24;
const SHADOW_ALPHA_EXP = 1.25;
const SHADOW_ALPHA_MAX = 0.22;
const TENSION_FALLOFF = 4.2;
const TENSION_OFFSET_X_PX = 1.6;
const TENSION_SHADOW_ALPHA = 0.08;

const MAIN_PULL_X_PX = 2.4;
const MAIN_PULL_Y_PX = 1.4;
const MAIN_PULL_ROT_DEG = 0.45;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const PAPER_BASE_COLOR = "#fbf9f4";
const PAPER_TOP_TINT = "rgba(255, 255, 255, 0.56)";
const PAPER_BOTTOM_TINT = "rgba(241, 238, 249, 0.44)";
const PAPER_ACCENT_YELLOW = "#eee8aa";
const INK_COLOR = "#30294b";
const VIOLET_COLOR = "#6a5acd";
const LAVENDER_COLOR = "#9c86d8";
const BORDER_COLOR = "rgba(106, 90, 205, 0.24)";
const INNER_FRAME_COLOR = "rgba(106, 90, 205, 0.14)";
const PERFORATION_COLOR = "rgba(106, 90, 205, 0.5)";
const PAPER_LINE_COLOR = "rgba(48, 41, 75, 0.024)";
const DATE_TEXT_COLOR = "rgba(48, 41, 75, 0.62)";
const BARCODE_COLOR = "rgba(48, 41, 75, 0.56)";

const DISPLAY_FONT_STACK =
  "'Iowan Old Style', 'Palatino Linotype', Georgia, 'Songti SC', 'Noto Serif CJK SC', serif";
const MONO_FONT_STACK =
  "ui-monospace, 'SFMono-Regular', 'Cascadia Mono', 'JetBrains Mono', Consolas, monospace";

const BARCODE_PATTERN = [2, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 2, 1, 3, 1, 1, 2, 2, 3, 1, 2] as const;

interface PlatformPalette {
  readonly holo: readonly [string, string, string];
  readonly accent: string;
}

const PLATFORM_PALETTES: Record<SponsorPlatformId, PlatformPalette> = {
  afdian: {
    holo: ["rgba(106, 90, 205, 0.1)", "rgba(255, 255, 255, 0.22)", "rgba(130, 212, 255, 0.12)"],
    accent: "#6a5acd",
  },
  kofi: {
    holo: ["rgba(146, 130, 238, 0.1)", "rgba(255, 255, 255, 0.22)", "rgba(244, 172, 224, 0.12)"],
    accent: "#d4883a",
  },
  unifans: {
    holo: ["rgba(82, 111, 212, 0.1)", "rgba(255, 255, 255, 0.22)", "rgba(103, 232, 249, 0.12)"],
    accent: "#526fd4",
  },
};

export interface SponsorTicketStubProps {
  readonly platformId: SponsorPlatformId;
  readonly index: string;
  readonly ticketNumber: string;
  readonly isHovered: boolean;
  readonly pointerXNormRef: RefObject<number>;
  readonly onPullChange?: (pullX: number, pullY: number, pullRot: number) => void;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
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
 * Renders the left ticket stub onto a high-DPI canvas with 96-row curved paper
 * peel deformation, dynamic crease shading, holographic shimmer, and tear-front glow.
 */
export function SponsorTicketStub({
  platformId,
  index,
  ticketNumber,
  isHovered,
  pointerXNormRef,
  onPullChange,
}: SponsorTicketStubProps) {
  const stageRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 88, height: 110, dpr: MIN_DPR });
  const hoverStateRef = useRef({
    isHovered: false,
    hoverPeek: 0,
    targetHoverPeek: 0,
    rafId: null as number | null,
  });
  const onPullChangeRef = useRef(onPullChange);

  useEffect(() => {
    onPullChangeRef.current = onPullChange;
  }, [onPullChange]);

  const renderStubFrame = useRef<(now: number) => void>(() => {});

  useEffect(() => {
    renderStubFrame.current = (now: number) => {
      const canvas = canvasRef.current;
      const offscreen = offscreenRef.current;
      if (!canvas || !offscreen) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height, dpr } = sizeRef.current;
      const palette = PLATFORM_PALETTES[platformId];
      const reducedMotion = prefersReducedMotion();
      const { isHovered: hovering, hoverPeek } = hoverStateRef.current;

      const breath =
        hovering && !reducedMotion ? Math.sin(now * BREATH_FREQUENCY) * BREATH_AMPLITUDE : 0;
      const effectiveProgress = reducedMotion
        ? 0
        : Math.min(1, Math.max(0, hoverPeek * HOVER_PEEK_RATIO + breath));

      const pullForce = Math.sin(effectiveProgress * Math.PI);
      onPullChangeRef.current?.(
        pullForce * MAIN_PULL_X_PX,
        pullForce * MAIN_PULL_Y_PX,
        pullForce * MAIN_PULL_ROT_DEG,
      );

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const rowH = height / SAMPLE_ROWS;
      const srcRowH = offscreen.height / SAMPLE_ROWS;
      const pointerXNorm = pointerXNormRef.current ?? 0.5;

      ctx.save();
      ctx.translate(PAD_LEFT_PX, PAD_TOP_PX);

      for (let i = 0; i < SAMPLE_ROWS; i += 1) {
        const normY = i / (SAMPLE_ROWS - 1);
        const y0 = i * rowH;
        const diff = effectiveProgress - normY;

        let offsetX = 0;
        let offsetY = 0;
        let scaleX = 1;
        let skewY = 0;
        let lightAlpha = 0;
        let shadowAlpha = 0;
        let bendAngleDeg = 0;

        if (diff > 0) {
          const u = Math.min(1, diff);
          const curl = u * u * (CURL_SMOOTHSTEP_SCALE - CURL_SMOOTHSTEP_FACTOR * u);
          const deepCurl = Math.pow(u, DEEP_CURL_EXPONENT);

          bendAngleDeg = deepCurl * MAX_BEND_DEG;
          scaleX = Math.max(MIN_SCALE_X, Math.cos((bendAngleDeg * Math.PI) / 180));
          offsetX = -(curl * CURL_OFFSET_X_PX + deepCurl * DEEP_CURL_OFFSET_X_PX);
          offsetY = curl * CURL_OFFSET_Y_PX + deepCurl * DEEP_CURL_OFFSET_Y_PX;
          skewY = deepCurl * SKEW_Y_FACTOR;

          const normalCurve = Math.sin(u * Math.PI * NORMAL_CURVE_FREQ);
          lightAlpha = Math.max(0, normalCurve) * LIGHT_ALPHA_MAX;
          shadowAlpha = Math.pow(u, SHADOW_ALPHA_EXP) * SHADOW_ALPHA_MAX;
        } else if (effectiveProgress > 0) {
          const near = Math.max(0, 1 + diff * TENSION_FALLOFF);
          offsetX = -(near * effectiveProgress * TENSION_OFFSET_X_PX);
          shadowAlpha = near * effectiveProgress * TENSION_SHADOW_ALPHA;
        }

        const drawW = width * scaleX;
        const remainingH = height - y0;
        const drawH = Math.min(rowH + ROW_OVERLAP_PX, remainingH);
        const srcH = Math.min(srcRowH + ROW_OVERLAP_PX * dpr, offscreen.height - i * srcRowH);

        ctx.save();
        // Anchor each strip to its right (tear-seam) edge so leftward peel opens cleanly from the seam.
        ctx.translate(width + offsetX, y0 + offsetY);
        if (skewY !== 0) {
          ctx.transform(1, -skewY, 0, 1, 0, 0);
        }

        ctx.drawImage(offscreen, 0, i * srcRowH, offscreen.width, srcH, -drawW, 0, drawW, drawH);

        // Pointer-tracked holographic iridescent shimmer across the curving stub.
        if (effectiveProgress > 0.01) {
          const holoShift = (pointerXNorm * 0.65 + (bendAngleDeg / MAX_BEND_DEG) * 0.55) * width;
          const holoGrad = ctx.createLinearGradient(
            -drawW - holoShift * 0.35,
            0,
            holoShift * 0.35,
            0,
          );
          holoGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
          holoGrad.addColorStop(0.28, palette.holo[0]);
          holoGrad.addColorStop(0.5, palette.holo[1]);
          holoGrad.addColorStop(0.72, palette.holo[2]);
          holoGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = holoGrad;
          ctx.fillRect(-drawW, 0, drawW, drawH);
        }

        // Dynamic normal-based crease highlight and fold shadow.
        if (lightAlpha > 0.005 || shadowAlpha > 0.005) {
          const creaseGrad = ctx.createLinearGradient(-drawW, 0, 0, 0);
          creaseGrad.addColorStop(0, `rgba(255, 255, 255, ${(lightAlpha * 0.55).toFixed(3)})`);
          creaseGrad.addColorStop(0.45, `rgba(48, 41, 75, ${shadowAlpha.toFixed(3)})`);
          creaseGrad.addColorStop(1, `rgba(255, 255, 255, ${lightAlpha.toFixed(3)})`);
          ctx.fillStyle = creaseGrad;
          ctx.fillRect(-drawW, 0, drawW, drawH);
        }

        ctx.restore();
      }

      ctx.restore();
    };
  }, [platformId, pointerXNormRef]);

  // Size canvases responsively and rebuild offscreen stub texture when dimensions or copy change.
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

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
      renderStubFrame.current(performance.now());
    };

    syncSizeAndPaint();

    const observer = new ResizeObserver(syncSizeAndPaint);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [platformId, index, ticketNumber]);

  // Drive the elastic hover pre-tear and breathing loop.
  useEffect(() => {
    const state = hoverStateRef.current;
    state.isHovered = isHovered;
    state.targetHoverPeek = isHovered && !prefersReducedMotion() ? 1 : 0;

    if (prefersReducedMotion()) {
      state.hoverPeek = 0;
      renderStubFrame.current(performance.now());
      return;
    }

    if (state.rafId !== null) return;

    const step = (now: number) => {
      state.hoverPeek += (state.targetHoverPeek - state.hoverPeek) * HOVER_LERP_FACTOR;
      if (
        Math.abs(state.targetHoverPeek - state.hoverPeek) < HOVER_SETTLE_EPSILON &&
        state.targetHoverPeek === 0
      ) {
        state.hoverPeek = 0;
      }

      renderStubFrame.current(now);

      if (state.hoverPeek > HOVER_SETTLE_EPSILON || state.isHovered) {
        state.rafId = requestAnimationFrame(step);
      } else {
        state.rafId = null;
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
    };
  }, []);

  return (
    <span ref={stageRef} className={styles.ticketStubStage} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.ticketStubCanvas} />
    </span>
  );
}
