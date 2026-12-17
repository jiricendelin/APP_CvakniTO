import { EetEndpoint } from "@finitoapp/eet-client";
import { createEetFetch } from "@/lib/eet/eet-fetch";
import { EET_PRODUCTION_ENDPOINT } from "@/lib/eet/response-verifier";

const PROBE_BODY = "<eet-probe/>";

export type EetProbeResult =
  | { ok: true; httpStatus: number; endpoint: string }
  | { ok: false; endpoint: string; error: string };

/** Jen TLS/HTTP dostupnost — neposílá podepsanou tržbu. */
export async function probeEetEndpoint(
  production: boolean
): Promise<EetProbeResult> {
  const endpoint = production
    ? EET_PRODUCTION_ENDPOINT
    : EetEndpoint.playground;
  const fetchImpl = createEetFetch() ?? fetch;

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
      },
      body: PROBE_BODY,
      signal: AbortSignal.timeout(20_000),
    });
    return { ok: true, httpStatus: response.status, endpoint };
  } catch (e) {
    const error = e instanceof Error ? e.message : "Neznámá chyba sítě.";
    return { ok: false, endpoint, error };
  }
}