export type QrPrintMode = "qr-native" | "qr-raster";
export type FlowControlMode = "none" | "hardware";
/** webserial = Chrome Web Serial; rawbt = app RawBT (doporučeno RPP02N / Android). */
export type PrintTransport = "webserial" | "rawbt";

const BAUD_KEY = "cvaknito.printer.baudRate";
const FLOW_KEY = "cvaknito.printer.flowControl";
const TRANSPORT_KEY = "cvaknito.printer.transport";
const SPIKE_CHOICE_KEY = "cvaknito.printSpikeChoice";

export type PrinterPrefs = {
  baudRate: number;
  flowControl: FlowControlMode;
  transport: PrintTransport;
  qrMode: QrPrintMode;
};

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

  let qrMode: QrPrintMode = "qr-raster";
  try {
    const spike = localStorage.getItem(SPIKE_CHOICE_KEY);
    if (spike === "qr-native") qrMode = "qr-native";
  } catch {
    /* ignore */
  }

  return { baudRate, flowControl, transport, qrMode };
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
