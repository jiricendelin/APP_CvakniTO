import type { ReceiptForTemplate } from "./build-context";

/** Fiktivní účtenka pro náhled šablony a testovací tisk na tiskárně. */
export function getSampleReceiptForPrint(): ReceiptForTemplate {
  return {
    number: "2025-0042",
    variableSymbol: "20250042",
    paymentType: "qr",
    totalCents: 150_000,
    eetStatus: "neodeslano",
    eetPok: null,
    eetBkp: null,
    eetPkp: null,
    createdAt: new Date("2025-09-28T12:30:00.000Z"),
    items: [
      {
        name: "Služba 60 min",
        quantity: 1,
        priceCents: 80_000,
        lineTotalCents: 80_000,
        category: "masaze",
      },
      {
        name: "Pedikúra",
        quantity: 1,
        priceCents: 70_000,
        lineTotalCents: 70_000,
        category: "pedikura",
      },
    ],
  };
}