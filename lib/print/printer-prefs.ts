export type QrPrintMode = "qr-native" | "qr-raster";
export type FlowControlMode = "none" | "hardware";

const BAUD_KEY = "cvaknito.printer.baudRate";
const FLOW_KEY = "cvaknito.printer.flowControl";
const SPIKE_CHOICE_KEY = "cvaknito.printSpikeChoice";

export type PrinterPrefs = {
  baudRate: number;
  flowControl: FlowControlMode;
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

  let qrMode: QrPrintMode = "qr-raster";
  try {
    const spike = localStorage.getItem(SPIKE_CHOICE_KEY);
    if (spike === "qr-native") qrMode = "qr-native";
  } catch {
    /* ignore */
  }

  return { baudRate, flowControl, qrMode };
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
