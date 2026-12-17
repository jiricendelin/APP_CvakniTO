"use client";

import { isAndroidDevice } from "./browser-print";

/** Bluetooth Classic (SPP) na Androidu — stejná cesta jako spousta pokladen přes RawBT. */
const RAWBT_PACKAGE = "ru.a402d.rawbtprinter";

export { isAndroidDevice };

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/** Otevře RawBT s ESC/POS daty (vyžaduje klepnutí uživatele). */
export function sendEscPosViaRawBt(bytes: Uint8Array): void {
  const b64 = bytesToBase64(bytes);
  const direct = `rawbt:base64,${b64}`;
  try {
    window.location.href = direct;
  } catch {
    const intent =
      `intent:${encodeURIComponent(direct)}#Intent;scheme=rawbt;package=${RAWBT_PACKAGE};end;`;
    window.location.assign(intent);
  }
}