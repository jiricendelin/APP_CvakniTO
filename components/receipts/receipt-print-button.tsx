"use client";

import { useState } from "react";
import type { ReceiptPrintPayload } from "@/lib/receipt-template/render-print";
import { connectBluetoothPrinter } from "@/lib/print/connect-bluetooth";
import {
  attachBleWriterForPrint,
  attachSerialPortForPrint,
  connectReceiptPrinter,
  printReceiptPayload,
} from "@/lib/print/receipt-printer";

export function ReceiptPrintButton({
  printPayload,
}: {
  printPayload: ReceiptPrintPayload | null;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!printPayload) {
    return (
      <p className="text-sm text-muted-foreground">
        Tisk účtenky není k dispozici (zkontrolujte šablonu v nastavení).
      </p>
    );
  }

  async function handlePrint() {
    if (!printPayload) return;
    setBusy(true);
    setMessage(null);
    const result = await printReceiptPayload(printPayload);
    setBusy(false);
    if (result.ok) {
      setMessage("Účtenka vytištěna.");
      return;
    }
    setMessage(result.message);
  }

  async function handleConnectSerial() {
    setBusy(true);
    setMessage(null);
    const result = await connectReceiptPrinter();
    setBusy(false);
    setMessage(result.ok ? "Tiskárna připojená (Web Serial)." : result.message);
  }

  async function handleConnectBluetooth() {
    setBusy(true);
    setMessage(null);
    const result = await connectBluetoothPrinter();
    setBusy(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    attachSerialPortForPrint(null);
    attachBleWriterForPrint(result.write);
    setMessage(`Připojeno přes Bluetooth: ${result.deviceName}`);
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Chrome na Androidu (HTTPS). Když netiskne ani jiná pokladna, jde o
        tiskárnu nebo spárování — viz{" "}
        <a href="/dev/print" className="underline">
          /dev/print
        </a>
        .
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={busy}
          onClick={handlePrint}
          className="inline-flex justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Tisknu…" : "Vytisknout znovu"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleConnectSerial}
          className="inline-flex justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60"
        >
          Web Serial
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleConnectBluetooth}
          className="inline-flex justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60"
        >
          Bluetooth
        </button>
      </div>
      {message && (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      )}
    </div>
  );
}