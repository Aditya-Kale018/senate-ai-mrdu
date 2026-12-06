import { getCurrencyForCountry } from "@/utils/countryCurrencyMap";

const CACHE_KEY = "nova_exchange_rates";
const CACHE_TTL_MS = 60 * 60 * 1000;
const API_BASE = "https://open.er-api.com/v6/latest";

const fallbackRates = {
  USD: 1,
  INR: 85.8,
  GBP: 0.73,
  EUR: 0.92,
  JPY: 156,
  SGD: 1.35,
  AUD: 1.52,
  CAD: 1.36,
  BRL: 5.45,
  AED: 3.67,
  KRW: 1380,
};

let memoryCache = null;

function readCache() {
  if (memoryCache) return memoryCache;
  try {
    memoryCache = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    return memoryCache;
  } catch {
    return null;
  }
}

function writeCache(cache) {
  memoryCache = cache;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore private-mode storage failures; memory cache still works.
  }
}

function getCachedBase(baseCurrency) {
  const cache = readCache();
  return cache?.[baseCurrency] || null;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchRates(baseCurrency, attempt = 0) {
  const response = await fetch(`${API_BASE}/${encodeURIComponent(baseCurrency)}`);
  if (!response.ok) throw new Error(`Exchange rate request failed: ${response.status}`);
  const payload = await response.json();
  if (payload?.result === "error" || !payload?.rates) {
    throw new Error(payload?.["error-type"] || "Exchange rate payload was invalid");
  }
  return payload.rates;
}

export async function getExchangeRate(fromCurrency = "USD", toCurrency = "USD") {
  const from = String(fromCurrency || "USD").toUpperCase();
  const to = String(toCurrency || "USD").toUpperCase();
  if (from === to) return 1;

  const cached = getCachedBase(from);
  if (cached?.rates?.[to] && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.rates[to];
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const rates = await fetchRates(from, attempt);
      const nextCache = { ...(readCache() || {}), [from]: { timestamp: Date.now(), rates } };
      writeCache(nextCache);
      return rates[to];
    } catch (error) {
      if (attempt < 2) await sleep(350 * (attempt + 1));
    }
  }

  const lastKnown = getCachedBase(from)?.rates?.[to];
  if (lastKnown) return lastKnown;

  const usdToFrom = fallbackRates[from];
  const usdToTo = fallbackRates[to];
  if (usdToFrom && usdToTo) return usdToTo / usdToFrom;
  return 1;
}

export async function convertCurrency(amount, from = "USD", to = "USD") {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 0;
  const rate = await getExchangeRate(from, to);
  return numeric * rate;
}

export function formatCurrency(amount, currency = "USD", options = {}) {
  const code = String(currency || "USD").toUpperCase();
  const info = getCurrencyForCountry(options.country || "");
  const locale = options.locale || (info.currency_code === code ? info.locale : "en-US");
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return "—";

  const maximumFractionDigits = options.maximumFractionDigits ?? (["JPY", "KRW", "INR"].includes(code) ? 0 : numeric >= 1000 ? 0 : 2);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    notation: options.notation || "standard",
    maximumFractionDigits,
  }).format(numeric);
}

export function getCachedExchangeRate(fromCurrency = "USD", toCurrency = "USD") {
  const from = String(fromCurrency || "USD").toUpperCase();
  const to = String(toCurrency || "USD").toUpperCase();
  if (from === to) return 1;
  const cached = getCachedBase(from)?.rates?.[to];
  if (cached) return cached;
  const usdToFrom = fallbackRates[from];
  const usdToTo = fallbackRates[to];
  return usdToFrom && usdToTo ? usdToTo / usdToFrom : 1;
}

export { CACHE_TTL_MS };
