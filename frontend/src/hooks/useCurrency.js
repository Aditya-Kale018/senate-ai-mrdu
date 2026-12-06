import { useCallback, useEffect, useMemo, useState } from "react";
import { buildCurrencyContext } from "@/utils/countryCurrencyMap";
import { CACHE_TTL_MS, convertCurrency, formatCurrency, getCachedExchangeRate, getExchangeRate } from "@/services/currencyService";

export function useCurrency(country = "USA") {
  const context = useMemo(() => buildCurrencyContext(country), [country]);
  const [rate, setRate] = useState(() => getCachedExchangeRate("USD", context.currency_code));
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const nextRate = await getExchangeRate("USD", context.currency_code);
      setRate(nextRate);
      setStatus("ready");
      return nextRate;
    } catch (err) {
      setError(err);
      setRate(getCachedExchangeRate("USD", context.currency_code));
      setStatus("fallback");
      return getCachedExchangeRate("USD", context.currency_code);
    }
  }, [context.currency_code]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, CACHE_TTL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const toLocal = useCallback((usdAmount) => Number(usdAmount || 0) * rate, [rate]);
  const toUSD = useCallback((localAmount) => Number(localAmount || 0) / (rate || 1), [rate]);

  return {
    ...context,
    exchangeRate: rate,
    status,
    error,
    refresh,
    getExchangeRate,
    convertCurrency,
    formatCurrency,
    toLocal,
    toUSD,
  };
}
