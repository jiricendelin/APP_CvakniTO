import { isEetError } from "@finitoapp/eet-client";

export function formatEetError(error: unknown): string {
  if (isEetError(error, "EetValidationError")) {
    return `Neplatná data pro EET: ${error.message}`;
  }
  if (isEetError(error, "EetNetworkError")) {
    return (
      "EET: server aplikace se nedostal na trzbyeet.gov.cz (síť/TLS z VPS). " +
      "Internet v mobilu na to nemá vliv — kontaktujte GFŘ až po testu z kontejneru na serveru."
    );
  }
  if (isEetError(error, "EetTimeoutError")) {
    return "EET: vypršel časový limit odpovědi.";
  }
  if (isEetError(error, "EetSignatureError")) {
    return "EET: nepodařilo se ověřit podpis odpovědi (certifikát odpovědi?).";
  }
  if (isEetError(error, "EetSoapFaultError")) {
    const base = `EET SOAP: ${error.message}`;
    const lower = error.message.toLowerCase();
    if (
      lower.includes("podpis") ||
      lower.includes("signature") ||
      /\(\s*4\s*\)/.test(error.message)
    ) {
      return (
        `${base} — často nesedí certifikát a prostředí: testovací .p12 jen na Playground, ` +
        "pokladní certifikát z DIS+ jen na ostrý provoz (Playground vypnutý)."
      );
    }
    return base;
  }
  if (error instanceof Error) return error.message;
  return "Neznámá chyba EET.";
}

export function formatEetRejected(code: number, message: string): string {
  return `EET odmítlo zprávu (${code}): ${message}`;
}
