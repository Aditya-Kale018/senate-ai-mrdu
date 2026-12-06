import { RefreshCw } from "lucide-react";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/services/currencyService";

export default function ExchangeRateChip({ country, className = "" }) {
  const currency = useCurrency(country);
  return (
    <button type="button" onClick={currency.refresh} className={`inline-flex items-center gap-2 text-xs font-bold px-3 py-2 border-[1.5px] border-senate-border rounded-xl bg-senate-bg ${className}`}>
      <RefreshCw className={`w-3.5 h-3.5 ${currency.status === "loading" ? "animate-spin" : ""}`} strokeWidth={2.5} />
      1 USD = {formatCurrency(currency.exchangeRate, currency.currency_code, { locale: currency.locale })}
    </button>
  );
}
