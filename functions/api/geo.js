const EUROZONE_CODES = new Set([
  "AT", "BE", "BG", "HR", "CY", "EE", "FI", "FR", "DE", "GR",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "SK", "SI", "ES",
  "AD", "MC", "SM", "VA",
]);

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

function currencyForMarket(marketId) {
  switch (marketId) {
    case "ZA": return "ZAR";
    case "GB": return "GBP";
    case "EUR": return "EUR";
    case "AU": return "AUD";
    case "CA": return "CAD";
    case "US":
    case "INTL":
    default:
      return "USD";
  }
}

/**
 * Cloudflare Pages /api/geo endpoint reading edge geolocation (`request.cf.country` / `cf-ipcountry`).
 * Never exposes API keys and always falls back cleanly to South Africa (ZA / ZAR).
 */
export async function onRequestGet(context) {
  const { request } = context;
  const rawCountry =
    (request.cf && typeof request.cf.country === "string" && request.cf.country) ||
    request.headers.get("cf-ipcountry") ||
    "";
  const normalized = rawCountry.trim().toUpperCase();
  const isValid = /^[A-Z]{2}$/.test(normalized) && normalized !== "XX" && normalized !== "T1";
  const countryCode = isValid ? normalized : "ZA";
  const marketId = mapCountryToMarket(countryCode);

  return new Response(
    JSON.stringify({
      countryCode,
      marketId,
      currencyCode: currencyForMarket(marketId),
      fallback: !isValid,
      source: "cloudflare-edge",
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Vary: "CF-IPCountry",
      },
    }
  );
}
