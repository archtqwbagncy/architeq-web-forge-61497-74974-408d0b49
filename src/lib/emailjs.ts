import emailjs from '@emailjs/browser';

const EMAILJS_PUBLIC_KEY =
  import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "rmmnf1GfFjGlRh1cZ";
const EMAILJS_SERVICE_ID =
  import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_n7jkdgc";
const EMAILJS_TEMPLATE_ID =
  import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_m987fnb";

emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

export interface QuotePricingContext {
  detectedCountryCode: string;
  detectedCountryName: string;
  pricingMarketId: string;
  pricingMarketLabel: string;
  selectedCurrency: string;
  selectedPackage?: string;
  displayedPrice?: string;
  locationSource: string;
}

export interface ContactEmailPayload {
  name: string;
  email: string;
  phone?: string;
  service: string;
  message: string;
  pricingContext?: QuotePricingContext;
}

/**
 * Send a contact inquiry via EmailJS to admin@architeq.co.za, including full
 * visitor geolocation, selected pricing market/currency, package, and price context.
 */
export const sendEmail = async (formData: ContactEmailPayload) => {
  if (!EMAILJS_PUBLIC_KEY || !EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID) {
    const error = new Error("EmailJS configuration is missing.");
    console.error(error.message);
    return { success: false, error };
  }

  try {
    const email = formData.email.trim();
    const ctx = formData.pricingContext;
    const baseService = formData.service.trim() || "General Inquiry";

    const serviceSummaryParts = [baseService];
    if (ctx?.selectedPackage) {
      serviceSummaryParts.push(ctx.selectedPackage);
    }
    if (ctx?.displayedPrice) {
      serviceSummaryParts.push(`(${ctx.displayedPrice} · ${ctx.selectedCurrency})`);
    } else if (ctx?.selectedCurrency) {
      serviceSummaryParts.push(`(${ctx.selectedCurrency})`);
    }

    const enrichedService = serviceSummaryParts.join(" — ");

    const metadataLines = ctx
      ? [
          "",
          "---",
          "Visitor Location & Pricing Context:",
          `Detected Country: ${ctx.detectedCountryName} (${ctx.detectedCountryCode})`,
          `Pricing Market: ${ctx.pricingMarketLabel}`,
          `Selected Currency: ${ctx.selectedCurrency}`,
          `Location Source: ${ctx.locationSource}`,
          `Service: ${baseService}`,
          ...(ctx.selectedPackage ? [`Selected Package: ${ctx.selectedPackage}`] : []),
          ...(ctx.displayedPrice ? [`Displayed Price: ${ctx.displayedPrice}`] : []),
        ].join("\n")
      : "";

    const enrichedMessage = `${formData.message.trim()}${metadataLines}`;

    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      {
        from_name: formData.name.trim(),
        from_email: email,
        reply_to: email,
        phone: formData.phone?.trim() || "Not provided",
        service: enrichedService,
        message: enrichedMessage,
        to_email: "admin@architeq.co.za",
        // Structured template parameters in case EmailJS template consumes them directly
        detected_country: ctx
          ? `${ctx.detectedCountryName} (${ctx.detectedCountryCode})`
          : "South Africa (ZA)",
        pricing_market: ctx?.pricingMarketLabel || "South Africa (ZAR)",
        selected_currency: ctx?.selectedCurrency || "ZAR",
        selected_package: ctx?.selectedPackage || "Not specified",
        displayed_price: ctx?.displayedPrice || "Not specified",
        location_source: ctx?.locationSource || "fallback",
      },
      { publicKey: EMAILJS_PUBLIC_KEY }
    );
    return { success: true, response };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error };
  }
};
