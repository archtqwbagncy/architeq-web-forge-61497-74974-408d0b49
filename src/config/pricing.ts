/**
 * Central international pricing database, country-to-currency mapping,
 * and service/package definitions for Architeq Web Agency.
 *
 * All prices across pages, navigation menus, cards, SEO metadata, and forms
 * must be derived from this module. Never use live exchange-rate conversion.
 */

export type CurrencyCode = "ZAR" | "USD" | "GBP" | "EUR" | "AUD" | "CAD";

export type PricingMarketId = "ZA" | "US" | "GB" | "EUR" | "AU" | "CA" | "INTL";

export type ServiceId =
  | "web-design"
  | "custom-email"
  | "saas-mvp"
  | "custom-software"
  | "google-business"
  | "website-care";

export interface MarketConfig {
  id: PricingMarketId;
  label: string;
  shortName: string;
  /** Natural English phrase after "businesses" or "serving", e.g. "in the United States" or "worldwide". */
  regionPhrase: string;
  /** Natural noun phrase after "serving", e.g. "the United States & worldwide" or "clients worldwide". */
  servingPhrase: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  representativeCountryCode: string;
  representativeCountryName: string;
  phonePlaceholder: string;
  phoneExamplePlaceholder: string;
  taxOrBillingLabel: string;
}

export interface MarketPricing {
  webDesign: {
    essential: string;
    starter: string;
    professional: string;
    enterprise: string;
  };
  customEmail: {
    single: string;
    businessStarter: string;
    fullBusiness: string;
    custom: string;
  };
  saasMvp: {
    starterMvp: string;
    growthPlatform: string;
  };
  customSoftware: {
    business: string;
    advanced: string;
  };
  googleBusiness: {
    startingPrice: string;
    fromPrice: string;
  };
  websiteCare: {
    basic: string;
    standard: string;
    premium: string;
  };
}

export interface ServicePackageOption {
  id: string;
  name: string;
  billingType: "once-off" | "monthly" | "custom";
  getPrice: (pricing: MarketPricing) => string;
}

export interface ServiceDefinition {
  id: ServiceId;
  name: string;
  defaultPackageId?: string;
  packages: ServicePackageOption[];
}

export const DEFAULT_MARKET_ID: PricingMarketId = "ZA";

/**
 * Official Eurozone member states (ISO 3166-1 alpha-2) plus microstates with
 * formal monetary agreements adopting EUR as official currency.
 * Explicitly excludes Switzerland (CH), Norway (NO), Denmark (DK), Sweden (SE),
 * Poland (PL), etc. — those fall back to International (USD).
 */
export const EUROZONE_COUNTRY_CODES = new Set<string>([
  "AT", // Austria
  "BE", // Belgium
  "BG", // Bulgaria (joined Eurozone 1 Jan 2026)
  "HR", // Croatia
  "CY", // Cyprus
  "EE", // Estonia
  "FI", // Finland
  "FR", // France
  "DE", // Germany
  "GR", // Greece
  "IE", // Ireland
  "IT", // Italy
  "LV", // Latvia
  "LT", // Lithuania
  "LU", // Luxembourg
  "MT", // Malta
  "NL", // Netherlands
  "PT", // Portugal
  "SK", // Slovakia
  "SI", // Slovenia
  "ES", // Spain
  // Monetary agreement microstates using official Euro
  "AD", // Andorra
  "MC", // Monaco
  "SM", // San Marino
  "VA", // Vatican City
]);

export const MARKETS: Record<PricingMarketId, MarketConfig> = {
  ZA: {
    id: "ZA",
    label: "South Africa (ZAR)",
    shortName: "South Africa",
    regionPhrase: "in South Africa",
    servingPhrase: "SA nationwide",
    currencyCode: "ZAR",
    currencySymbol: "R",
    representativeCountryCode: "ZA",
    representativeCountryName: "South Africa",
    phonePlaceholder: "+27 ...",
    phoneExamplePlaceholder: "+27 12 345 6789",
    taxOrBillingLabel: "Excl. VAT",
  },
  US: {
    id: "US",
    label: "United States (USD)",
    shortName: "United States",
    regionPhrase: "in the United States",
    servingPhrase: "the United States & worldwide",
    currencyCode: "USD",
    currencySymbol: "$",
    representativeCountryCode: "US",
    representativeCountryName: "United States",
    phonePlaceholder: "+1 (555) ...",
    phoneExamplePlaceholder: "+1 (555) 234-5678",
    taxOrBillingLabel: "Fixed price",
  },
  GB: {
    id: "GB",
    label: "United Kingdom (GBP)",
    shortName: "United Kingdom",
    regionPhrase: "in the United Kingdom",
    servingPhrase: "the United Kingdom & worldwide",
    currencyCode: "GBP",
    currencySymbol: "£",
    representativeCountryCode: "GB",
    representativeCountryName: "United Kingdom",
    phonePlaceholder: "+44 ...",
    phoneExamplePlaceholder: "+44 7700 900123",
    taxOrBillingLabel: "Fixed price",
  },
  EUR: {
    id: "EUR",
    label: "Eurozone (EUR)",
    shortName: "Eurozone",
    regionPhrase: "across the Eurozone",
    servingPhrase: "the Eurozone & worldwide",
    currencyCode: "EUR",
    currencySymbol: "€",
    representativeCountryCode: "DE",
    representativeCountryName: "Eurozone",
    phonePlaceholder: "+49 ...",
    phoneExamplePlaceholder: "+49 151 2345 6789",
    taxOrBillingLabel: "Fixed price",
  },
  AU: {
    id: "AU",
    label: "Australia (AUD)",
    shortName: "Australia",
    regionPhrase: "in Australia",
    servingPhrase: "Australia & worldwide",
    currencyCode: "AUD",
    currencySymbol: "A$",
    representativeCountryCode: "AU",
    representativeCountryName: "Australia",
    phonePlaceholder: "+61 ...",
    phoneExamplePlaceholder: "+61 412 345 678",
    taxOrBillingLabel: "Fixed price",
  },
  CA: {
    id: "CA",
    label: "Canada (CAD)",
    shortName: "Canada",
    regionPhrase: "in Canada",
    servingPhrase: "Canada & worldwide",
    currencyCode: "CAD",
    currencySymbol: "C$",
    representativeCountryCode: "CA",
    representativeCountryName: "Canada",
    phonePlaceholder: "+1 ...",
    phoneExamplePlaceholder: "+1 (416) 555-0199",
    taxOrBillingLabel: "Fixed price",
  },
  INTL: {
    id: "INTL",
    label: "International (USD)",
    shortName: "International",
    regionPhrase: "worldwide",
    servingPhrase: "clients worldwide",
    currencyCode: "USD",
    currencySymbol: "$",
    representativeCountryCode: "INTL",
    representativeCountryName: "International",
    phonePlaceholder: "+1 / Intl ...",
    phoneExamplePlaceholder: "+1 555 234 5678",
    taxOrBillingLabel: "Fixed price",
  },
};

/** Ordered options shown in the location selector UI. */
export const MARKET_OPTIONS: MarketConfig[] = [
  MARKETS.ZA,
  MARKETS.US,
  MARKETS.GB,
  MARKETS.EUR,
  MARKETS.AU,
  MARKETS.CA,
  MARKETS.INTL,
];

const USD_PRICING: MarketPricing = {
  webDesign: {
    essential: "$199+",
    starter: "$449+",
    professional: "$899+",
    enterprise: "$1,399+",
  },
  customEmail: {
    single: "$49+",
    businessStarter: "$89+",
    fullBusiness: "$199+",
    custom: "From $299",
  },
  saasMvp: {
    starterMvp: "$1,999+",
    growthPlatform: "$4,999+",
  },
  customSoftware: {
    business: "$2,799+",
    advanced: "$6,499+",
  },
  googleBusiness: {
    startingPrice: "$99+",
    fromPrice: "From $99+",
  },
  websiteCare: {
    basic: "$19/month",
    standard: "$35/month",
    premium: "$55/month",
  },
};

export const PRICING_BY_MARKET: Record<PricingMarketId, MarketPricing> = {
  ZA: {
    webDesign: {
      essential: "R2,000+",
      starter: "R5,000+",
      professional: "R10,000+",
      enterprise: "R15,000+",
    },
    customEmail: {
      single: "R500+",
      businessStarter: "R800+",
      fullBusiness: "R2,000+",
      custom: "Contact us",
    },
    saasMvp: {
      starterMvp: "R25,000+",
      growthPlatform: "R60,000+",
    },
    customSoftware: {
      business: "R35,000+",
      advanced: "R80,000+",
    },
    googleBusiness: {
      startingPrice: "R750+",
      fromPrice: "From R750+",
    },
    websiteCare: {
      basic: "R300/month",
      standard: "R500/month",
      premium: "R700/month",
    },
  },
  US: USD_PRICING,
  GB: {
    webDesign: {
      essential: "£149+",
      starter: "£349+",
      professional: "£699+",
      enterprise: "£1,099+",
    },
    customEmail: {
      single: "£39+",
      businessStarter: "£69+",
      fullBusiness: "£159+",
      custom: "From £249",
    },
    saasMvp: {
      starterMvp: "£1,599+",
      growthPlatform: "£3,999+",
    },
    customSoftware: {
      business: "£2,199+",
      advanced: "£5,199+",
    },
    googleBusiness: {
      startingPrice: "£79+",
      fromPrice: "From £79+",
    },
    websiteCare: {
      basic: "£15/month",
      standard: "£29/month",
      premium: "£45/month",
    },
  },
  EUR: {
    webDesign: {
      essential: "€179+",
      starter: "€399+",
      professional: "€799+",
      enterprise: "€1,249+",
    },
    customEmail: {
      single: "€45+",
      businessStarter: "€79+",
      fullBusiness: "€179+",
      custom: "From €279",
    },
    saasMvp: {
      starterMvp: "€1,899+",
      growthPlatform: "€4,699+",
    },
    customSoftware: {
      business: "€2,599+",
      advanced: "€5,999+",
    },
    googleBusiness: {
      startingPrice: "€89+",
      fromPrice: "From €89+",
    },
    websiteCare: {
      basic: "€17/month",
      standard: "€32/month",
      premium: "€49/month",
    },
  },
  AU: {
    webDesign: {
      essential: "A$299+",
      starter: "A$649+",
      professional: "A$1,299+",
      enterprise: "A$1,999+",
    },
    customEmail: {
      single: "A$69+",
      businessStarter: "A$129+",
      fullBusiness: "A$299+",
      custom: "From A$449",
    },
    saasMvp: {
      starterMvp: "A$2,999+",
      growthPlatform: "A$7,499+",
    },
    customSoftware: {
      business: "A$4,199+",
      advanced: "A$9,999+",
    },
    googleBusiness: {
      startingPrice: "A$149+",
      fromPrice: "From A$149+",
    },
    websiteCare: {
      basic: "A$29/month",
      standard: "A$49/month",
      premium: "A$79/month",
    },
  },
  CA: {
    webDesign: {
      essential: "C$249+",
      starter: "C$599+",
      professional: "C$1,199+",
      enterprise: "C$1,899+",
    },
    customEmail: {
      single: "C$65+",
      businessStarter: "C$119+",
      fullBusiness: "C$279+",
      custom: "From C$419",
    },
    saasMvp: {
      starterMvp: "C$2,799+",
      growthPlatform: "C$6,999+",
    },
    customSoftware: {
      business: "C$3,899+",
      advanced: "C$9,499+",
    },
    googleBusiness: {
      startingPrice: "C$139+",
      fromPrice: "From C$139+",
    },
    websiteCare: {
      basic: "C$25/month",
      standard: "C$45/month",
      premium: "C$75/month",
    },
  },
  INTL: USD_PRICING,
};

export const SERVICE_CATALOG: Record<ServiceId, ServiceDefinition> = {
  "web-design": {
    id: "web-design",
    name: "Web Design",
    defaultPackageId: "professional",
    packages: [
      { id: "essential", name: "Essential", billingType: "once-off", getPrice: (p) => p.webDesign.essential },
      { id: "starter", name: "Starter", billingType: "once-off", getPrice: (p) => p.webDesign.starter },
      { id: "professional", name: "Professional", billingType: "once-off", getPrice: (p) => p.webDesign.professional },
      { id: "enterprise", name: "Enterprise", billingType: "once-off", getPrice: (p) => p.webDesign.enterprise },
    ],
  },
  "custom-email": {
    id: "custom-email",
    name: "Custom Email",
    defaultPackageId: "business-starter",
    packages: [
      { id: "single", name: "Single Email", billingType: "once-off", getPrice: (p) => p.customEmail.single },
      { id: "business-starter", name: "Business Starter", billingType: "once-off", getPrice: (p) => p.customEmail.businessStarter },
      { id: "full-business", name: "Full Business", billingType: "once-off", getPrice: (p) => p.customEmail.fullBusiness },
      { id: "custom", name: "Custom", billingType: "custom", getPrice: (p) => p.customEmail.custom },
    ],
  },
  "saas-mvp": {
    id: "saas-mvp",
    name: "SaaS & MVP",
    defaultPackageId: "starter-mvp",
    packages: [
      { id: "starter-mvp", name: "Starter MVP", billingType: "once-off", getPrice: (p) => p.saasMvp.starterMvp },
      { id: "growth-platform", name: "Growth Platform", billingType: "once-off", getPrice: (p) => p.saasMvp.growthPlatform },
    ],
  },
  "custom-software": {
    id: "custom-software",
    name: "Custom Software",
    defaultPackageId: "business",
    packages: [
      { id: "business", name: "Business Software", billingType: "once-off", getPrice: (p) => p.customSoftware.business },
      { id: "advanced", name: "Advanced Software Solutions", billingType: "once-off", getPrice: (p) => p.customSoftware.advanced },
    ],
  },
  "google-business": {
    id: "google-business",
    name: "Google Business Profile",
    defaultPackageId: "profile-setup",
    packages: [
      { id: "profile-setup", name: "Google Business Profile Setup", billingType: "once-off", getPrice: (p) => p.googleBusiness.fromPrice },
    ],
  },
  "website-care": {
    id: "website-care",
    name: "Website Care & Hosting",
    defaultPackageId: "standard",
    packages: [
      { id: "basic", name: "Basic", billingType: "monthly", getPrice: (p) => p.websiteCare.basic },
      { id: "standard", name: "Standard", billingType: "monthly", getPrice: (p) => p.websiteCare.standard },
      { id: "premium", name: "Premium", billingType: "monthly", getPrice: (p) => p.websiteCare.premium },
    ],
  },
};

export const SERVICE_LIST: ServiceDefinition[] = [
  SERVICE_CATALOG["web-design"],
  SERVICE_CATALOG["custom-email"],
  SERVICE_CATALOG["saas-mvp"],
  SERVICE_CATALOG["custom-software"],
  SERVICE_CATALOG["google-business"],
  SERVICE_CATALOG["website-care"],
];

const MARKET_ID_SET = new Set<string>(["ZA", "US", "GB", "EUR", "AU", "CA", "INTL"]);

export function isPricingMarketId(value: string | null | undefined): value is PricingMarketId {
  return Boolean(value && MARKET_ID_SET.has(value));
}

/**
 * Map an ISO 3166-1 alpha-2 country code (e.g. "ZA", "US", "GB", "DE", "CH")
 * to its pricing market according to Section 4 rules.
 */
export function mapCountryToMarket(countryCode?: string | null): PricingMarketId {
  if (!countryCode) return DEFAULT_MARKET_ID;
  const code = countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || code === "XX" || code === "T1") {
    return DEFAULT_MARKET_ID;
  }
  if (code === "ZA") return "ZA";
  if (code === "US") return "US";
  if (code === "GB" || code === "UK") return "GB";
  if (code === "AU") return "AU";
  if (code === "CA") return "CA";
  if (EUROZONE_COUNTRY_CODES.has(code)) return "EUR";
  return "INTL";
}

export function getPricingForMarket(marketId: PricingMarketId): MarketPricing {
  return PRICING_BY_MARKET[marketId] ?? PRICING_BY_MARKET[DEFAULT_MARKET_ID];
}

export function formatFromPrice(price: string): string {
  if (!price) return "";
  if (price.toLowerCase() === "contact us" || price.toLowerCase().startsWith("from ")) {
    return price;
  }
  return `From ${price}`;
}

/**
 * Resolve a package option and its formatted price for a service + package ID.
 */
export function resolveServicePackage(
  serviceId: ServiceId | string | undefined,
  packageId: string | undefined,
  marketId: PricingMarketId
): {
  service: ServiceDefinition | undefined;
  pkg: ServicePackageOption | undefined;
  price: string;
} {
  if (!serviceId || !(serviceId in SERVICE_CATALOG)) {
    return { service: undefined, pkg: undefined, price: "" };
  }
  const service = SERVICE_CATALOG[serviceId as ServiceId];
  const pricing = getPricingForMarket(marketId);
  const pkg =
    service.packages.find((item) => item.id === packageId) ??
    service.packages.find((item) => item.id === service.defaultPackageId) ??
    service.packages[0];
  return {
    service,
    pkg,
    price: pkg ? pkg.getPrice(pricing) : "",
  };
}

/** Build a pre-populated `/contact` URL preserving service & package selection. */
export function buildQuotePath(service: ServiceId, pkg?: string): string {
  const params = new URLSearchParams({ service });
  if (pkg) params.set("package", pkg);
  return `/contact?${params.toString()}`;
}

const KNOWN_COUNTRY_NAMES: Record<string, string> = {
  ZA: "South Africa",
  US: "United States",
  GB: "United Kingdom",
  AU: "Australia",
  CA: "Canada",
  DE: "Germany",
  FR: "France",
  ES: "Spain",
  IT: "Italy",
  NL: "Netherlands",
  BE: "Belgium",
  AT: "Austria",
  IE: "Ireland",
  PT: "Portugal",
  FI: "Finland",
  GR: "Greece",
  LU: "Luxembourg",
  SK: "Slovakia",
  SI: "Slovenia",
  EE: "Estonia",
  LV: "Latvia",
  LT: "Lithuania",
  CY: "Cyprus",
  MT: "Malta",
  HR: "Croatia",
  BG: "Bulgaria",
  CH: "Switzerland",
  NO: "Norway",
  DK: "Denmark",
  SE: "Sweden",
  PL: "Poland",
  INTL: "International",
};

/** Resolve a human-readable English country name from an ISO 3166-1 alpha-2 code. */
export function getCountryDisplayName(countryCode?: string | null): string {
  if (!countryCode) return "South Africa";
  const normalized = countryCode.trim().toUpperCase();
  if (KNOWN_COUNTRY_NAMES[normalized]) {
    return KNOWN_COUNTRY_NAMES[normalized];
  }
  if (/^[A-Z]{2}$/.test(normalized) && typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
    try {
      const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
      const resolved = displayNames.of(normalized);
      if (resolved && resolved !== normalized) return resolved;
    } catch {
      // Fallback below
    }
  }
  return normalized;
}
