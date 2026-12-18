import { readFile } from "node:fs/promises";
import { X509Certificate } from "node:crypto";
import path from "node:path";
import {
  createCryptoKeyResponseSignatureVerifier,
} from "@finitoapp/eet-client";
import type { ResponseSignatureVerifier } from "@finitoapp/eet-client";

/** Oficiální produkční SOAP endpoint EET 2.0 (GFŘ). */
export const EET_PRODUCTION_ENDPOINT =
  "https://trzbyeet.gov.cz/eet/services/EETServiceSOAP/v4";

/** GFŘ organizationIdentifier v podpisu odpovědi (PG i produkce). */
const GFR_ORG_ID = "NTRCZ-72080043";

/**
 * I.CA Public CA/RSA 06/2022 — vydavatel podpisových certifikátů odpovědí EET
 * (SHA-256 DER: df5baf6d…07a94de). Zdroj: http://s.ica.cz/pca22_rsa.cer
 */
const ICA_PUBLIC_CA_RSA_06_2022_PATH = path.join(
  process.cwd(),
  "lib",
  "eet",
  "certs",
  "ica-public-ca-rsa-06-2022.cer"
);

let cachedIcaCaDer: Uint8Array | null = null;
let cachedPlaygroundVerifier: ResponseSignatureVerifier | null = null;
let cachedProductionVerifier: ResponseSignatureVerifier | null = null;
let cachedIcaIssuerVerifier: ResponseSignatureVerifier | null = null;

async function loadIcaPublicCaDer(): Promise<Uint8Array> {
  if (cachedIcaCaDer) return cachedIcaCaDer;
  const buf = await readFile(ICA_PUBLIC_CA_RSA_06_2022_PATH);
  cachedIcaCaDer = new Uint8Array(buf);
  return cachedIcaCaDer;
}

async function loadOptionalLeafCertDer(options: {
  b64Env: string;
  pathEnv: string;
}): Promise<Uint8Array | null> {
  const b64 = process.env[options.b64Env]?.trim();
  if (b64) {
    return Uint8Array.from(Buffer.from(b64, "base64"));
  }
  const filePath = process.env[options.pathEnv]?.trim();
  if (filePath) {
    const buf = await readFile(filePath);
    return new Uint8Array(buf);
  }
  return null;
}

function spkiFromCertificateDer(der: Uint8Array): Uint8Array {
  const cert = new X509Certificate(Buffer.from(der));
  // Node 22: createPublicKey(cert.publicKey) padá — klíč už je public KeyObject.
  return new Uint8Array(cert.publicKey.export({ type: "spki", format: "der" }));
}

/**
 * Důvěra podle ADR-002: leaf z odpovědi musí být vydaný pinovanou I.CA,
 * platný, s organizationIdentifier GFŘ, a SignedInfo ověřený klíčem leafu.
 */
async function createIcaIssuerResponseVerifier(): Promise<ResponseSignatureVerifier> {
  if (cachedIcaIssuerVerifier) return cachedIcaIssuerVerifier;

  const caDer = await loadIcaPublicCaDer();
  const caCert = new X509Certificate(Buffer.from(caDer));

  cachedIcaIssuerVerifier = {
    verify: async ({ signature }) => {
      const leafDer = signature.certificates[0];
      if (leafDer === undefined) return false;

      let leaf: X509Certificate;
      try {
        leaf = new X509Certificate(Buffer.from(leafDer));
      } catch {
        return false;
      }

      const now = Date.now();
      if (
        now < Date.parse(leaf.validFrom) ||
        now > Date.parse(leaf.validTo)
      ) {
        return false;
      }

      if (!leaf.subject.includes(GFR_ORG_ID)) {
        return false;
      }

      try {
        if (!leaf.verify(caCert.publicKey)) return false;
      } catch {
        return false;
      }

      try {
        // Buffer: TS lib.dom BufferSource nepřijímá Uint8Array<ArrayBufferLike>
        const spki = Buffer.from(spkiFromCertificateDer(leafDer));
        const publicKey = await crypto.subtle.importKey(
          "spki",
          spki,
          { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
          false,
          ["verify"]
        );
        return crypto.subtle.verify(
          "RSASSA-PKCS1-v1_5",
          publicKey,
          Buffer.from(signature.signatureValue),
          Buffer.from(signature.signedInfoCanonical)
        );
      } catch {
        return false;
      }
    },
  };

  return cachedIcaIssuerVerifier;
}

function createLeafPinVerifier(leafDer: Uint8Array): ResponseSignatureVerifier {
  const spki = spkiFromCertificateDer(leafDer);
  return createCryptoKeyResponseSignatureVerifier(spki, leafDer);
}

export async function getPlaygroundResponseVerifier(): Promise<ResponseSignatureVerifier> {
  if (cachedPlaygroundVerifier) return cachedPlaygroundVerifier;
  const leaf = await loadOptionalLeafCertDer({
    b64Env: "EET_PLAYGROUND_RESPONSE_CERT_B64",
    pathEnv: "EET_PLAYGROUND_RESPONSE_CERT_PATH",
  });
  cachedPlaygroundVerifier = leaf
    ? createLeafPinVerifier(leaf)
    : await createIcaIssuerResponseVerifier();
  return cachedPlaygroundVerifier;
}

export async function getProductionResponseVerifier(): Promise<ResponseSignatureVerifier> {
  if (cachedProductionVerifier) return cachedProductionVerifier;
  const leaf = await loadOptionalLeafCertDer({
    b64Env: "EET_PRODUCTION_RESPONSE_CERT_B64",
    pathEnv: "EET_PRODUCTION_RESPONSE_CERT_PATH",
  });
  cachedProductionVerifier = leaf
    ? createLeafPinVerifier(leaf)
    : await createIcaIssuerResponseVerifier();
  return cachedProductionVerifier;
}

export async function getEetResponseVerifier(
  playground: boolean
): Promise<ResponseSignatureVerifier> {
  return playground
    ? getPlaygroundResponseVerifier()
    : getProductionResponseVerifier();
}
