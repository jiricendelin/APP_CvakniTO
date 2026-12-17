import type { TenantSettings } from "@/lib/settings/schema";
import { getReceiptTemplateSource } from "@/lib/settings/schema";
import {
  buildReceiptTemplateContext,
  type ReceiptForTemplate,
} from "./build-context";
import { renderReceiptTemplate } from "./render";
import { getSampleReceiptForPrint } from "./sample-receipt";

export type ReceiptPrintPayload = {
  text: string;
  qrSpayd: string | null;
  /** Prázdný papír za účtenkou (mm). */
  tailFeedMm: number;
};

export function renderReceiptPrintPayload(
  settings: TenantSettings,
  receipt: ReceiptForTemplate
): ReceiptPrintPayload | null {
  const template = getReceiptTemplateSource(settings);
  const context = buildReceiptTemplateContext(settings, receipt);
  const rendered = renderReceiptTemplate(template, context);
  if (!rendered.ok) return null;
  return {
    text: rendered.text,
    qrSpayd: context.qrSpayd,
    tailFeedMm: settings.receiptPrintTailMm ?? 15,
  };
}

/** Ukázková účtenka podle uložené šablony — testovací tisk v nastavení tiskárny. */
export function renderSampleReceiptPrintPayload(
  settings: TenantSettings
): ReceiptPrintPayload | null {
  return renderReceiptPrintPayload(settings, getSampleReceiptForPrint());
}
