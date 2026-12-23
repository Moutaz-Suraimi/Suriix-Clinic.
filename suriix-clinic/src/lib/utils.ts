export function cn(...inputs: Array<string | false | null | undefined>): string {
  return inputs.filter(Boolean).join(" ");
}

export function formatNumber(value: number, locale: "ar" | "en"): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    numberingSystem: "latn",
  }).format(value);
}

export function formatCurrency(value: number, locale: "ar" | "en"): string {
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    numberingSystem: "latn",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  return locale === "ar" ? `${formatted} ر.س` : `SAR ${formatted}`;
}
