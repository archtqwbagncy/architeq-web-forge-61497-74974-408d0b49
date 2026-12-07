import React from "react";
import { Check, ChevronDown, Globe, RotateCcw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MARKET_OPTIONS } from "@/config/pricing";
import { usePricing } from "@/contexts/PricingContext";
import { cn } from "@/lib/utils";

interface LocationSelectorProps {
  variant?: "footer" | "inline";
  className?: string;
}

/**
 * Discreet regional pricing & currency selector matching Architeq's paper-and-ink
 * editorial aesthetic. Allows overriding auto-detected location or resetting back
 * to automatic IP-geolocation detection.
 */
const LocationSelector: React.FC<LocationSelectorProps> = ({
  variant = "footer",
  className,
}) => {
  const {
    market,
    detectedCountryName,
    isManualOverride,
    isDetecting,
    setManualMarket,
    resetToAutoDetection,
  } = usePricing();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid={`location-selector-trigger-${variant}`}
          aria-label={`Pricing location: ${market.label}. Click to change region or currency.`}
          className={cn(
            "inline-flex items-center gap-1.5 text-xs tabular tracking-wider text-muted-foreground hover:text-foreground transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded-sm",
            variant === "inline" &&
              "border border-border/60 bg-background/80 px-2.5 py-1 rounded-full hover:border-foreground/40",
            className
          )}
        >
          <Globe className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>
            Location:{" "}
            <strong className="font-semibold text-foreground">
              {market.label}
            </strong>
          </span>
          <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={variant === "footer" ? "end" : "start"}
        className="w-64"
      >
        <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
          Select Pricing Region
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {MARKET_OPTIONS.map((option) => {
          const isSelected = option.id === market.id;
          return (
            <DropdownMenuItem
              key={option.id}
              data-testid={`location-option-${option.id}`}
              onClick={() => setManualMarket(option.id)}
              className="flex items-center justify-between cursor-pointer text-sm py-2"
            >
              <span>{option.label}</span>
              {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-testid="location-option-reset-auto"
          onClick={() => {
            void resetToAutoDetection();
          }}
          className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground hover:text-foreground py-2"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <div className="flex flex-col">
            <span className="font-medium text-foreground">
              Reset to automatic detection
            </span>
            <span className="text-[11px] text-muted-foreground">
              {isDetecting
                ? "Detecting your region…"
                : isManualOverride
                  ? `Restore auto (${detectedCountryName})`
                  : `Auto-detected: ${detectedCountryName}`}
            </span>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default LocationSelector;
