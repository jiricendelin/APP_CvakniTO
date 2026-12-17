import { RASTER_WIDTH_PX, TEST_SENTENCE } from "./constants";
import {
  bitmapFromCanvas,
  concatBytes,
  escposFeed,
  escposInit,
  escposRaster,
  renderTextToCanvas,
} from "./escpos";
import { loadPrinterPrefs } from "./printer-prefs";

/** Krátký test včetně diakritiky (text jako rastr, ne code page). */
export function buildTestPrintJob(): Uint8Array {
  const { receiptFontSizePx } = loadPrinterPrefs();
  const canvas = renderTextToCanvas(
    `CvakniTO — test\n${TEST_SENTENCE}`,
    RASTER_WIDTH_PX,
    receiptFontSizePx
  );
  const raster = bitmapFromCanvas(canvas);
  return concatBytes(
    escposInit(),
    escposRaster(raster.bitmap, raster.width, raster.height),
    escposFeed(4)
  );
}