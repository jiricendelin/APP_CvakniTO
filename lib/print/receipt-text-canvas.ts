import { RASTER_WIDTH_PX } from "./constants";
import type { ReceiptFontSizePx } from "./printer-prefs";

function wrapPhysicalLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  maxWidth: number
): string[] {
  if (line.length === 0) return [""];
  if (ctx.measureText(line).width <= maxWidth) return [line];

  const out: string[] = [];
  let rest = line;
  while (rest.length > 0) {
    let low = 1;
    let high = rest.length;
    let fit = 1;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const chunk = rest.slice(0, mid);
      if (ctx.measureText(chunk).width <= maxWidth) {
        fit = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    if (fit < 1) fit = 1;
    out.push(rest.slice(0, fit));
    rest = rest.slice(fit);
  }
  return out;
}

/** Rastr účtenky — monospace, zachová řádky ze šablony. */
export function renderReceiptTextToCanvas(
  text: string,
  widthPx = RASTER_WIDTH_PX,
  fontSize: ReceiptFontSizePx = 32
): HTMLCanvasElement {
  const padding = 6;
  const lineHeight = Math.ceil(fontSize * 1.3);
  const font = `600 ${fontSize}px ui-monospace, monospace`;

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  if (!mctx) throw new Error("Canvas 2D není k dispozici.");
  mctx.font = font;
  const maxWidth = widthPx - padding * 2;

  const lines: string[] = [];
  for (const rawLine of text.split("\n")) {
    lines.push(...wrapPhysicalLine(mctx, rawLine, maxWidth));
  }

  canvas.height = padding * 2 + lines.length * lineHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D není k dispozici.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  ctx.font = font;
  ctx.textBaseline = "top";

  lines.forEach((line, idx) => {
    ctx.fillText(line, padding, padding + idx * lineHeight);
  });

  return canvas;
}