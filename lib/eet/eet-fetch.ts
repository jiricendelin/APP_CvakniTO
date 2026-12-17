import { ProxyAgent, fetch as undiciFetch } from "undici";

/**
 * Volitelný odchozí proxy jen pro SOAP volání na GFŘ (EET).
 * Na Hetzneru produkční trzbyeet.gov.cz často resetuje TLS — egress přes českou IP / whitelist FS.
 */
export function createEetFetch(): typeof fetch | undefined {
  const proxy =
    process.env.EET_HTTPS_PROXY?.trim() ||
    process.env.HTTPS_PROXY?.trim() ||
    "";
  if (!proxy) return undefined;

  const dispatcher = new ProxyAgent(proxy);
  const fetchViaProxy: typeof fetch = (input, init) =>
    undiciFetch(input as string | URL, {
      ...(init as Parameters<typeof undiciFetch>[1]),
      dispatcher,
    }) as unknown as Promise<Response>;

  return fetchViaProxy;
}

export function eetProxyConfigured(): boolean {
  return Boolean(
    process.env.EET_HTTPS_PROXY?.trim() || process.env.HTTPS_PROXY?.trim()
  );
}