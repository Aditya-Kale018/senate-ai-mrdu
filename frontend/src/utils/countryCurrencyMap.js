export const countryCurrencyMap = {
  USA: { country: "USA", currency_code: "USD", currency_symbol: "$", locale: "en-US" },
  "United States": { country: "USA", currency_code: "USD", currency_symbol: "$", locale: "en-US" },
  US: { country: "USA", currency_code: "USD", currency_symbol: "$", locale: "en-US" },
  India: { country: "India", currency_code: "INR", currency_symbol: "₹", locale: "en-IN" },
  UK: { country: "UK", currency_code: "GBP", currency_symbol: "£", locale: "en-GB" },
  "United Kingdom": { country: "UK", currency_code: "GBP", currency_symbol: "£", locale: "en-GB" },
  Germany: { country: "Germany", currency_code: "EUR", currency_symbol: "€", locale: "de-DE" },
  France: { country: "France", currency_code: "EUR", currency_symbol: "€", locale: "fr-FR" },
  Japan: { country: "Japan", currency_code: "JPY", currency_symbol: "¥", locale: "ja-JP" },
  Singapore: { country: "Singapore", currency_code: "SGD", currency_symbol: "S$", locale: "en-SG" },
  Australia: { country: "Australia", currency_code: "AUD", currency_symbol: "A$", locale: "en-AU" },
  Canada: { country: "Canada", currency_code: "CAD", currency_symbol: "C$", locale: "en-CA" },
  Brazil: { country: "Brazil", currency_code: "BRL", currency_symbol: "R$", locale: "pt-BR" },
  UAE: { country: "UAE", currency_code: "AED", currency_symbol: "د.إ", locale: "en-AE" },
  "United Arab Emirates": { country: "UAE", currency_code: "AED", currency_symbol: "د.إ", locale: "en-AE" },
  "South Korea": { country: "South Korea", currency_code: "KRW", currency_symbol: "₩", locale: "ko-KR" },
  Korea: { country: "South Korea", currency_code: "KRW", currency_symbol: "₩", locale: "ko-KR" },
};

const aliases = {
  america: "USA",
  "united states of america": "USA",
  england: "UK",
  britain: "UK",
  dubai: "UAE",
  "abu dhabi": "UAE",
  seoul: "South Korea",
};

export const defaultCurrencyContext = countryCurrencyMap.USA;

export function getCurrencyForCountry(country = "") {
  const raw = String(country || "").trim();
  if (!raw) return defaultCurrencyContext;
  if (countryCurrencyMap[raw]) return countryCurrencyMap[raw];

  const lower = raw.toLowerCase();
  if (aliases[lower] && countryCurrencyMap[aliases[lower]]) {
    return countryCurrencyMap[aliases[lower]];
  }

  const matchKey = Object.keys(countryCurrencyMap).find((key) => {
    const normalizedKey = key.toLowerCase();
    return lower === normalizedKey || lower.includes(normalizedKey) || normalizedKey.includes(lower);
  });
  return matchKey ? countryCurrencyMap[matchKey] : defaultCurrencyContext;
}

export function buildCurrencyContext(country) {
  const currency = getCurrencyForCountry(country);
  return {
    country: currency.country,
    currency_code: currency.currency_code,
    currency_symbol: currency.currency_symbol,
    locale: currency.locale,
    usd_currency_code: "USD",
    usd_currency_symbol: "$",
  };
}
