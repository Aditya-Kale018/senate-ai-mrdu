import { BadgeDollarSign } from "lucide-react";
import { useCurrency } from "@/hooks/useCurrency";

export default function CurrencyBadge({ country, className = "" }) {
  const currency = useCurrency(country);
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 border-[1.5px] rounded-full text-[10px] font-bold uppercase tracking-widest bg-senate-card text-senate-text border-senate-border ${className}`}>
      <BadgeDollarSign className="w-3 h-3" strokeWidth={2.5} />
      {currency.currency_code} + USD
    </span>
  );
}
