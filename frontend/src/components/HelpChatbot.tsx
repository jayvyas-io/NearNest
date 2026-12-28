import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Bot, Send, X } from 'lucide-react'
import { formatMoney, properties, type CurrencyCode } from '../data'
import { useCurrency } from '../services'

type BotLink = { label: string; to: string }
type BotEntry = { id: string; role: 'user' | 'bot'; text: string; links?: BotLink[] }

const QUICK_PROMPTS = [
  'Girls PGs',
  'Boys PGs',
  'Under ₹10,000',
  'Near ITPL',
  'Cheapest stay',
  'How booking works',
  'Compare PGs',
]

function buildReply(rawInput: string, currency: CurrencyCode): Omit<BotEntry, 'id' | 'role'> {
  const input = rawInput.trim().toLowerCase()

  if (input.includes('girl') || input.includes('women') || input.includes('female')) {
    const matches = properties.filter((p) => p.gender === 'Girls PG')
    return {
      text: `I found ${matches.length} sample Girls ${matches.length === 1 ? 'PG' : 'PGs'} starting from ${formatMoney(Math.min(...matches.map((p) => p.rent)), currency)}/month.`,
      links: [
        { label: 'View Girls PGs', to: '/explore?gender=Girls+PG' },
        ...matches.slice(0, 3).map((p) => ({ label: `${p.name} (${formatMoney(p.rent, currency)})`, to: `/pg/${p.id}` })),
      ],
    }
  }

  if (input.includes('boy') || input.includes('men') || input.includes('male')) {
    const matches = properties.filter((p) => p.gender === 'Boys PG')
    return {
      text: `I found ${matches.length} sample Boys ${matches.length === 1 ? 'PG' : 'PGs'} starting from ${formatMoney(Math.min(...matches.map((p) => p.rent)), currency)}/month.`,
      links: [
        { label: 'View Boys PGs', to: '/explore?gender=Boys+PG' },
        ...matches.slice(0, 3).map((p) => ({ label: `${p.name} (${formatMoney(p.rent, currency)})`, to: `/pg/${p.id}` })),
      ],
    }
  }

  if (input.includes('unisex') || input.includes('co-living') || input.includes('coliving')) {
    const matches = properties.filter((p) => p.gender === 'Unisex PG')
    return {
      text: `There are ${matches.length} Unisex/co-living sample options right now.`,
      links: [
        { label: 'View Unisex PGs', to: '/explore?gender=Unisex+PG' },
        ...matches.slice(0, 2).map((p) => ({ label: `${p.name} (${formatMoney(p.rent, currency)})`, to: `/pg/${p.id}` })),
      ],
    }
  }

  const budgetMatch = input.match(/(?:under|below|max|less than)\s*(?:₹|rs\.?|inr)?\s*(\d{4,6})/)
  if (budgetMatch || input.includes('10,000') || input.includes('10000') || input.includes('cheap') || input.includes('budget') || input.includes('affordable')) {
    const cap = budgetMatch ? Number(budgetMatch[1]) : input.includes('10') ? 10000 : Math.min(...properties.map((p) => p.rent)) + 1500
    const sorted = [...properties].filter((p) => p.rent <= cap).sort((a, b) => a.rent - b.rent)
    if (input.includes('cheap') && sorted.length === 0) {
      const cheapest = [...properties].sort((a, b) => a.rent - b.rent)[0]
      return {
        text: `The lowest-rent sample stay is ${cheapest.name} in ${cheapest.locality} at ${formatMoney(cheapest.rent, currency)}/month.`,
        links: [{ label: `Open ${cheapest.name}`, to: `/pg/${cheapest.id}` }, { label: 'Browse all PGs', to: '/explore' }],
      }
    }
    if (sorted.length === 0) {
      const cheapest = [...properties].sort((a, b) => a.rent - b.rent)[0]
      return {
        text: `No sample PGs are under ${formatMoney(cap, currency)}. The most affordable stay is ${cheapest.name} at ${formatMoney(cheapest.rent, currency)}/month.`,
        links: [{ label: `Open ${cheapest.name}`, to: `/pg/${cheapest.id}` }, { label: 'Explore all PGs', to: '/explore' }],
      }
    }
    return {
      text: `Found ${sorted.length} sample ${sorted.length === 1 ? 'stay' : 'stays'} at or under ${formatMoney(cap, currency)}/month.`,
      links: [
        ...sorted.slice(0, 3).map((p) => ({ label: `${p.name} · ${formatMoney(p.rent, currency)}`, to: `/pg/${p.id}` })),
        { label: 'Explore all PGs', to: '/explore' },
      ],
    }
  }

  const areaMatch = ['whitefield', 'koramangala', 'indiranagar', 'hsr layout', 'hsr', 'electronic city', 'itpl', 'christ']
    .find((term) => input.includes(term))
  if (areaMatch) {
    const queryTerm = areaMatch === 'hsr' ? 'HSR Layout' : areaMatch === 'itpl' ? 'ITPL' : areaMatch === 'christ' ? 'Christ' : areaMatch
    const matches = properties.filter((p) =>
      `${p.locality} ${p.nearby} ${p.name}`.toLowerCase().includes(queryTerm.toLowerCase()),
    )
    const linkTo = ['ITPL', 'Christ'].includes(queryTerm)
      ? `/explore?q=${encodeURIComponent(queryTerm)}`
      : `/explore?locality=${encodeURIComponent(matches[0]?.locality || queryTerm)}`
    return {
      text: matches.length > 0
        ? `I found ${matches.length} sample ${matches.length === 1 ? 'PG' : 'PGs'} matching "${queryTerm}".`
        : `No sample stays matched "${queryTerm}" right now.`,
      links: [
        { label: `Search "${queryTerm}"`, to: linkTo },
        ...matches.slice(0, 2).map((p) => ({ label: `${p.name} (${formatMoney(p.rent, currency)})`, to: `/pg/${p.id}` })),
      ],
    }
  }

  if (input.includes('compare')) {
    return {
      text: 'Click "Compare" on up to 4 PG cards in Explore or Home to compare rent, deposits, amenities, reviews, and map locations side by side.',
      links: [
        { label: 'Open Compare PGs', to: '/compare' },
        { label: 'Explore PGs', to: '/explore' },
      ],
    }
  }

  if (input.includes('book') || input.includes('cancel') || input.includes('reserve')) {
    return {
      text: 'Open any PG details page, switch the right-hand card to "Book room", pick your room type and move-in date, and submit a local demo booking request (no payment charged). You can track or cancel requests in My Bookings.',
      links: [
        { label: 'Open My Bookings', to: '/account/bookings' },
        { label: 'Explore PGs', to: '/explore' },
      ],
    }
  }

  if (input.includes('chat') || input.includes('owner') || input.includes('message')) {
    return {
      text: 'On any PG details page, click "Chat with owner" to open a direct local message thread stored in this browser.',
      links: [
        { label: 'Open Messages', to: '/account/messages' },
        { label: 'Explore PGs', to: '/explore' },
      ],
    }
  }

  if (input.includes('cost') || input.includes('calculator') || input.includes('electricity') || input.includes('food')) {
    return {
      text: 'Every PG details page includes a Total Living Cost Calculator covering rent, electricity, food, commute, deposit, and other monthly expenses.',
      links: [{ label: `Try on ${properties[0].name}`, to: `/pg/${properties[0].id}` }],
    }
  }

  return {
    text: 'I am a rule-based demo helper for NearNest. Try asking about "Girls PGs", "Under ₹10,000", "Near ITPL", "Cheapest stay", "Compare PGs", or "How booking works".',
    links: [
      { label: 'Explore PGs', to: '/explore' },
      { label: 'Compare PGs', to: '/compare' },
      { label: 'My Bookings', to: '/account/bookings' },
    ],
  }
}

export function HelpChatbot() {
  const currency = useCurrency()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [entries, setEntries] = useState<BotEntry[]>([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Hi! Ask me about Bangalore PGs, rent budgets, areas like ITPL, comparisons, or how booking works.',
      links: [{ label: 'Explore PGs', to: '/explore' }, { label: 'My Bookings', to: '/account/bookings' }],
    },
  ])
  const scrollEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  useEffect(() => {
    if (open) scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [entries, open])

  const sendPrompt = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const reply = buildReply(trimmed, currency)
    setEntries((current) => [
      ...current,
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, role: 'user', text: trimmed },
      { id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, role: 'bot', ...reply },
    ])
    setInput('')
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    sendPrompt(input)
  }

  return (
    <div className="help-chat-root">
      {open && (
        <section className="help-chat-dialog" role="dialog" aria-modal="false" aria-labelledby="help-chat-title">
          <div className="help-chat-head">
            <div className="help-chat-brand">
              <span className="help-chat-avatar" aria-hidden="true"><Bot size={18} /></span>
              <div>
                <h2 id="help-chat-title">NearNest Assistant (Demo)</h2>
                <small>Rule-based helper · local catalog</small>
              </div>
            </div>
            <button type="button" className="help-chat-close" aria-label="Close assistant" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </div>

          <div className="help-chat-prompts" aria-label="Suggested prompts">
            {QUICK_PROMPTS.map((prompt) => (
              <button type="button" key={prompt} onClick={() => sendPrompt(prompt)}>
                {prompt}
              </button>
            ))}
          </div>

          <div className="help-chat-messages">
            {entries.map((entry) => (
              <div key={entry.id} className={`help-chat-msg ${entry.role}`}>
                <p>{entry.text}</p>
                {entry.links && entry.links.length > 0 && (
                  <div className="help-chat-links">
                    {entry.links.map((link) => (
                      <Link key={`${entry.id}-${link.to}-${link.label}`} to={link.to} onClick={() => setOpen(false)}>
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>

          <form className="help-chat-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about PGs, rent, or booking..."
              aria-label="Ask NearNest assistant"
            />
            <button type="submit" aria-label="Send message" disabled={!input.trim()}>
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="help-chat-fab"
        aria-label={open ? 'Close NearNest help assistant' : 'Open NearNest help assistant'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X size={20} /> : <Bot size={20} />}
        <span>{open ? 'Close' : 'Help'}</span>
      </button>
    </div>
  )
}
