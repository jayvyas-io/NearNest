import { Link } from 'react-router-dom'
import { ArrowRight, Check, GitCompareArrows, House, MapPin, Minus, Trash2 } from 'lucide-react'
import { InteractiveMap } from '../components/InteractiveMap'
import { Footer, Header } from '../components/SiteShell'
import { formatMoney, type Property } from '../data'
import { clearCompareIds, removeCompareId, resolvePropertyById, useCompareIds, useCurrency, useReviews } from '../services'

function estimatedMonthlyCost(property: Property): number {
  const utilities = 1200
  const food = property.food ? 0 : 4500
  return property.rent + utilities + food
}

export default function ComparePage() {
  const compareIds = useCompareIds()
  const currency = useCurrency()
  const allReviews = useReviews()
  const items = compareIds.map((id) => resolvePropertyById(id)).filter((item): item is Property => Boolean(item))

  const ratingLabel = (propertyId: string) => {
    const propertyReviews = allReviews.filter((item) => item.propertyId === propertyId)
    if (propertyReviews.length === 0) return null
    const avg = propertyReviews.reduce((sum, item) => sum + item.rating, 0) / propertyReviews.length
    return `${avg.toFixed(1)} ★ (${propertyReviews.length} demo)`
  }

  const allAmenities = Array.from(new Set(items.flatMap((property) => property.amenities))).sort()

  return (
    <>
      <Header />
      <main className="compare-page">
        <div className="compare-head">
          <div>
            <p className="eyebrow">SIDE-BY-SIDE</p>
            <h1>Compare PGs</h1>
            <p className="section-subtitle">
              Compare monthly rent, deposits, locations, amenities, and estimated costs side by side.
              {currency !== 'INR' && ' Values shown in indicative demo FX rates.'}
            </p>
          </div>
          {items.length > 0 && (
            <div className="compare-head-actions">
              <Link className="btn btn-outline" to="/explore">Add more PGs</Link>
              <button type="button" className="btn btn-outline" onClick={clearCompareIds}>
                <Trash2 size={15} aria-hidden="true" /> Clear all
              </button>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="empty-state saved-empty">
            <span className="empty-heart"><GitCompareArrows /></span>
            <h2>No PGs selected to compare</h2>
            <p>Click <strong>Compare</strong> on up to 4 PG cards to evaluate them side by side.</p>
            <Link className="btn btn-primary" to="/explore">
              Explore PGs <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            {items.length === 1 && (
              <div className="compare-single-note" role="status">
                <span>Add at least one more PG from Explore to compare side by side.</span>
                <Link className="text-link" to="/explore">Browse PGs <ArrowRight size={14} /></Link>
              </div>
            )}

            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th className="compare-sticky-col">Property</th>
                    {items.map((property) => (
                      <th key={property.id}>
                        <div className="compare-col-head">
                          <Link className="compare-thumb" to={`/pg/${property.id}`}>
                            {property.image ? (
                              <img src={property.image} alt={`${property.name} accommodation`} />
                            ) : (
                              <House size={22} aria-hidden="true" />
                            )}
                          </Link>
                          <div className="compare-col-meta">
                            <Link to={`/pg/${property.id}`}>{property.name}</Link>
                            <small>{property.locality}, {property.city}</small>
                          </div>
                          <button
                            type="button"
                            className="compare-remove-btn"
                            aria-label={`Remove ${property.name} from comparison`}
                            onClick={() => removeCompareId(property.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="compare-sticky-col">Monthly rent</th>
                    {items.map((property) => (
                      <td key={property.id}><strong>{formatMoney(property.rent, currency)}</strong> / mo</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Security deposit</th>
                    {items.map((property) => (
                      <td key={property.id}>{formatMoney(property.deposit, currency)}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Est. monthly cost*</th>
                    {items.map((property) => (
                      <td key={property.id}>{formatMoney(estimatedMonthlyCost(property), currency)} / mo</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Location</th>
                    {items.map((property) => (
                      <td key={property.id}>
                        <span className="compare-loc">
                          <MapPin size={13} aria-hidden="true" />
                          <span>{property.address ? `${property.address}, ` : ''}{property.locality}, {property.city} {property.pinCode}</span>
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Region</th>
                    {items.map((property) => (
                      <td key={property.id}>{property.state}, {property.country}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Landmark & distance</th>
                    {items.map((property) => (
                      <td key={property.id}>{property.distance} km to {property.nearby}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Room type</th>
                    {items.map((property) => (
                      <td key={property.id}>{property.room}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Gender policy</th>
                    {items.map((property) => (
                      <td key={property.id}>{property.gender}</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Availability</th>
                    {items.map((property) => (
                      <td key={property.id}>{property.availability} ({property.beds} beds left)</td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Meals included</th>
                    {items.map((property) => (
                      <td key={property.id}>
                        {property.food ? (
                          <span className="compare-yes"><Check size={14} aria-hidden="true" /> Yes</span>
                        ) : (
                          <span className="compare-no"><Minus size={14} aria-hidden="true" /> No</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="compare-sticky-col">Ratings</th>
                    {items.map((property) => {
                      const label = ratingLabel(property.id)
                      return (
                        <td key={property.id}>
                          {label ? <strong>{label}</strong> : <span className="muted">No reviews yet</span>}
                        </td>
                      )
                    })}
                  </tr>
                  {allAmenities.map((amenity) => (
                    <tr key={amenity}>
                      <th className="compare-sticky-col">{amenity}</th>
                      {items.map((property) => (
                        <td key={property.id}>
                          {property.amenities.includes(amenity) ? (
                            <span className="compare-yes"><Check size={14} aria-hidden="true" /> Included</span>
                          ) : (
                            <span className="compare-no"><Minus size={14} aria-hidden="true" /> —</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th className="compare-sticky-col">Details</th>
                    {items.map((property) => (
                      <td key={property.id}>
                        <Link className="btn btn-outline compare-view-btn" to={`/pg/${property.id}`}>
                          View details
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="fine-print compare-footnote">
              *Estimated monthly cost adds indicative utilities ({formatMoney(1200, currency)}) and food ({formatMoney(4500, currency)} when meals are not included). Customize commute and other expenses on any PG&apos;s Living Cost Calculator.
            </p>

            <section className="compare-map-section">
              <h2>Compared locations map</h2>
              <p className="section-subtitle">Pan, zoom, click price pins, or choose a landmark to measure distances between compared PGs.</p>
              <InteractiveMap items={items} height={340} ariaLabel="Compared PGs interactive map" />
            </section>
          </>
        )}
      </main>
      <Footer />
    </>
  )
}
