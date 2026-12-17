"use client";

import { useState } from "react";
import type { ReceiptPrintPayload } from "@/lib/receipt-template/render-print";
import { printReceiptPayload } from "@/lib/print/receipt-printer";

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
      setMessage(result.message ?? "Účtenka vytištěna.");
      return;
    }
    setMessage(result.message);
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Tiskárnu a způsob tisku nastavíš v{" "}
        <a href="/settings" className="underline">
          Nastavení → Tiskárna
        </a>
        .
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={handlePrint}
        className="inline-flex justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        {busy ? "Tisknu…" : "Vytisknout znovu"}
      </button>
      {message ? (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}