import { Globe } from 'lucide-react'
import { CURRENCY_LIST, type CurrencyCode } from '../data'
import { setCurrency, useCurrency } from '../services'

export function CurrencySwitcher({ className = '', showLabel = false }: { className?: string; showLabel?: boolean }) {
  const currency = useCurrency()

  return (
    <label className={`currency-switcher ${className}`} title="Indicative demo exchange rates">
      <Globe size={14} strokeWidth={1.9} aria-hidden="true" />
      {showLabel && <span className="currency-label">Currency</span>}
      <select
        aria-label="Select display currency"
        value={currency}
        onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
      >
        {CURRENCY_LIST.map((item) => (
          <option key={item.code} value={item.code}>
            {showLabel ? item.label : `${item.code} ${item.symbol}`}
          </option>
        ))}
      </select>
    </label>
  )
}
