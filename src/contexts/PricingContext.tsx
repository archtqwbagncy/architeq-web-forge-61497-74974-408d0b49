import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  MARKETS,
  MarketConfig,
  MarketPricing,
  PricingMarketId,
  getPricingForMarket,
  mapCountryToMarket,
} from "@/config/pricing";
import {
  DetectionSource,
  clearManualMarketPreference,
  detectVisitorLocation,
  getInitialLocationSnapshot,
  saveManualMarketPreference,
} from "@/lib/geolocation";

interface PricingContextValue {
  market: MarketConfig;
  marketId: PricingMarketId;
  prices: MarketPricing;
  detectedCountryCode: string;
  detectedCountryName: string;
  detectedMarketId: PricingMarketId;
  isManualOverride: boolean;
  isDetecting: boolean;
  detectionSource: DetectionSource;
  isSouthAfrica: boolean;
  phoneDisplay: string;
  phoneHref: string;
  setManualMarket: (nextMarketId: PricingMarketId) => void;
  resetToAutoDetection: () => Promise<void>;
}

const PricingContext = createContext<PricingContextValue | undefined>(undefined);

export const PricingProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [snapshot] = useState(() => getInitialLocationSnapshot());

  const [marketId, setMarketId] = useState<PricingMarketId>(snapshot.marketId);
  const [detectedCountryCode, setDetectedCountryCode] = useState<string>(
    snapshot.detectedCountryCode
  );
  const [detectedCountryName, setDetectedCountryName] = useState<string>(
    snapshot.detectedCountryName
  );
  const [isManualOverride, setIsManualOverride] = useState<boolean>(
    snapshot.isManualOverride
  );
  const [detectionSource, setDetectionSource] = useState<DetectionSource>(
    snapshot.source
  );
  const [isDetecting, setIsDetecting] = useState<boolean>(
    snapshot.needsAsyncDetection
  );

  // Run automatic geolocation once on initial visit if not already cached/overridden
  useEffect(() => {
    if (!snapshot.needsAsyncDetection) return;

    let active = true;
    setIsDetecting(true);

    detectVisitorLocation()
      .then((result) => {
        if (!active) return;
        setDetectedCountryCode(result.countryCode);
        setDetectedCountryName(result.countryName);

        setIsManualOverride((currentManual) => {
          if (!currentManual) {
            setMarketId(result.marketId);
            setDetectionSource(
              result.provider === "fallback" ? "fallback" : "ip-geo"
            );
          }
          return currentManual;
        });
      })
      .finally(() => {
        if (active) setIsDetecting(false);
      });

    return () => {
      active = false;
    };
  }, [snapshot.needsAsyncDetection]);

  const setManualMarket = useCallback((nextMarketId: PricingMarketId) => {
    saveManualMarketPreference(nextMarketId);
    setMarketId(nextMarketId);
    setIsManualOverride(true);
    setDetectionSource("manual");
  }, []);

  const resetToAutoDetection = useCallback(async () => {
    clearManualMarketPreference();
    setIsManualOverride(false);
    setIsDetecting(true);
    try {
      const result = await detectVisitorLocation({ forceRefresh: true });
      setDetectedCountryCode(result.countryCode);
      setDetectedCountryName(result.countryName);
      setMarketId(result.marketId);
      setDetectionSource(result.provider === "fallback" ? "fallback" : "ip-geo");
    } finally {
      setIsDetecting(false);
    }
  }, []);

  const market = MARKETS[marketId] ?? MARKETS.ZA;
  const prices = getPricingForMarket(market.id);
  const detectedMarketId = mapCountryToMarket(detectedCountryCode);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.pricingMarket = market.id;
      document.documentElement.dataset.currency = market.currencyCode;
      document.documentElement.dataset.detectedCountry = detectedCountryCode;
    }
  }, [market.id, market.currencyCode, detectedCountryCode]);

  const value = useMemo<PricingContextValue>(() => {
    const isSouthAfrica = market.id === "ZA";
    return {
      market,
      marketId: market.id,
      prices,
      detectedCountryCode,
      detectedCountryName,
      detectedMarketId,
      isManualOverride,
      isDetecting,
      detectionSource,
      isSouthAfrica,
      phoneDisplay: isSouthAfrica ? "069 490 0189" : "+27 69 490 0189",
      phoneHref: isSouthAfrica ? "tel:0694900189" : "tel:+27694900189",
      setManualMarket,
      resetToAutoDetection,
    };
  }, [
    market,
    prices,
    detectedCountryCode,
    detectedCountryName,
    detectedMarketId,
    isManualOverride,
    isDetecting,
    detectionSource,
    setManualMarket,
    resetToAutoDetection,
  ]);

  return (
    <PricingContext.Provider value={value}>{children}</PricingContext.Provider>
  );
};

export function usePricing(): PricingContextValue {
  const ctx = useContext(PricingContext);
  if (!ctx) {
    throw new Error("usePricing must be used within a PricingProvider");
  }
  return ctx;
}
