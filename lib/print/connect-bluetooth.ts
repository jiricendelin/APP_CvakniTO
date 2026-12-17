"use client";

import { isWebBluetoothSupported } from "./serial-writer";

export type BleWriter = (data: Uint8Array) => Promise<void>;

export type BluetoothConnectResult =
  | { ok: true; write: BleWriter; deviceName: string }
  | { ok: false; message: string };

const SERIAL_SERVICE_UUIDS = [
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e",
  "49535343-fe7d-4ae5-8fa5-9cfffe7b9e0b",
] as const;

function formatBluetoothError(e: unknown): string {
  const raw = e instanceof Error ? e.message : "Bluetooth připojení selhalo.";
  const lower = raw.toLowerCase();
  if (lower.includes("cancel") || lower.includes("user")) {
    return "Výběr tiskárny byl zrušen — v dialogu klepni na zařízení.";
  }
  return raw;
}

/** Web Bluetooth (BLE GATT) — u klasických SPP 58mm tiskáren často nefunguje; zkus Web Serial. */
export async function connectBluetoothPrinter(): Promise<BluetoothConnectResult> {
  if (!isWebBluetoothSupported()) {
    return {
      ok: false,
      message: "Web Bluetooth v tomto prohlížeči není k dispozici.",
    };
  }
  try {
    const device = await navigator.bluetooth!.requestDevice({
      acceptAllDevices: true,
      optionalServices: [...SERIAL_SERVICE_UUIDS],
    });
    const server = await device.gatt?.connect();
    if (!server) {
      return { ok: false, message: "GATT server nedostupný." };
    }

    let service: BluetoothRemoteGATTService | null = null;
    for (const uuid of SERIAL_SERVICE_UUIDS) {
      try {
        service = await server.getPrimaryService(uuid);
        break;
      } catch {
        /* zkus další UUID */
      }
    }
    if (!service) {
      return {
        ok: false,
        message:
          "Tiskárna neposkytuje BLE službu pro tisk. U SPP modelů použij „Připojit Web Serial“.",
      };
    }

    const writeUuid =
      service.uuid === "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
        ? "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
        : "49535343-8841-43f4-a8d4-ecbe34729bb3";

    const characteristic = await service.getCharacteristic(writeUuid);
    const write: BleWriter = async (data: Uint8Array) => {
      const chunkSize = 100;
      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.subarray(i, i + chunkSize);
        await characteristic.writeValue(new Uint8Array(chunk));
      }
    };

    return {
      ok: true,
      write,
      deviceName: device.name ?? "tiskárna",
    };
  } catch (e) {
    return { ok: false, message: formatBluetoothError(e) };
  }
}