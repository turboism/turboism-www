import type { SponsorPlatformId } from "./sponsor-copy";

export const PAD_LEFT_PX = 48;
export const PAD_TOP_PX = 32;
export const PAD_RIGHT_PX = 24;
export const PAD_BOTTOM_PX = 40;

export const MIN_SAMPLE_ROWS = 32;
export const MAX_SAMPLE_ROWS = 40;
export const TARGET_SLICE_HEIGHT_PX = 3.5;
export const STATIC_PROGRESS_EPSILON = 0.001;
const HOLO_PROGRESS_THRESHOLD = 0.01;
const CREASE_ALPHA_THRESHOLD = 0.005;
const TEXTURE_STRIP_WIDTH = 256;
const ROW_OVERLAP_PX = 1.4;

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

export interface PlatformPalette {
  readonly holo: readonly [string, string, string];
  readonly accent: string;
}

export const PLATFORM_PALETTES: Record<SponsorPlatformId, PlatformPalette> = {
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

export interface StubStripTextures {
  readonly holo: HTMLCanvasElement;
  readonly creaseLight: HTMLCanvasElement;
  readonly creaseShadow: HTMLCanvasElement;
}

export interface DrawStubFrameParams {
  readonly ctx: CanvasRenderingContext2D;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly offscreen: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
  readonly effectiveProgress: number;
  readonly pointerXNorm: number;
  readonly textures: StubStripTextures | null;
}

let cachedCreaseLightStrip: HTMLCanvasElement | null = null;
let cachedCreaseShadowStrip: HTMLCanvasElement | null = null;
const cachedPlatformTextures: Partial<Record<SponsorPlatformId, StubStripTextures>> = {};

function createGradientStrip(
  stops: ReadonlyArray<readonly [number, string]>,
  createCanvas?: () => HTMLCanvasElement,
): HTMLCanvasElement | null {
  const factory =
    createCanvas ??
    (typeof document !== "undefined" ? () => document.createElement("canvas") : null);
  if (!factory) {
    return null;
  }
  const strip = factory();
  strip.width = TEXTURE_STRIP_WIDTH;
  strip.height = 1;
  const ctx = strip.getContext("2d");
  if (!ctx) {
    return null;
  }
  const grad = ctx.createLinearGradient(0, 0, TEXTURE_STRIP_WIDTH, 0);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TEXTURE_STRIP_WIDTH, 1);
  return strip;
}

/**
 * Returns pre-rendered 1px-tall offscreen gradient textures for holographic
 * shimmer and crease shading, cached per platform to avoid per-frame allocations.
 */
export function getStubStripTextures(
  platformId: SponsorPlatformId,
  createCanvas?: () => HTMLCanvasElement,
): StubStripTextures | null {
  const existing = cachedPlatformTextures[platformId];
  if (existing) {
    return existing;
  }
  if (!cachedCreaseLightStrip) {
    cachedCreaseLightStrip = createGradientStrip(
      [
        [0, "rgba(255, 255, 255, 0.55)"],
        [0.45, "rgba(255, 255, 255, 0)"],
        [1, "rgba(255, 255, 255, 1)"],
      ],
      createCanvas,
    );
  }
  if (!cachedCreaseShadowStrip) {
    cachedCreaseShadowStrip = createGradientStrip(
      [
        [0, "rgba(48, 41, 75, 0)"],
        [0.45, "rgba(48, 41, 75, 1)"],
        [1, "rgba(48, 41, 75, 0)"],
      ],
      createCanvas,
    );
  }
  const palette = PLATFORM_PALETTES[platformId];
  const holo = createGradientStrip(
    [
      [0, "rgba(255, 255, 255, 0)"],
      [0.28, palette.holo[0]],
      [0.5, palette.holo[1]],
      [0.72, palette.holo[2]],
      [1, "rgba(255, 255, 255, 0)"],
    ],
    createCanvas,
  );
  if (!holo || !cachedCreaseLightStrip || !cachedCreaseShadowStrip) {
    return null;
  }
  const textures: StubStripTextures = {
    holo,
    creaseLight: cachedCreaseLightStrip,
    creaseShadow: cachedCreaseShadowStrip,
  };
  cachedPlatformTextures[platformId] = textures;
  return textures;
}

/**
 * Clears cached pre-rendered gradient strips (intended for unit tests).
 */
export function resetStubStripTexturesCache(): void {
  cachedCreaseLightStrip = null;
  cachedCreaseShadowStrip = null;
  delete cachedPlatformTextures.afdian;
  delete cachedPlatformTextures.kofi;
  delete cachedPlatformTextures.unifans;
}

/**
 * Computes an adaptive slice count clamped to [32, 40] based on stub height.
 */
export function getSampleRows(height: number): number {
  return Math.max(
    MIN_SAMPLE_ROWS,
    Math.min(MAX_SAMPLE_ROWS, Math.round(height / TARGET_SLICE_HEIGHT_PX)),
  );
}

function drawHoloOverlay(
  ctx: CanvasRenderingContext2D,
  holoStrip: HTMLCanvasElement,
  stubWidth: number,
  destX: number,
  destY: number,
  drawW: number,
  drawH: number,
  pointerXNorm: number,
  bendAngleDeg: number,
): void {
  const holoShift = (pointerXNorm * 0.65 + (bendAngleDeg / MAX_BEND_DEG) * 0.55) * stubWidth;
  const shiftPad = holoShift * 0.35;
  const gradSpan = drawW + shiftPad * 2;
  if (gradSpan <= 0 || drawW <= 0 || drawH <= 0) {
    return;
  }
  const uStart = Math.max(0, Math.min(1, shiftPad / gradSpan));
  const uEnd = Math.max(uStart, Math.min(1, (drawW + shiftPad) / gradSpan));
  const srcW = (uEnd - uStart) * holoStrip.width;
  if (srcW <= 0) {
    return;
  }
  ctx.drawImage(
    holoStrip,
    uStart * holoStrip.width,
    0,
    srcW,
    holoStrip.height,
    destX,
    destY,
    drawW,
    drawH,
  );
}

/**
 * Renders one frame of the ticket stub onto the target 2D context using a
 * single-blit static fast path, merged flat bottom region, and pre-rendered
 * holographic/crease strips with zero per-frame gradient allocations.
 */
export function drawStubFrame({
  ctx,
  canvasWidth,
  canvasHeight,
  offscreen,
  width,
  height,
  dpr,
  effectiveProgress,
  pointerXNorm,
  textures,
}: DrawStubFrameParams): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvasWidth / dpr, canvasHeight / dpr);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (effectiveProgress <= STATIC_PROGRESS_EPSILON) {
    ctx.drawImage(
      offscreen,
      0,
      0,
      offscreen.width,
      offscreen.height,
      PAD_LEFT_PX,
      PAD_TOP_PX,
      width,
      height,
    );
    return;
  }

  const sampleRows = getSampleRows(height);
  const rowH = height / sampleRows;
  const srcRowH = offscreen.height / sampleRows;
  const rowDenom = sampleRows - 1;
  const showHolo = effectiveProgress > HOLO_PROGRESS_THRESHOLD && textures !== null;

  ctx.save();
  ctx.translate(PAD_LEFT_PX, PAD_TOP_PX);

  for (let i = 0; i < sampleRows; i += 1) {
    const normY = i / rowDenom;
    const y0 = i * rowH;
    const diff = effectiveProgress - normY;

    // Merge the entire unaffected flat bottom region into a single draw pass.
    if (diff <= 0 && 1 + diff * TENSION_FALLOFF <= 0) {
      const flatH = height - y0;
      const flatSrcY = i * srcRowH;
      const flatSrcH = offscreen.height - flatSrcY;
      if (flatH > 0 && flatSrcH > 0) {
        ctx.drawImage(offscreen, 0, flatSrcY, offscreen.width, flatSrcH, 0, y0, width, flatH);
        if (showHolo && textures) {
          drawHoloOverlay(ctx, textures.holo, width, 0, y0, width, flatH, pointerXNorm, 0);
        }
      }
      break;
    }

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
    } else {
      const near = 1 + diff * TENSION_FALLOFF;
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
    if (showHolo && textures) {
      drawHoloOverlay(
        ctx,
        textures.holo,
        width,
        -drawW,
        0,
        drawW,
        drawH,
        pointerXNorm,
        bendAngleDeg,
      );
    }

    // Dynamic normal-based crease highlight and fold shadow via pre-rendered strips.
    if (textures) {
      if (lightAlpha > CREASE_ALPHA_THRESHOLD) {
        ctx.globalAlpha = lightAlpha;
        ctx.drawImage(
          textures.creaseLight,
          0,
          0,
          textures.creaseLight.width,
          textures.creaseLight.height,
          -drawW,
          0,
          drawW,
          drawH,
        );
      }
      if (shadowAlpha > CREASE_ALPHA_THRESHOLD) {
        ctx.globalAlpha = shadowAlpha;
        ctx.drawImage(
          textures.creaseShadow,
          0,
          0,
          textures.creaseShadow.width,
          textures.creaseShadow.height,
          -drawW,
          0,
          drawW,
          drawH,
        );
      }
    }

    ctx.restore();
  }

  ctx.restore();
}
