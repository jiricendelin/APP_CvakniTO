"use client";

import type { ReceiptPrintPayload } from "@/lib/receipt-template/render-print";
import { buildReceiptPrintJob } from "./build-receipt-job";
import { isAndroidDevice } from "./browser-print";
import { loadPrinterPrefs } from "./printer-prefs";
import { sendEscPosViaRawBt } from "./rawbt";
import {
  requestAnySerialPort,
  requestBluetoothSerialPort,
} from "./serial-request";
import { buildTestPrintJob } from "./test-print-job";
import {
  isWebSerialSupported,
  openSerialPort,
  writeToSerialPort,
} from "./serial-writer";

type BleWriter = (data: Uint8Array) => Promise<void>;

let serialPort: SerialPort | null = null;
let bleWrite: BleWriter | null = null;

export type ReceiptPrintResult =
  | { ok: true; message?: string }
  | { ok: false; message: string; needsConnect?: boolean };

function usesRawBt(): boolean {
  return loadPrinterPrefs().transport === "rawbt";
}

function formatSerialConnectError(e: unknown): string {
  const raw = e instanceof Error ? e.message : "Připojení tiskárny se nepodařilo.";
  const lower = raw.toLowerCase();
  if (lower.includes("no compatible") || lower.includes("compatible device")) {
    return (
      "Chrome nenašel žádné BT zařízení pro Web Serial (i když je RPP02N spárovaná). " +
      "Zkus: Bluetooth zapnutý dřív než Chrome → vypni Chrome úplně (Nedávné aplikace) a znovu otevři → " +
      "Nastavení Androidu oprávnění Chrome „Zařízení v okolí“ → klepni „Vybrat (bez filtru)“. " +
      "Nejspolehlivější u RPP02N je režim RawBT (jako Elementary POS)."
    );
  }
  if (
    lower.includes("no port selected") ||
    lower.includes("cancel") ||
    lower.includes("aborted")
  ) {
    return (
      "Tiskárnu jsi nevybral v dialogu (nebo byl seznam prázdný). " +
      "Prázdný seznam: zapni BT před Chrome, restartuj Chrome, zkus „Vybrat (bez filtru)“, nebo přejdi na RawBT."
    );
  }
  if (lower.includes("must be handling a user gesture")) {
    return "Klepnout znovu na tlačítko — prohlížeč vyžaduje přímé klepnutí.";
  }
  return raw;
}

export function isPrinterConnected(): boolean {
  if (usesRawBt()) return isAndroidDevice();
  return serialPort !== null || bleWrite !== null;
}

export async function connectReceiptPrinter(): Promise<ReceiptPrintResult> {
  if (usesRawBt()) {
    if (!isAndroidDevice()) {
      return {
        ok: false,
        message: "RawBT funguje jen na Androidu.",
        needsConnect: true,
      };
    }
    return {
      ok: true,
      message:
        "Režim RawBT — tiskárnu spáruješ v aplikaci RawBT, tady není co připojovat.",
    };
  }

  if (!isWebSerialSupported()) {
    return {
      ok: false,
      message:
        "Web Serial tady není. Na Androidu zvol RawBT v nastavení tiskárny, nebo použij Chrome.",
      needsConnect: true,
    };
  }
  try {
    const prefs = loadPrinterPrefs();
    const ports = await navigator.serial!.getPorts();
    if (ports.length > 0) {
      const port = ports[0]!;
      await openSerialPort(port, prefs.baudRate, prefs.flowControl);
      serialPort = port;
      bleWrite = null;
      return { ok: true };
    }
    const port = await requestBluetoothSerialPort();
    await openSerialPort(port, prefs.baudRate, prefs.flowControl);
    serialPort = port;
    bleWrite = null;
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      message: formatSerialConnectError(e),
      needsConnect: true,
    };
  }
}

async function writeBytes(data: Uint8Array): Promise<void> {
  if (serialPort) {
    await writeToSerialPort(serialPort, data);
    return;
  }
  if (bleWrite) {
    await bleWrite(data);
    return;
  }
  throw new Error("NOT_CONNECTED");
}

export async function printReceiptPayload(
  payload: ReceiptPrintPayload
): Promise<ReceiptPrintResult> {
  const prefs = loadPrinterPrefs();

  if (prefs.transport === "rawbt") {
    if (!isAndroidDevice()) {
      return {
        ok: false,
        message: "RawBT je jen pro Android. Zvol Web Serial na desktopu.",
      };
    }
    try {
      const job = await buildReceiptPrintJob(payload, prefs);
      sendEscPosViaRawBt(job);
      return {
        ok: true,
        message: "Účtenka odeslána do RawBT — potvrď tisk v aplikaci.",
      };
    } catch (e) {
      return {
        ok: false,
        message:
          e instanceof Error ? e.message : "Tisk přes RawBT se nepodařil spustit.",
      };
    }
  }

  if (!isPrinterConnected()) {
    const connected = await connectReceiptPrinter();
    if (!connected.ok) {
      return {
        ok: false,
        message:
          connected.message ||
          "Tiskárna není připojená. Účtenka je uložená — vytisknete ji z detailu po připojení.",
        needsConnect: true,
      };
    }
  }

  try {
    const job = await buildReceiptPrintJob(payload, prefs);
    await writeBytes(job);
    return { ok: true };
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_CONNECTED") {
      serialPort = null;
      bleWrite = null;
      return printReceiptPayload(payload);
    }
    return {
      ok: false,
      message:
        e instanceof Error
          ? e.message
          : "Tisk selhal. Účtenka zůstává v aplikaci.",
    };
  }
}

export function attachSerialPortForPrint(port: SerialPort | null): void {
  serialPort = port;
  if (port) bleWrite = null;
}

export function attachBleWriterForPrint(writer: BleWriter | null): void {
  bleWrite = writer;
  if (writer) serialPort = null;
}

export async function pickAndConnectReceiptPrinter(): Promise<ReceiptPrintResult> {
  return pickAndConnectReceiptPrinterInternal(false);
}

/** `anyDevice` = requestPort bez filtrů (záloha když SPP dialog nic neukáže). */
export async function pickAndConnectReceiptPrinterAny(): Promise<ReceiptPrintResult> {
  return pickAndConnectReceiptPrinterInternal(true);
}

async function pickAndConnectReceiptPrinterInternal(
  anyDevice: boolean
): Promise<ReceiptPrintResult> {
  if (usesRawBt()) {
    return connectReceiptPrinter();
  }
  if (!isWebSerialSupported()) {
    return {
      ok: false,
      message:
        "Web Serial není k dispozici — Chrome na Androidu, nebo zvol RawBT.",
      needsConnect: true,
    };
  }
  try {
    const prefs = loadPrinterPrefs();
    const port = anyDevice
      ? await requestAnySerialPort()
      : await requestBluetoothSerialPort();
    await openSerialPort(port, prefs.baudRate, prefs.flowControl);
    serialPort = port;
    bleWrite = null;
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      message: formatSerialConnectError(e),
      needsConnect: true,
    };
  }
}

export async function disconnectReceiptPrinter(): Promise<void> {
  if (serialPort) {
    try {
      await serialPort.close();
    } catch {
      /* ignore */
    }
    serialPort = null;
  }
  bleWrite = null;
}

export async function printTestPage(): Promise<ReceiptPrintResult> {
  const prefs = loadPrinterPrefs();

  if (prefs.transport === "rawbt") {
    if (!isAndroidDevice()) {
      return { ok: false, message: "RawBT je jen pro Android." };
    }
    try {
      sendEscPosViaRawBt(buildTestPrintJob());
      return {
        ok: true,
        message: "Test odeslán do RawBT.",
      };
    } catch (e) {
      return {
        ok: false,
        message: e instanceof Error ? e.message : "RawBT test selhal.",
      };
    }
  }

  if (!isPrinterConnected()) {
    const connected = await connectReceiptPrinter();
    if (!connected.ok) return connected;
  }
  try {
    await writeBytes(buildTestPrintJob());
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Testovací tisk selhal.",
    };
  }
}