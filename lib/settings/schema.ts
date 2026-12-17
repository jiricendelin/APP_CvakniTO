import { z } from "zod";
import { isValidIban, normalizeIban } from "@/lib/iban";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/color";
import { DEFAULT_RECEIPT_TEMPLATE } from "@/lib/receipt-template/default-template";
import { smtpSettingsSchema } from "@/lib/settings/smtp-schema";
import { mailTemplatesSchema } from "@/lib/mail/template-schema";
import { eetSettingsSchema } from "@/lib/eet/settings-schema";
import { mailExtraSettingsSchema } from "@/lib/settings/mail-extra-schema";

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Zadejte barvu ve formátu #RRGGBB");

export const tenantSettingsSchema = z.object({
  companyName: z.string().max(200).optional().default(""),
  companyIco: z.string().max(20).optional().default(""),
  companyDic: z.string().max(20).optional().default(""),
  companyAddress: z.string().max(500).optional().default(""),
  companyEmail: z.string().max(200).optional().default(""),
  companyPhone: z.string().max(40).optional().default(""),
  companySignature: z.string().max(1000).optional().default(""),
  bankAccount: z.string().max(40).optional().default(""),
  iban: z.string().max(40).optional().default(""),
  swift: z.string().max(20).optional().default(""),
  primaryColor: hexColor.optional().default(DEFAULT_PRIMARY_COLOR),
  receiptTemplate: z
    .string()
    .max(20_000)
    .optional()
    .default(DEFAULT_RECEIPT_TEMPLATE),
  receiptPdfDownload: z.boolean().optional().default(true),
  /** Prázdný posun za obsahem účtenky (mm), aby šla utrhnout mimo text. */
  receiptPrintTailMm: z.number().min(0).max(80).optional().default(15),
  ...smtpSettingsSchema.shape,
  ...mailTemplatesSchema.shape,
  ...mailExtraSettingsSchema.shape,
  ...eetSettingsSchema.shape,
});

export type TenantSettings = z.infer<typeof tenantSettingsSchema>;

export function parseTenantSettings(raw: unknown): TenantSettings {
  const parsed = tenantSettingsSchema.safeParse(raw ?? {});
  if (parsed.success) return parsed.data;
  return tenantSettingsSchema.parse({});
}

export const companySettingsFormSchema = z.object({
  companyName: z.string().max(200),
  companyIco: z.string().max(20),
  companyDic: z.string().max(20),
  companyAddress: z.string().max(500),
  companyEmail: z.string().max(200),
  companyPhone: z.string().max(40),
  companySignature: z.string().max(1000),
  primaryColor: hexColor,
});

export function formToCompanySettings(
  data: z.infer<typeof companySettingsFormSchema>
): Pick<
  TenantSettings,
  | "companyName"
  | "companyIco"
  | "companyDic"
  | "companyAddress"
  | "companyEmail"
  | "companyPhone"
  | "companySignature"
  | "primaryColor"
> {
  return {
    companyName: data.companyName.trim(),
    companyIco: data.companyIco.trim(),
    companyDic: data.companyDic.trim(),
    companyAddress: data.companyAddress.trim(),
    companyEmail: data.companyEmail.trim(),
    companyPhone: data.companyPhone.trim(),
    companySignature: data.companySignature.trim(),
    primaryColor: data.primaryColor.toLowerCase(),
  };
}

export const paymentSettingsFormSchema = z
  .object({
    bankAccount: z.string().max(40),
    iban: z.string().max(40),
    swift: z.string().max(20),
  })
  .superRefine((data, ctx) => {
    const iban = normalizeIban(data.iban);
    if (iban && !isValidIban(iban)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Neplatný IBAN. Zkontrolujte formát a kontrolní číslice.",
        path: ["iban"],
      });
    }
  });

export function formToPaymentSettings(
  data: z.infer<typeof paymentSettingsFormSchema>
): Pick<TenantSettings, "bankAccount" | "iban" | "swift"> {
  return {
    bankAccount: data.bankAccount.trim(),
    iban: normalizeIban(data.iban),
    swift: data.swift.trim().toUpperCase(),
  };
}

export const receiptTemplateFormSchema = z.object({
  receiptTemplate: z.string().max(20_000),
  receiptPdfDownload: z.boolean(),
  receiptPrintTailMm: z.coerce.number().min(0).max(80),
});

export function getReceiptTemplateSource(settings: TenantSettings): string {
  const trimmed = settings.receiptTemplate?.trim();
  return trimmed || DEFAULT_RECEIPT_TEMPLATE;
}
