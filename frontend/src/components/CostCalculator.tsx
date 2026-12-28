import { useState } from 'react'
import { Calculator, RotateCcw } from 'lucide-react'
import { convertFromINR, convertToINR, CURRENCIES, formatMoney } from '../data'
import { useCurrency } from '../services'

type CostValuesINR = {
  rent: number
  electricity: number
  food: number
  transport: number
  other: number
  deposit: number
}

const defaultCosts = (rentINR: number, depositINR: number, foodIncluded: boolean): CostValuesINR => ({
  rent: rentINR,
  electricity: 1200,
  food: foodIncluded ? 0 : 4500,
  transport: 1500,
  other: 800,
  deposit: depositINR,
})

const SEGMENTS: { key: Exclude<keyof CostValuesINR, 'deposit'>; label: string; color: string }[] = [
  { key: 'rent', label: 'Rent', color: '#ff5a5f' },
  { key: 'food', label: 'Food', color: '#008a65' },
  { key: 'electricity', label: 'Electricity', color: '#e69500' },
  { key: 'transport', label: 'Transport', color: '#3b82f6' },
  { key: 'other', label: 'Other', color: '#717171' },
]

export function CostCalculator({
  rentINR,
  depositINR,
  foodIncluded,
  roomType,
}: {
  rentINR: number
  depositINR: number
  foodIncluded: boolean
  roomType: string
}) {
  const currency = useCurrency()
  const currencyCfg = CURRENCIES[currency]
  const [costs, setCosts] = useState<CostValuesINR>(() => defaultCosts(rentINR, depositINR, foodIncluded))

  const updateField = (key: keyof CostValuesINR, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : Number(rawValue)
    if (!Number.isFinite(parsed) || parsed < 0) return
    const nextINR = currency === 'INR' ? Math.round(parsed) : convertToINR(parsed, currency)
    setCosts((prev) => ({ ...prev, [key]: nextINR }))
  }

  const displayVal = (amountINR: number) => String(currency === 'INR' ? Math.round(amountINR) : convertFromINR(amountINR, currency))

  const monthlyTotal = costs.rent + costs.electricity + costs.food + costs.transport + costs.other
  const firstMonthTotal = monthlyTotal + costs.deposit

  const reset = () => setCosts(defaultCosts(rentINR, depositINR, foodIncluded))

  return (
    <section className="detail-section cost-calc-section" id="cost-calculator">
      <div className="cost-calc-head">
        <div>
          <h2><Calculator size={19} aria-hidden="true" /> Total living cost calculator</h2>
          <p className="muted">Estimate your real monthly spend for {roomType}. {currency !== 'INR' ? 'Converted with indicative demo FX rates.' : 'Edit any field to match your routine.'}</p>
        </div>
        <button type="button" className="cost-calc-reset" onClick={reset}>
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
      </div>

      <div className="cost-calc-grid">
        <label className="cost-calc-field">
          <span>Monthly rent ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.rent)}
            onChange={(event) => updateField('rent', event.target.value)}
          />
        </label>
        <label className="cost-calc-field">
          <span>Electricity / utilities ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.electricity)}
            onChange={(event) => updateField('electricity', event.target.value)}
          />
        </label>
        <label className="cost-calc-field">
          <span>Food / meals ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.food)}
            onChange={(event) => updateField('food', event.target.value)}
          />
          {foodIncluded && <small>Meals marked included in this PG</small>}
        </label>
        <label className="cost-calc-field">
          <span>Transport / commute ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.transport)}
            onChange={(event) => updateField('transport', event.target.value)}
          />
        </label>
        <label className="cost-calc-field">
          <span>Other expenses ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.other)}
            onChange={(event) => updateField('other', event.target.value)}
          />
        </label>
        <label className="cost-calc-field">
          <span>Security deposit ({currencyCfg.symbol})</span>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={displayVal(costs.deposit)}
            onChange={(event) => updateField('deposit', event.target.value)}
          />
          <small>One-time refundable move-in amount</small>
        </label>
      </div>

      <div className="cost-calc-summary">
        <div className="cost-summary-card">
          <span>Estimated monthly cost</span>
          <strong>{formatMoney(monthlyTotal, currency)}</strong>
          <small>Rent + utilities + food + commute + other</small>
        </div>
        <div className="cost-summary-card">
          <span>One-time deposit</span>
          <strong>{formatMoney(costs.deposit, currency)}</strong>
          <small>Paid once at move-in</small>
        </div>
        <div className="cost-summary-card primary">
          <span>First-month move-in total</span>
          <strong>{formatMoney(firstMonthTotal, currency)}</strong>
          <small>Estimated monthly + security deposit</small>
        </div>
      </div>

      {monthlyTotal > 0 && (
        <div className="cost-breakdown">
          <div className="cost-breakdown-bar" role="img" aria-label="Monthly cost share breakdown">
            {SEGMENTS.map((seg) => {
              const value = costs[seg.key]
              if (value <= 0) return null
              const pct = (value / monthlyTotal) * 100
              return (
                <span
                  key={seg.key}
                  style={{ width: `${pct}%`, background: seg.color }}
                  title={`${seg.label}: ${formatMoney(value, currency)} (${Math.round(pct)}%)`}
                />
              )
            })}
          </div>
          <div className="cost-breakdown-legend">
            {SEGMENTS.map((seg) => {
              const value = costs[seg.key]
              const pct = Math.round((value / monthlyTotal) * 100)
              return (
                <span key={seg.key}>
                  <i style={{ background: seg.color }} aria-hidden="true" />
                  {seg.label}: {formatMoney(value, currency)} ({pct}%)
                </span>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
