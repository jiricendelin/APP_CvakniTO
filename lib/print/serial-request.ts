"use client";

import { isAndroidDevice } from "./browser-print";

/** Standardní Bluetooth Serial Port Profile (SPP). */
export const BLUETOOTH_SPP_SERVICE_CLASS_ID =
  "00001101-0000-1000-8000-00805f9b34fb";

/**
 * Výběr BT serial portu. Na Androidu jen `filters` často vyhodí „žádná kompatibilní zařízení“
 * i u spárované RPP02N — používáme `allowedBluetoothServiceClassIds` bez filtru.
 */
export async function requestBluetoothSerialPort(): Promise<SerialPort> {
  if (!navigator.serial) {
    throw new Error("Web Serial není k dispozici.");
  }
  if (isAndroidDevice()) {
    return navigator.serial.requestPort({
      allowedBluetoothServiceClassIds: [BLUETOOTH_SPP_SERVICE_CLASS_ID],
    });
  }
  return navigator.serial.requestPort({
    filters: [{ bluetoothServiceClassId: BLUETOOTH_SPP_SERVICE_CLASS_ID }],
  });
}

/** Nejužší výběr — vše, co Chrome uzná jako serial (BT SPP + dříve povolené porty). */
export async function requestAnySerialPort(): Promise<SerialPort> {
  if (!navigator.serial) {
    throw new Error("Web Serial není k dispozici.");
  }
  return navigator.serial.requestPort();
}