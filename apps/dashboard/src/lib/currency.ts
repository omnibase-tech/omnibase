type CurrencyCode = "USD" | "EUR" | "GBP" | "JPY";

interface FormatPriceOptions {
	currency?: CurrencyCode;
	locale?: string;
	maximumFractionDigits?: number;
}

export default function formatPrice(
	amount: number,
	{
		currency = "USD",
		locale = "en-US",
		maximumFractionDigits,
	}: FormatPriceOptions = {},
): string {
	return new Intl.NumberFormat(locale, {
		style: "currency",
		currency: currency,
		maximumFractionDigits,
	}).format(amount / 100);
}
