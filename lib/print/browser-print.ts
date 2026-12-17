"use client";

export function isAndroidDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

/** Opera na Androidu Web Serial přes Bluetooth prakticky nemá (na rozdíl od Chrome). */
export function isOperaOnAndroid(): boolean {
  if (!isAndroidDevice()) return false;
  const ua = navigator.userAgent;
  return /OPR\//i.test(ua) || /Opera/i.test(ua);
}

export function isChromeOnAndroid(): boolean {
  if (!isAndroidDevice()) return false;
  const ua = navigator.userAgent;
  return /Chrome\//i.test(ua) && !/OPR\//i.test(ua) && !/EdgA\//i.test(ua);
}