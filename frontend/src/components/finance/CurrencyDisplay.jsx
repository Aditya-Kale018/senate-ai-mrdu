import { useMemo } from "react";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/services/currencyService";

function formatShort(amount, currency, locale) {
  const abs = Math.abs(Number(amount) || 0);
  if (currency === "INR" && abs >= 10000000) return `${formatCurrency(amount / 10000000, "INR", { locale, maximumFractionDigits: 1 })} Cr`;
  if (currency === "INR" && abs >= 100000) return `${formatCurrency(amount / 100000, "INR", { locale, maximumFractionDigits: 1 })} L`;
  if (abs >= 1000000) return formatCurrency(amount, currency, { locale, notation: "compact" });
  return formatCurrency(amount, currency, { locale });
}

export default function CurrencyDisplay({
  amount,
  currency = "USD",
  country = "USA",
  localValue,
  usdValue,
  value,
  period,
  dark = false,
  className = "",
}) {
  const currencyState = useCurrency(country);
  const localCode = currencyState.currency_code;

  const computed = useMemo(() => {
    if (localValue || usdValue) {
      const secondary = usdValue && localValue
        ? (String(usdValue).toUpperCase().includes("USD") ? usdValue : `${usdValue} USD`)
        : usdValue || "";
      return { primary: localValue || usdValue, secondary };
    }
    const numeric = Number(amount);
    if (!Number.isFinite(numeric)) return { primary: value || "—", secondary: "" };

    const isLocalInput = String(currency).toUpperCase() === localCode;
    const localAmount = isLocalInput ? numeric : currencyState.toLocal(numeric);
    const usdAmount = isLocalInput ? currencyState.toUSD(numeric) : numeric;
    return {
      primary: formatShort(localAmount, localCode, currencyState.locale),
      secondary: `${formatShort(usdAmount, "USD", "en-US")} USD`,
    };
  }, [amount, currency, currencyState, localCode, localValue, usdValue, value]);

  return (
    <div className={`min-w-0 ${className}`}>
      <div className={`font-bold tracking-tighter leading-none break-words ${dark ? "text-white" : "text-senate-text"}`}>
        {computed.primary}
      </div>
      {computed.secondary && (
        <div className={`mt-1 text-sm font-bold leading-tight break-words ${dark ? "text-white/65" : "text-senate-secondary"}`}>
          ({computed.secondary}){period ? ` ${period}` : ""}
        </div>
      )}
    </div>
  );
}
