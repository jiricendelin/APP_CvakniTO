"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disconnectReceiptPrinter,
  isPrinterConnected,
  pickAndConnectReceiptPrinter,
  printTestPage,
} from "@/lib/print/receipt-printer";
import {
  loadPrinterPrefs,
  savePrinterBaudRate,
  savePrinterFlowControl,
  type FlowControlMode,
} from "@/lib/print/printer-prefs";
import { isWebSerialSupported } from "@/lib/print/serial-writer";

const btnClass =
  "inline-flex justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60";

export function PrinterSettingsPanel() {
  const [connected, setConnected] = useState(false);
  const [baudRate, setBaudRate] = useState(9600);
  const [flowControl, setFlowControl] = useState<FlowControlMode>("hardware");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const prefs = loadPrinterPrefs();
    setBaudRate(prefs.baudRate);
    setFlowControl(prefs.flowControl);
    setConnected(isPrinterConnected());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handlePickPrinter() {
    setBusy(true);
    setMessage(null);
    const result = await pickAndConnectReceiptPrinter();
    setBusy(false);
    refresh();
    setMessage(
      result.ok
        ? "Tiskárna vybraná a připojená (Web Serial). Zůstane do zavření prohlížeče."
        : result.message
    );
  }

  async function handleReconnect() {
    setBusy(true);
    setMessage(null);
    await disconnectReceiptPrinter();
    const result = await pickAndConnectReceiptPrinter();
    setBusy(false);
    refresh();
    setMessage(result.ok ? "Znovu připojeno." : result.message);
  }

  async function handleDisconnect() {
    setBusy(true);
    await disconnectReceiptPrinter();
    setBusy(false);
    refresh();
    setMessage("Odpojeno.");
  }

  async function handleTestPrint() {
    setBusy(true);
    setMessage(null);
    const result = await printTestPage();
    setBusy(false);
    refresh();
    setMessage(result.ok ? "Testovací tisk odeslán." : result.message);
  }

  function onBaudChange(value: number) {
    setBaudRate(value);
    savePrinterBaudRate(value);
    setMessage("Baud uložen — po změně znovu připoj tiskárnu.");
  }

  function onFlowChange(value: FlowControlMode) {
    setFlowControl(value);
    savePrinterFlowControl(value);
    setMessage(
      "Flow control uložen — u RPP02N nech HW, pak znovu připoj tiskárnu."
    );
  }

  if (!isWebSerialSupported()) {
    return (
      <p className="text-sm text-destructive">
        Web Serial tady není — otevři CvakniTO v Chrome na Androidu přes HTTPS.
      </p>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      <p className="text-sm text-muted-foreground">
        Postup jako v Elementary POS: nejdřív spáruj <strong>RPP02N</strong> v
        systémovém Bluetooth (PIN <strong>0000</strong>), pak tady vyber
        tiskárnu. Účtenku pak tiskne pokladna nebo detail účtenky. Text tiskneme
        jako rastr (diakritika i při code page CP437 na tiskárně).
      </p>

      <p className="text-sm">
        Stav:{" "}
        <span className={connected ? "text-green-700" : "text-muted-foreground"}>
          {connected ? "připojeno v tomto okně prohlížeče" : "nepřipojeno"}
        </span>
      </p>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <label className="block space-y-1">
          <span className="text-xs font-medium">Baud</span>
          <select
            className="w-full rounded-md border border-input bg-background px-2 py-2"
            value={baudRate}
            disabled={busy}
            onChange={(e) => onBaudChange(Number(e.target.value))}
          >
            <option value={9600}>9600 (RPP02N)</option>
            <option value={115200}>115200</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium">Flow control</span>
          <select
            className="w-full rounded-md border border-input bg-background px-2 py-2"
            value={flowControl}
            disabled={busy}
            onChange={(e) =>
              onFlowChange(e.target.value as FlowControlMode)
            }
          >
            <option value="hardware">HW (RPP02N)</option>
            <option value="none">Žádný</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          className={`${btnClass} border-primary bg-primary text-primary-foreground hover:bg-primary/90`}
          disabled={busy}
          onClick={handlePickPrinter}
        >
          Vybrat tiskárnu
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={busy}
          onClick={handleTestPrint}
        >
          Testovací tisk
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={busy}
          onClick={handleReconnect}
        >
          Znovu připojit
        </button>
        <button
          type="button"
          className={btnClass}
          disabled={busy}
          onClick={handleDisconnect}
        >
          Odpojit
        </button>
      </div>

      <p className="text-xs text-muted-foreground">
        Pokročilé testy (CP852, QR):{" "}
        <a href="/dev/print" className="underline">
          /dev/print
        </a>
      </p>

      {message ? (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}