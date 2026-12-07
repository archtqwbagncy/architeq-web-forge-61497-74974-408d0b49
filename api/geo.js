export const config = {
  runtime: "edge",
};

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
    default: return "USD";
  }
}

/**
 * Optional Vercel Edge endpoint (`/api/geo`) using `x-vercel-ip-country`
 * or `cf-ipcountry` request headers with zero external API keys.
 */
export default function handler(request) {
  const rawCountry =
    request.headers.get("x-vercel-ip-country") ||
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
      source: "vercel-edge",
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
