import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowUpRight } from "lucide-react";
import { usePricing } from "@/contexts/PricingContext";
import {
  SERVICE_CATALOG,
  ServiceId,
  resolveServicePackage,
} from "@/config/pricing";

interface Props {
  service: string;
  serviceId?: ServiceId;
  defaultPackageId?: string;
  heading?: string;
  subheading?: string;
}

const ServiceContactForm: React.FC<Props> = ({
  service,
  serviceId,
  defaultPackageId,
  heading = "Request a quote",
  subheading = "Tell us about your project — we reply within 24 hours.",
}) => {
  const { toast } = useToast();
  const {
    market,
    marketId,
    prices,
    detectedCountryCode,
    detectedCountryName,
    detectionSource,
  } = usePricing();

  const serviceDef = serviceId ? SERVICE_CATALOG[serviceId] : undefined;
  const initialPkgId =
    defaultPackageId ||
    serviceDef?.defaultPackageId ||
    serviceDef?.packages[0]?.id ||
    "";

  const [selectedPackageId, setSelectedPackageId] = useState<string>(initialPkgId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  useEffect(() => {
    if (defaultPackageId) {
      setSelectedPackageId(defaultPackageId);
    }
  }, [defaultPackageId]);

  const resolved = serviceId
    ? resolveServicePackage(serviceId, selectedPackageId, marketId)
    : { service: undefined, pkg: undefined, price: "" };

  const handleChange = (field: string, value: string) =>
    setFormData((p) => ({ ...p, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in name, email, and message.",
        variant: "destructive",
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const { sendEmail } = await import("@/lib/emailjs");
      const result = await sendEmail({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        service,
        message: formData.message,
        pricingContext: {
          detectedCountryCode,
          detectedCountryName,
          pricingMarketId: market.id,
          pricingMarketLabel: market.label,
          selectedCurrency: market.currencyCode,
          selectedPackage: resolved.pkg?.name,
          displayedPrice: resolved.price || undefined,
          locationSource: detectionSource,
        },
      });
      if (!result.success) throw new Error();
      toast({
        title: "Message sent",
        description: "Thanks — we'll be in touch within 24 hours.",
      });
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch {
      toast({
        title: "Send failed",
        description: "Please try again or email admin@architeq.co.za.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 lg:p-10 rounded-3xl border border-border/40 bg-card">
      <h3 className="display text-2xl lg:text-3xl font-medium mb-2">{heading}</h3>
      <p className="text-sm text-muted-foreground mb-6">{subheading}</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="detected_country" value={`${detectedCountryName} (${detectedCountryCode})`} />
        <input type="hidden" name="pricing_market" value={market.label} />
        <input type="hidden" name="selected_currency" value={market.currencyCode} />
        <input type="hidden" name="relevant_service" value={service} />
        <input type="hidden" name="selected_package" value={resolved.pkg?.name || ""} />
        <input type="hidden" name="displayed_price" value={resolved.price || ""} />

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="sf-name" className="text-sm">Name *</Label>
            <Input
              id="sf-name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Your full name"
              required
              disabled={isSubmitting}
              className="rounded-xl h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sf-email" className="text-sm">Email *</Label>
            <Input
              id="sf-email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="your@email.com"
              required
              disabled={isSubmitting}
              className="rounded-xl h-11"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sf-phone" className="text-sm">Phone</Label>
          <Input
            id="sf-phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
            placeholder={market.phonePlaceholder}
            disabled={isSubmitting}
            className="rounded-xl h-11"
          />
        </div>

        {serviceDef && serviceDef.packages.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="sf-package" className="text-sm">
              Package ({market.currencyCode})
            </Label>
            <Select
              value={resolved.pkg?.id || selectedPackageId}
              onValueChange={setSelectedPackageId}
              disabled={isSubmitting}
            >
              <SelectTrigger id="sf-package" className="rounded-xl h-11">
                <SelectValue placeholder="Select a package" />
              </SelectTrigger>
              <SelectContent>
                {serviceDef.packages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {pkg.name} — {pkg.getPrice(prices)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div
          data-testid="service-form-pricing-summary"
          className="rounded-xl border border-border/50 bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2 tabular"
        >
          <span>
            Region: <strong className="text-foreground">{market.label}</strong>
            {detectedCountryCode !== market.id ? ` (Detected: ${detectedCountryName})` : ""}
          </span>
          {resolved.price && (
            <span className="font-semibold text-foreground">
              {resolved.pkg?.name}: {resolved.price}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="sf-msg" className="text-sm">Message *</Label>
          <Textarea
            id="sf-msg"
            value={formData.message}
            onChange={(e) => handleChange("message", e.target.value)}
            placeholder="Tell us what you need…"
            rows={5}
            required
            disabled={isSubmitting}
            className="rounded-xl"
          />
        </div>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full h-12 text-sm font-medium bg-foreground text-background hover:bg-foreground/90 gap-2"
        >
          {isSubmitting ? "Sending…" : "Send message"}
          <ArrowUpRight className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
};

export default ServiceContactForm;
