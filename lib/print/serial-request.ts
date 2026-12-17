"use client";

/** Standardní Bluetooth Serial Port Profile (SPP). */
export const BLUETOOTH_SPP_SERVICE_CLASS_ID =
  "00001101-0000-1000-8000-00805f9b34fb";

export async function requestBluetoothSerialPort(): Promise<SerialPort> {
  if (!navigator.serial) {
    throw new Error("Web Serial není k dispozici.");
  }
  return navigator.serial.requestPort({
    filters: [{ bluetoothServiceClassId: BLUETOOTH_SPP_SERVICE_CLASS_ID }],
  });
}