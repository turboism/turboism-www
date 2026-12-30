import type { SponsorPlatformId } from "./sponsor-copy";
import {
  PAD_BOTTOM_PX,
  PAD_LEFT_PX,
  PAD_RIGHT_PX,
  PAD_TOP_PX,
} from "./sponsor-ticket-stub-renderer";

export const MIN_STUB_DPR = 2;

export interface TicketStubCopy {
  readonly platformId: SponsorPlatformId;
  readonly index: string;
  readonly ticketNumber: string;
}

export interface TicketStubSize {
  width: number;
  height: number;
  dpr: number;
}

export type PaintOffscreenStubFn = (
  offCtx: CanvasRenderingContext2D,
  dpr: number,
  width: number,
  height: number,
  platformId: SponsorPlatformId,
  index: string,
  ticketNumber: string,
  currentDate: string,
) => void;

export interface TicketStubCanvasController {
  readonly mount: () => void;
  readonly updateCopy: (nextCopy: TicketStubCopy) => void;
  readonly disconnect: () => void;
}

export interface TicketStubCanvasLike {
  width: number;
  height: number;
  style: Pick<CSSStyleDeclaration, "width" | "height">;
  getContext(contextId: "2d"): CanvasRenderingContext2D | null;
}

export interface TicketStubOffscreenCanvasLike {
  width: number;
  height: number;
  getContext(contextId: "2d"): CanvasRenderingContext2D | null;
}

/**
 * Decouples ResizeObserver lifecycle and high-DPI canvas buffer allocation from
 * ticket copy updates (`ticketNumber`, `index`, `platformId`) so copy changes
 * only repaint the existing offscreen buffer without recreating observers or
 * reallocating pixel buffers.
 */
export function createTicketStubCanvasController({
  stage,
  canvas,
  offscreen,
  sizeRef,
  ctxRef,
  initialCopy,
  onRender,
  paintOffscreen,
  getCurrentDate,
  getDevicePixelRatio = () => window.devicePixelRatio || 1,
  ResizeObserverCtor = ResizeObserver,
}: {
  stage: Pick<HTMLElement, "getBoundingClientRect">;
  canvas: TicketStubCanvasLike;
  offscreen: TicketStubOffscreenCanvasLike;
  sizeRef: { current: TicketStubSize };
  ctxRef: { current: CanvasRenderingContext2D | null };
  initialCopy: TicketStubCopy;
  onRender: () => void;
  paintOffscreen: PaintOffscreenStubFn;
  getCurrentDate: () => string;
  getDevicePixelRatio?: () => number;
  ResizeObserverCtor?: typeof ResizeObserver;
}): TicketStubCanvasController {
  ctxRef.current = canvas.getContext("2d");
  const offCtx = offscreen.getContext("2d");

  let measured = false;
  let currentCopy: TicketStubCopy = { ...initialCopy };
  let observer: ResizeObserver | null = null;

  const paintCurrentCopy = () => {
    if (!measured || !offCtx) return;
    const { width, height, dpr } = sizeRef.current;
    paintOffscreen(
      offCtx,
      dpr,
      width,
      height,
      currentCopy.platformId,
      currentCopy.index,
      currentCopy.ticketNumber,
      getCurrentDate(),
    );
    onRender();
  };

  const syncSizeAndPaint = () => {
    if (!offCtx) return;
    const rect = stage.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || 88));
    const height = Math.max(1, Math.round(rect.height || 110));
    const dpr = Math.max(MIN_STUB_DPR, getDevicePixelRatio());

    const prev = sizeRef.current;
    if (measured && prev.width === width && prev.height === height && prev.dpr === dpr) {
      return;
    }

    sizeRef.current = { width, height, dpr };
    measured = true;

    const canvasCssW = width + PAD_LEFT_PX + PAD_RIGHT_PX;
    const canvasCssH = height + PAD_TOP_PX + PAD_BOTTOM_PX;
    canvas.style.width = `${canvasCssW}px`;
    canvas.style.height = `${canvasCssH}px`;
    canvas.width = Math.round(canvasCssW * dpr);
    canvas.height = Math.round(canvasCssH * dpr);

    offscreen.width = Math.round(width * dpr);
    offscreen.height = Math.round(height * dpr);

    paintCurrentCopy();
  };

  return {
    mount() {
      syncSizeAndPaint();
      observer = new ResizeObserverCtor(syncSizeAndPaint);
      observer.observe(stage as Element);
    },
    updateCopy(nextCopy: TicketStubCopy) {
      if (
        nextCopy.platformId === currentCopy.platformId &&
        nextCopy.index === currentCopy.index &&
        nextCopy.ticketNumber === currentCopy.ticketNumber
      ) {
        return;
      }
      currentCopy = { ...nextCopy };
      paintCurrentCopy();
    },
    disconnect() {
      observer?.disconnect();
      observer = null;
    },
  };
}
