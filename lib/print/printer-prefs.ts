export type QrPrintMode = "qr-native" | "qr-raster";
export type FlowControlMode = "none" | "hardware";
/** Velikost textu v rasteru účtenky / testu (58 mm ≈ 384 px), kroky po 2. */
export const RECEIPT_FONT_SIZES = [
  18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40,
] as const;

export type ReceiptFontSizePx = (typeof RECEIPT_FONT_SIZES)[number];
/** webserial = Chrome Web Serial; rawbt = app RawBT (doporučeno RPP02N / Android). */
export type PrintTransport = "webserial" | "rawbt";

const BAUD_KEY = "cvaknito.printer.baudRate";
const FLOW_KEY = "cvaknito.printer.flowControl";
const TRANSPORT_KEY = "cvaknito.printer.transport";
const FONT_SIZE_KEY = "cvaknito.printer.receiptFontSize";
const SPIKE_CHOICE_KEY = "cvaknito.printSpikeChoice";

export type PrinterPrefs = {
  baudRate: number;
  flowControl: FlowControlMode;
  transport: PrintTransport;
  receiptFontSizePx: ReceiptFontSizePx;
  qrMode: QrPrintMode;
};

export function isReceiptFontSizePx(n: number): n is ReceiptFontSizePx {
  return RECEIPT_FONT_SIZES.includes(n as ReceiptFontSizePx);
}

export function loadPrinterPrefs(): PrinterPrefs {
  let baudRate = 9600;
  try {
    const raw = localStorage.getItem(BAUD_KEY);
    if (raw) {
      const n = Number(raw);
      if (n === 9600 || n === 115200) baudRate = n;
    }
  } catch {
    /* ignore */
  }

  let flowControl: FlowControlMode = "hardware";
  try {
    const flow = localStorage.getItem(FLOW_KEY);
    if (flow === "none" || flow === "hardware") flowControl = flow;
  } catch {
    /* ignore */
  }

  let transport: PrintTransport =
    typeof navigator !== "undefined" && /android/i.test(navigator.userAgent)
      ? "rawbt"
      : "webserial";
  try {
    const t = localStorage.getItem(TRANSPORT_KEY);
    if (t === "webserial" || t === "rawbt") transport = t;
  } catch {
    /* ignore */
  }

  let receiptFontSizePx: ReceiptFontSizePx = 24;
  try {
    const fs = localStorage.getItem(FONT_SIZE_KEY);
    if (fs) {
      const n = Number(fs);
      if (isReceiptFontSizePx(n)) receiptFontSizePx = n;
    }
  } catch {
    /* ignore */
  }

  let qrMode: QrPrintMode = "qr-raster";
  try {
    const spike = localStorage.getItem(SPIKE_CHOICE_KEY);
    if (spike === "qr-native") qrMode = "qr-native";
  } catch {
    /* ignore */
  }

  return { baudRate, flowControl, transport, receiptFontSizePx, qrMode };
}

export function savePrinterReceiptFontSize(size: ReceiptFontSizePx): void {
  try {
    localStorage.setItem(FONT_SIZE_KEY, String(size));
  } catch {
    /* ignore */
  }
}

export function savePrinterQrMode(mode: QrPrintMode): void {
  try {
    localStorage.setItem(
      SPIKE_CHOICE_KEY,
      mode === "qr-native" ? "qr-native" : "qr-raster"
    );
  } catch {
    /* ignore */
  }
}

export function savePrinterTransport(transport: PrintTransport): void {
  try {
    localStorage.setItem(TRANSPORT_KEY, transport);
  } catch {
    /* ignore */
  }
}

export function savePrinterFlowControl(flowControl: FlowControlMode): void {
  try {
    localStorage.setItem(FLOW_KEY, flowControl);
  } catch {
    /* ignore */
  }
}

export function savePrinterBaudRate(baudRate: number): void {
  try {
    localStorage.setItem(BAUD_KEY, String(baudRate));
  } catch {
    /* ignore */
  }
}
