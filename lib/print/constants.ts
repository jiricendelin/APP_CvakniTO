export const TEST_SENTENCE = "Příliš žluťoučký kůň úpěl ďábelské ódy";

/** Ukázkový SPAYD pro spike tisku (/dev/print). */
export const TEST_QR_PAYLOAD =
  "SPD*1.0*ACC:CZ5855000000001265098001*AM:1.00*CC:CZK*X-VS:999999*MSG:Tiskovy test";

export const RASTER_WIDTH_PX = 384;

/** 58 mm termo, typicky 203 dpi (≈8 bodů na mm) — pro posun papíru v mm. */
export const THERMAL_DOTS_PER_MM = 8;

/** Odhad řádků feedu u ~4 mm meziřádkového posunu. */
export function thermalMmToApproxLines(mm: number): number {
  if (mm <= 0) return 0;
  return Math.max(1, Math.round(mm / 4));
}
