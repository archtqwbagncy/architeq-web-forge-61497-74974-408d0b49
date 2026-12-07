const EUROZONE_CODES = new Set([
  "AT", "BE", "BG", "HR", "CY", "EE", "FI", "FR", "DE", "GR",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES",
  "AD", "MC", "SM", "VA",
]);

const VALID_MARKETS = new Set(["ZA", "US", "GB", "EUR", "AU", "CA", "INTL"]);

const EDGE_MARKET_META = {
  ZA: { currencyCode: "ZAR", priceRange: "R2,000 - R15,000+", startingWebDesign: "R2,000+", label: "South Africa" },
  US: { currencyCode: "USD", priceRange: "$199 - $1,399+", startingWebDesign: "$199+", label: "United States" },
  GB: { currencyCode: "GBP", priceRange: "£149 - £1,099+", startingWebDesign: "£149+", label: "United Kingdom" },
  EUR: { currencyCode: "EUR", priceRange: "€179 - €1,249+", startingWebDesign: "€179+", label: "Eurozone" },
  AU: { currencyCode: "AUD", priceRange: "A$299 - A$1,999+", startingWebDesign: "A$299+", label: "Australia" },
  CA: { currencyCode: "CAD", priceRange: "C$249 - C$1,899+", startingWebDesign: "C$249+", label: "Canada" },
  INTL: { currencyCode: "USD", priceRange: "$199 - $1,399+", startingWebDesign: "$199+", label: "International" },
};

function mapCountryToMarket(countryCode) {
  if (!countryCode || countryCode === "XX" || countryCode === "T1") return "ZA";
  if (countryCode === "ZA") return "ZA";
  if (countryCode === "US") return "US";
  if (countryCode === "GB" || countryCode === "UK") return "GB";
  if (countryCode === "AU") return "AU";
  if (countryCode === "CA") return "CA";
  if (EUROZONE_CODES.has(countryCode)) return "EUR";
  return "INTL";
}

function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

class JsonLdRewriter {
  constructor(meta) {
    this.meta = meta;
    this.buffer = "";
  }
  element(el) {
    if (el.getAttribute("type") === "application/ld+json") {
      this.active = true;
      this.buffer = "";
    } else {
      this.active = false;
    }
  }
  text(chunk) {
    if (!this.active) return;
    this.buffer += chunk.text;
    if (chunk.lastInTextNode) {
      try {
        const parsed = JSON.parse(this.buffer);
        if (parsed && typeof parsed === "object" && parsed.priceRange) {
          parsed.priceRange = this.meta.priceRange;
          if (this.meta.currencyCode !== "ZAR") {
            parsed.areaServed = this.meta.label;
          }
          chunk.replace(JSON.stringify(parsed));
          return;
        }
      } catch {
        // Keep original JSON-LD if parsing fails
      }
    } else {
      chunk.remove();
    }
  }
}

/**
 * Cloudflare Pages Middleware: injects edge-detected visitor geolocation into
 * the initial HTML `<head>` so React renders the exact local currency synchronously
 * on first paint without flash or redundant geolocation API requests.
 */
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/cdn-cgi/") ||
    /\.[a-z0-9]+$/i.test(url.pathname)
  ) {
    return context.next();
  }

  const response = await context.next();
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("text/html")) {
    return response;
  }

  const rawCountry =
    (request.cf && typeof request.cf.country === "string" && request.cf.country) ||
    request.headers.get("cf-ipcountry") ||
    "";
  const normalized = rawCountry.trim().toUpperCase();
  const isValid = /^[A-Z]{2}$/.test(normalized) && normalized !== "XX" && normalized !== "T1";
  const detectedCountryCode = isValid ? normalized : "ZA";
  const detectedMarketId = mapCountryToMarket(detectedCountryCode);

  const manualCookie = readCookie(request.headers.get("cookie") || "", "architeq_manual_market");
  const effectiveMarketId = VALID_MARKETS.has(manualCookie) ? manualCookie : detectedMarketId;
  const meta = EDGE_MARKET_META[effectiveMarketId] || EDGE_MARKET_META.ZA;

  const geoPayload = JSON.stringify({
    countryCode: detectedCountryCode,
    marketId: detectedMarketId,
    source: isValid ? "edge" : "fallback",
  });

  const rewritten = new HTMLRewriter()
    .on("head", {
      element(el) {
        el.prepend(`<script>window.__ARCHITEQ_GEO__=${geoPayload};</script>`, { html: true });
      },
    })
    .on('script[type="application/ld+json"]', new JsonLdRewriter(meta))
    .on("meta[name='description'], meta[property='og:description'], meta[name='twitter:description']", {
      element(el) {
        if (effectiveMarketId !== "ZA") {
          const content = el.getAttribute("content");
          if (content && content.includes("South African")) {
            el.setAttribute(
              "content",
              `Lead-generating websites for businesses in ${meta.label} and worldwide. Fixed price from ${meta.startingWebDesign}, live in 7 days.`
            );
          }
        }
      },
    })
    .transform(response);

  const headers = new Headers(rewritten.headers);
  headers.set("Vary", "CF-IPCountry, Cookie");
  headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  return new Response(rewritten.body, {
    status: rewritten.status,
    statusText: rewritten.statusText,
    headers,
  });
}
