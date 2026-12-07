import {
  DEFAULT_MARKET_ID,
  PricingMarketId,
  getCountryDisplayName,
  isPricingMarketId,
  mapCountryToMarket,
} from "@/config/pricing";

export type DetectionSource = "manual" | "edge" | "cache" | "ip-geo" | "fallback";

export interface GeoDetectionResult {
  countryCode: string;
  countryName: string;
  marketId: PricingMarketId;
  provider: string;
  detectedAt: number;
}

export interface InitialLocationSnapshot {
  marketId: PricingMarketId;
  detectedCountryCode: string;
  detectedCountryName: string;
  isManualOverride: boolean;
  source: DetectionSource;
  needsAsyncDetection: boolean;
}

declare global {
  interface Window {
    __ARCHITEQ_GEO__?: {
      countryCode?: string;
      countryName?: string;
      marketId?: string;
      source?: string;
    };
  }
}

const MANUAL_MARKET_KEY = "architeq_manual_market_v1";
const GEO_CACHE_KEY = "architeq_geo_cache_v1";
const GEO_FALLBACK_SESSION_KEY = "architeq_geo_failed_v1";
const MANUAL_COOKIE_NAME = "architeq_manual_market";

const GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const PROVIDER_TIMEOUT_MS = 2500;

let inFlightDetection: Promise<GeoDetectionResult> | null = null;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function safeReadLocalStorage(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteLocalStorage(key: string, value: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

function safeRemoveLocalStorage(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

function safeReadCookie(name: string): string | null {
  if (!isBrowser()) return null;
  try {
    const prefix = `${name}=`;
    const parts = document.cookie.split(";");
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
    return null;
  } catch {
    return null;
  }
}

function safeWriteCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (!isBrowser()) return;
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

function isValidIsoCountry(code?: string | null): code is string {
  if (!code) return false;
  const upper = code.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(upper) && upper !== "XX" && upper !== "T1";
}

function isSearchCrawler(): boolean {
  if (typeof navigator === "undefined" || !navigator.userAgent) return false;
  return /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebot|facebookexternalhit|Twitterbot/i.test(
    navigator.userAgent
  );
}

export function readManualMarketPreference(): PricingMarketId | null {
  const raw = safeReadLocalStorage(MANUAL_MARKET_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { marketId?: string };
      if (isPricingMarketId(parsed?.marketId)) {
        return parsed.marketId;
      }
    } catch {
      if (isPricingMarketId(raw)) return raw;
    }
  }
  const cookieVal = safeReadCookie(MANUAL_COOKIE_NAME);
  if (isPricingMarketId(cookieVal)) {
    return cookieVal;
  }
  return null;
}

export function saveManualMarketPreference(marketId: PricingMarketId): void {
  safeWriteLocalStorage(
    MANUAL_MARKET_KEY,
    JSON.stringify({ marketId, updatedAt: Date.now() })
  );
  safeWriteCookie(MANUAL_COOKIE_NAME, marketId, 60 * 60 * 24 * 180); // 180 days
}

export function clearManualMarketPreference(): void {
  safeRemoveLocalStorage(MANUAL_MARKET_KEY);
  safeWriteCookie(MANUAL_COOKIE_NAME, "", 0);
}

export function readCachedGeoDetection(): GeoDetectionResult | null {
  const raw = safeReadLocalStorage(GEO_CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GeoDetectionResult>;
    if (
      !parsed ||
      !isValidIsoCountry(parsed.countryCode) ||
      typeof parsed.detectedAt !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.detectedAt > GEO_CACHE_TTL_MS) {
      return null;
    }
    const countryCode = parsed.countryCode.toUpperCase();
    return {
      countryCode,
      countryName: parsed.countryName || getCountryDisplayName(countryCode),
      marketId: mapCountryToMarket(countryCode),
      provider: parsed.provider || "cache",
      detectedAt: parsed.detectedAt,
    };
  } catch {
    return null;
  }
}

export function saveCachedGeoDetection(result: GeoDetectionResult): void {
  safeWriteLocalStorage(GEO_CACHE_KEY, JSON.stringify(result));
}

function readEdgeGeoSnapshot(): GeoDetectionResult | null {
  if (!isBrowser() || !window.__ARCHITEQ_GEO__) return null;
  const edge = window.__ARCHITEQ_GEO__;
  if (!isValidIsoCountry(edge.countryCode)) return null;
  const countryCode = edge.countryCode.toUpperCase();
  return {
    countryCode,
    countryName: edge.countryName || getCountryDisplayName(countryCode),
    marketId: isPricingMarketId(edge.marketId)
      ? edge.marketId
      : mapCountryToMarket(countryCode),
    provider: edge.source || "edge",
    detectedAt: Date.now(),
  };
}

/**
 * Synchronously compute initial pricing/location state before first paint.
 * Prevents currency flash on return visits, route changes, and edge-served loads.
 */
export function getInitialLocationSnapshot(): InitialLocationSnapshot {
  const manualMarket = readManualMarketPreference();
  const edgeGeo = readEdgeGeoSnapshot();
  const cachedGeo = readCachedGeoDetection();

  if (edgeGeo && !cachedGeo) {
    saveCachedGeoDetection(edgeGeo);
  }

  const autoGeo = edgeGeo ?? cachedGeo;
  const detectedCountryCode = autoGeo?.countryCode ?? "ZA";
  const detectedCountryName = autoGeo?.countryName ?? "South Africa";

  if (manualMarket) {
    return {
      marketId: manualMarket,
      detectedCountryCode,
      detectedCountryName,
      isManualOverride: true,
      source: "manual",
      // Still detect in background once if we have no detected country recorded yet
      needsAsyncDetection: !autoGeo && !isSearchCrawler(),
    };
  }

  if (edgeGeo) {
    return {
      marketId: edgeGeo.marketId,
      detectedCountryCode: edgeGeo.countryCode,
      detectedCountryName: edgeGeo.countryName,
      isManualOverride: false,
      source: "edge",
      needsAsyncDetection: false,
    };
  }

  if (cachedGeo) {
    return {
      marketId: cachedGeo.marketId,
      detectedCountryCode: cachedGeo.countryCode,
      detectedCountryName: cachedGeo.countryName,
      isManualOverride: false,
      source: "cache",
      needsAsyncDetection: false,
    };
  }

  let sessionAlreadyFailed = false;
  if (isBrowser()) {
    try {
      sessionAlreadyFailed = window.sessionStorage.getItem(GEO_FALLBACK_SESSION_KEY) === "1";
    } catch {
      sessionAlreadyFailed = false;
    }
  }

  return {
    marketId: DEFAULT_MARKET_ID,
    detectedCountryCode: "ZA",
    detectedCountryName: "South Africa",
    isManualOverride: false,
    source: "fallback",
    needsAsyncDetection: !sessionAlreadyFailed && !isSearchCrawler(),
  };
}

async function fetchWithTimeout(url: string, timeoutMs = PROVIDER_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json, text/plain;q=0.9" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function tryJsonEndpoint(
  url: string,
  providerName: string
): Promise<GeoDetectionResult | null> {
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) return null;
    const data = (await res.json()) as Record<string, unknown>;
    if (data && data.success === false) return null;
    const rawCode =
      (typeof data.countryCode === "string" && data.countryCode) ||
      (typeof data.country_code === "string" && data.country_code) ||
      (typeof data.country === "string" && data.country.length === 2 && data.country) ||
      "";
    if (!isValidIsoCountry(rawCode)) return null;
    const countryCode = rawCode.trim().toUpperCase();
    const rawName =
      typeof data.countryName === "string" && data.countryName.trim()
        ? data.countryName.trim()
        : typeof data.country_name === "string" && data.country_name.trim()
          ? data.country_name.trim()
          : typeof data.country === "string" && data.country.length > 2
            ? data.country.trim()
            : getCountryDisplayName(countryCode);
    return {
      countryCode,
      countryName: rawName,
      marketId: mapCountryToMarket(countryCode),
      provider: providerName,
      detectedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

async function tryCloudflareTrace(): Promise<GeoDetectionResult | null> {
  try {
    const res = await fetchWithTimeout("/cdn-cgi/trace");
    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html")) return null;
    const text = await res.text();
    if (!text || text.trimStart().startsWith("<")) return null;
    const match = text.match(/^loc=([A-Z]{2})$/m);
    if (!match || !isValidIsoCountry(match[1])) return null;
    const countryCode = match[1].toUpperCase();
    return {
      countryCode,
      countryName: getCountryDisplayName(countryCode),
      marketId: mapCountryToMarket(countryCode),
      provider: "cloudflare-trace",
      detectedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

/**
 * Detect visitor country once per session/cache period using edge & keyless
 * IP-geolocation endpoints. Never blocks page load and gracefully falls back
 * to South Africa (ZAR) if every provider fails.
 */
export async function detectVisitorLocation(options?: {
  forceRefresh?: boolean;
}): Promise<GeoDetectionResult> {
  const force = Boolean(options?.forceRefresh);

  if (!force) {
    const edgeGeo = readEdgeGeoSnapshot();
    if (edgeGeo) {
      saveCachedGeoDetection(edgeGeo);
      return edgeGeo;
    }

    const cached = readCachedGeoDetection();
    if (cached) {
      return cached;
    }
  }

  if (inFlightDetection && !force) {
    return inFlightDetection;
  }

  inFlightDetection = (async (): Promise<GeoDetectionResult> => {
    try {
      const configuredEndpoint = import.meta.env.VITE_GEOLOCATION_ENDPOINT as string | undefined;
      if (configuredEndpoint) {
        const customResult = await tryJsonEndpoint(configuredEndpoint, "custom-endpoint");
        if (customResult) {
          saveCachedGeoDetection(customResult);
          return customResult;
        }
      }

      // 1. Same-origin serverless/edge geo endpoint (/api/geo on Cloudflare Pages / Vercel)
      const sameOriginGeo = await tryJsonEndpoint("/api/geo", "edge-api");
      if (sameOriginGeo) {
        saveCachedGeoDetection(sameOriginGeo);
        return sameOriginGeo;
      }

      // 2. Native Cloudflare edge trace endpoint (zero-key, available on cloudflare domains)
      const cfTrace = await tryCloudflareTrace();
      if (cfTrace) {
        saveCachedGeoDetection(cfTrace);
        return cfTrace;
      }

      // 3. Keyless public CORS IP-geolocation APIs (privacy-safe fallbacks)
      const countryIsResult = await tryJsonEndpoint("https://api.country.is/", "country.is");
      if (countryIsResult) {
        saveCachedGeoDetection(countryIsResult);
        return countryIsResult;
      }

      const ipWhoResult = await tryJsonEndpoint("https://ipwho.is/", "ipwho.is");
      if (ipWhoResult) {
        saveCachedGeoDetection(ipWhoResult);
        return ipWhoResult;
      }

      // All detection providers failed -> safe fallback to South Africa (ZAR)
      if (isBrowser()) {
        try {
          window.sessionStorage.setItem(GEO_FALLBACK_SESSION_KEY, "1");
        } catch {
          // Ignore
        }
      }
      return {
        countryCode: "ZA",
        countryName: "South Africa",
        marketId: DEFAULT_MARKET_ID,
        provider: "fallback",
        detectedAt: Date.now(),
      };
    } finally {
      inFlightDetection = null;
    }
  })();

  return inFlightDetection;
}
