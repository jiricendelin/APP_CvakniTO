"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { renderSampleReceiptPrintPayload } from "@/lib/receipt-template/render-print";
import type { TenantSettings } from "@/lib/settings/schema";
import {
  disconnectReceiptPrinter,
  isPrinterConnected,
  pickAndConnectReceiptPrinter,
  pickAndConnectReceiptPrinterAny,
  printTestPage,
} from "@/lib/print/receipt-printer";
import {
  isChromeOnAndroid,
  isOperaOnAndroid,
} from "@/lib/print/browser-print";
import {
  loadPrinterPrefs,
  RECEIPT_FONT_SIZES,
  savePrinterBaudRate,
  savePrinterFlowControl,
  savePrinterQrMode,
  savePrinterReceiptFontSize,
  savePrinterTransport,
  type FlowControlMode,
  type PrintTransport,
  type QrPrintMode,
  type ReceiptFontSizePx,
} from "@/lib/print/printer-prefs";
import { isAndroidDevice } from "@/lib/print/rawbt";
import { isWebSerialSupported } from "@/lib/print/serial-writer";

const btnClass =
  "inline-flex justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60";

export function PrinterSettingsPanel({
  settings,
}: {
  settings: TenantSettings;
}) {
  const samplePrintPayload = useMemo(
    () => renderSampleReceiptPrintPayload(settings),
    [settings]
  );
  const [connected, setConnected] = useState(false);
  const [transport, setTransport] = useState<PrintTransport>("rawbt");
  const [baudRate, setBaudRate] = useState(9600);
  const [flowControl, setFlowControl] = useState<FlowControlMode>("hardware");
  const [receiptFontSizePx, setReceiptFontSizePx] =
    useState<ReceiptFontSizePx>(24);
  const [qrMode, setQrMode] = useState<QrPrintMode>("qr-raster");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const prefs = loadPrinterPrefs();
    setTransport(prefs.transport);
    setBaudRate(prefs.baudRate);
    setFlowControl(prefs.flowControl);
    setReceiptFontSizePx(prefs.receiptFontSizePx);
    setQrMode(prefs.qrMode);
    setConnected(isPrinterConnected());
  }, []);

  useEffect(() => {
    refresh();
    const prefs = loadPrinterPrefs();
    if (
      isAndroidDevice() &&
      prefs.transport === "webserial" &&
      isOperaOnAndroid()
    ) {
      savePrinterTransport("rawbt");
      setTransport("rawbt");
    }
  }, [refresh]);

  async function handlePickPrinter(anyDevice = false) {
    setBusy(true);
    setMessage(null);
    const result = anyDevice
      ? await pickAndConnectReceiptPrinterAny()
      : await pickAndConnectReceiptPrinter();
    setBusy(false);
    refresh();
    setMessage(
      result.ok
        ? result.message ??
            "Tiskárna vybraná (Web Serial). Platí do zavření prohlížeče."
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
    if (!samplePrintPayload) {
      setMessage(
        "Šablona účtenky není platná — oprav ji v záložce Šablona účtenky."
      );
      return;
    }
    setBusy(true);
    setMessage(null);
    const result = await printTestPage(samplePrintPayload);
    setBusy(false);
    refresh();
    setMessage(
      result.ok
        ? result.message ?? "Testovací tisk odeslán."
        : result.message
    );
  }

  function onTransportChange(value: PrintTransport) {
    setTransport(value);
    savePrinterTransport(value);
    refresh();
    setMessage(
      value === "rawbt"
        ? "RawBT: nainstaluj app RawBT, v ní vyber RPP02N, pak Testovací tisk."
        : "Web Serial: jen spolehlivě v Chrome na Androidu (ne v Operě)."
    );
  }

  function onBaudChange(value: number) {
    setBaudRate(value);
    savePrinterBaudRate(value);
    setMessage("Baud uložen — u Web Serial znovu připoj tiskárnu.");
  }

  function onFlowChange(value: FlowControlMode) {
    setFlowControl(value);
    savePrinterFlowControl(value);
    setMessage("Flow control uložen — u RPP02N nech HW.");
  }

  function onFontSizeChange(value: ReceiptFontSizePx) {
    setReceiptFontSizePx(value);
    savePrinterReceiptFontSize(value);
    setMessage("Velikost písma uložena — zkus testovací tisk nebo účtenku.");
  }

  function onQrModeChange(value: QrPrintMode) {
    setQrMode(value);
    savePrinterQrMode(value);
    setMessage(
      value === "qr-raster"
        ? "QR jako obrázek — doporučeno pro RPP02N."
        : "QR nativní ESC/POS — jen když tiskárna QR umí (většina cheap 58 mm ne)."
    );
  }

  const webSerialOk = isWebSerialSupported();

  return (
    <div className="mx-auto w-full max-w-lg space-y-4">
      {isOperaOnAndroid() ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          Používáš <strong>Operu</strong> — Web Serial s Bluetooth (RPP02N) v ní
          prakticky nejde (prázdný dialog). Pro CvakniTO na Androidu zvol níže{" "}
          <strong>RawBT</strong>, nebo otevři stránku v <strong>Chrome</strong>.
        </div>
      ) : null}

      <fieldset className="space-y-2 text-sm">
        <legend className="font-medium">Způsob tisku</legend>
        <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-accent/40">
          <input
            type="radio"
            name="printTransport"
            checked={transport === "rawbt"}
            onChange={() => onTransportChange("rawbt")}
          />
          <span>
            RawBT (doporučeno Opera / RPP02N)
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Bezplatná app z Play Store — tisk přes Bluetooth Classic jako
              Elementary. Tiskárnu vybereš v RawBT.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border p-3 has-[:checked]:border-primary has-[:checked]:bg-accent/40">
          <input
            type="radio"
            name="printTransport"
            checked={transport === "webserial"}
            onChange={() => onTransportChange("webserial")}
          />
          <span>
            Web Serial (Chrome Android)
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Vyber tiskárnu v dialogu prohlížeče. V Chrome 140+; v Operě
              nefunguje.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="space-y-3 rounded-lg border border-border p-4 text-sm">
        <p className="font-medium">Vzhled tisku</p>
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium">
            Velikost písma v px (účtenka + test)
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {RECEIPT_FONT_SIZES.map((px) => (
              <label
                key={px}
                className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2 py-2 has-[:checked]:border-primary has-[:checked]:bg-accent/40"
              >
                <input
                  type="radio"
                  name="receiptFontSize"
                  checked={receiptFontSizePx === px}
                  disabled={busy}
                  onChange={() => onFontSizeChange(px)}
                />
                <span className="text-sm tabular-nums">{px} px</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-xs font-medium">
            QR platba (jen účtenky s platbou QR, ne hotovost)
          </legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="qrMode"
              checked={qrMode === "qr-raster"}
              onChange={() => onQrModeChange("qr-raster")}
            />
            QR jako obrázek (doporučeno RPP02N)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="qrMode"
              checked={qrMode === "qr-native"}
              onChange={() => onQrModeChange("qr-native")}
            />
            QR nativní příkaz tiskárny
          </label>
        </fieldset>
      </div>

      {transport === "rawbt" ? (
        <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
          <li>
            Nainstaluj{" "}
            <a
              className="underline"
              href="https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter"
              target="_blank"
              rel="noreferrer"
            >
              RawBT
            </a>
            .
          </li>
          <li>V RawBT spáruj a vyber tiskárnu <strong>RPP02N</strong> (PIN 0000).</li>
          <li>Tady klepni <strong>Testovací tisk</strong> — přepne do RawBT a vytiskne.</li>
        </ol>
      ) : (
        <>
          {!webSerialOk ? (
            <p className="text-sm text-destructive">
              Web Serial v tomto prohlížeči není — použij RawBT nebo Chrome.
            </p>
          ) : null}
          <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">
              Když Chrome píše „žádná kompatibilní zařízení“
            </p>
            <ol className="list-inside list-decimal space-y-1">
              <li>
                Zapni <strong>Bluetooth</strong>, až pak spusť Chrome (jinak
                prázdný seznam do restartu Chrome).
              </li>
              <li>
                Chrome úplně zavři (Nedávné aplikace → přejetí) a CvakniTO znovu
                otevři.
              </li>
              <li>
                Android → Aplikace → Chrome → Oprávnění →{" "}
                <strong>Zařízení v okolí</strong> povoleno.
              </li>
              <li>
                RPP02N musí být spárovaná v systémovém BT (PIN 0000), tiskárna
                zapnutá.
              </li>
              <li>
                Klepni <strong>Vybrat (bez filtru)</strong> níže — širší seznam.
              </li>
            </ol>
            <p>
              Elementary a většina pokladen používají přímé BT (RawBT), ne Web
              Serial — u RPP02N je RawBT obvykle jednodušší.
            </p>
          </div>
          {!isChromeOnAndroid() && !isAndroidDevice() ? (
            <p className="text-xs text-muted-foreground">
              Web Serial nad BT je primárně pro Chrome na Androidu.
            </p>
          ) : null}
          <p className="text-sm">
            Stav Web Serial:{" "}
            <span
              className={
                connected ? "text-green-700" : "text-muted-foreground"
              }
            >
              {connected ? "připojeno" : "nepřipojeno"}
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
              disabled={busy || !webSerialOk}
              onClick={() => handlePickPrinter(false)}
            >
              Vybrat tiskárnu
            </button>
            <button
              type="button"
              className={btnClass}
              disabled={busy || !webSerialOk}
              onClick={() => handlePickPrinter(true)}
            >
              Vybrat (bez filtru)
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
        </>
      )}

      <button
        type="button"
        className={`${btnClass} w-full sm:w-auto`}
        disabled={busy}
        onClick={handleTestPrint}
      >
        Testovací tisk (vzorová účtenka s QR)
      </button>

      <p className="text-xs text-muted-foreground">
        Blikající kontrolka = tiskárna ztratila BT spojení (timeout). Vypni/zapni
        napájení, v RawBT nebo Elementary znovu připoj. Stránka{" "}
        <a href="/dev/print" className="underline">
          /dev/print
        </a>{" "}
        je jen pro vývojáře (test CP852 / QR) — pro běžný provoz nic nenastavuj.
      </p>

      {message ? (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}