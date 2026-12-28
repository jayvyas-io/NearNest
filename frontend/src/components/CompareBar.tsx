import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, GitCompareArrows, X } from 'lucide-react'
import { clearCompareIds, MAX_COMPARE_ITEMS, removeCompareId, resolvePropertyById, useCompareIds } from '../services'

export function CompareBar() {
  const compareIds = useCompareIds()
  const { pathname } = useLocation()

  if (compareIds.length === 0 || pathname === '/compare') return null

  const items = compareIds.map((id) => resolvePropertyById(id)).filter((item) => item !== undefined)
  if (items.length === 0) return null

  return (
    <aside className="compare-bar" aria-label="Selected PGs for comparison">
      <div className="compare-bar-inner">
        <div className="compare-bar-title">
          <GitCompareArrows size={17} aria-hidden="true" />
          <span>Compare ({items.length}/{MAX_COMPARE_ITEMS})</span>
        </div>
        <div className="compare-bar-chips">
          {items.map((item) => (
            <span className="compare-bar-chip" key={item.id}>
              <span>{item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name} from comparison`}
                onClick={() => removeCompareId(item.id)}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
        <div className="compare-bar-actions">
          <button type="button" className="compare-clear-btn" onClick={clearCompareIds}>
            Clear
          </button>
          <Link className="btn btn-primary compare-go-btn" to="/compare">
            Compare now <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </aside>
  )
}
