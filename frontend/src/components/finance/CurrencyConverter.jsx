import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { useCurrency } from "@/hooks/useCurrency";
import { formatCurrency } from "@/services/currencyService";

export default function CurrencyConverter({ country, className = "" }) {
  const currency = useCurrency(country);
  const [amount, setAmount] = useState("10000");
  const numeric = Number(amount || 0);
  const local = useMemo(() => currency.toLocal(numeric), [currency, numeric]);

  return (
    <div className={`border-[1.5px] border-senate-border rounded-xl p-4 bg-senate-bg ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={2.5} />
        <span className="text-[10px] font-bold uppercase tracking-widest text-senate-secondary">Currency Converter</span>
      </div>
      <input
        type="number"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        className="input-senate h-10 text-sm"
        min="0"
      />
      <div className="mt-3 text-sm font-bold">
        {formatCurrency(numeric, "USD")} = {formatCurrency(local, currency.currency_code, { locale: currency.locale })}
      </div>
    </div>
  );
}
