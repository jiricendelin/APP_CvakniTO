export async function openSerialPort(
  port: SerialPort,
  baudRate: number,
  flowControl: "none" | "hardware" = "hardware"
): Promise<void> {
  if (port.readable !== null || port.writable !== null) {
    await port.close().catch(() => undefined);
  }
  await port.open({ baudRate, flowControl });
}

export async function writeToSerialPort(
  port: SerialPort,
  data: Uint8Array
): Promise<void> {
  if (!port.writable) {
    throw new Error("Port není otevřený pro zápis.");
  }
  const writer = port.writable.getWriter();
  const chunkSize = 256;
  try {
    for (let i = 0; i < data.length; i += chunkSize) {
      await writer.write(data.subarray(i, i + chunkSize));
    }
  } finally {
    writer.releaseLock();
  }
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.serial;
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.bluetooth;
}
