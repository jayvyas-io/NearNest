import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, MessageSquare, X } from 'lucide-react'
import { Footer, Header } from '../components/SiteShell'
import { formatMoney } from '../data'
import { getEnquiries, resolvePropertyName, updateBookingStatus, useBookings, useCurrency, type BookingRequest } from '../services'

export default function BookingsPage({ notify }: { notify: (message: string) => void }) {
  const currency = useCurrency()
  const bookings = useBookings()
  const enquiries = getEnquiries()
  const [cancelTarget, setCancelTarget] = useState<BookingRequest | null>(null)

  useEffect(() => {
    if (!cancelTarget) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCancelTarget(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [cancelTarget])

  const confirmCancel = () => {
    if (!cancelTarget) return
    updateBookingStatus(cancelTarget.id, 'Cancelled')
    setCancelTarget(null)
    notify('Booking request cancelled in this demo.')
  }

  const badgeClass = (status: BookingRequest['status']) => {
    if (status === 'Confirmed') return 'status status-active'
    if (status === 'Declined' || status === 'Cancelled') return 'status status-cancelled'
    return 'status status-pending'
  }

  return (
    <>
      <Header />
      <main className="account-page bookings-page">
        <div className="account-page-head">
          <div>
            <p className="eyebrow">MY ACTIVITY</p>
            <h1>My Bookings &amp; Visits</h1>
            <p className="section-subtitle">Track room booking requests, visit enquiries, and cancellations stored in this browser demo.</p>
          </div>
          <Link className="btn btn-outline" to="/explore">
            Explore more PGs <ArrowRight size={15} />
          </Link>
        </div>

        {bookings.length === 0 && enquiries.length === 0 ? (
          <div className="empty-state saved-empty">
            <span className="empty-heart"><CalendarCheck /></span>
            <h2>No bookings or visits yet</h2>
            <p>Request a visit or submit a room booking request from any PG details page.</p>
            <Link className="btn btn-primary" to="/explore">Browse PGs <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="bookings-sections">
            <section className="account-section">
              <div className="section-heading">
                <h2>Room booking requests ({bookings.length})</h2>
                <small className="muted">Demo reservations · no payment charged</small>
              </div>
              {bookings.length === 0 ? (
                <div className="account-empty-inline">
                  <p>No room booking requests yet. Switch to <strong>Book room</strong> on any PG details page to reserve a bed.</p>
                </div>
              ) : (
                <div className="booking-card-list">
                  {bookings.map((booking) => {
                    const propertyName = resolvePropertyName(booking.propertyId)
                    const canCancel = booking.status === 'Pending' || booking.status === 'Confirmed'
                    return (
                      <article className="booking-card" key={booking.id}>
                        <div className="booking-card-head">
                          <div>
                            <Link className="booking-prop-link" to={`/pg/${booking.propertyId}`}>{propertyName}</Link>
                            <p className="muted">{booking.room} · Move-in {booking.moveInDate}</p>
                          </div>
                          <span className={badgeClass(booking.status)}>{booking.status}</span>
                        </div>
                        <div className="booking-meta-grid">
                          <div><span>Rent</span><strong>{formatMoney(booking.rentINR, currency)} / mo</strong></div>
                          <div><span>Deposit</span><strong>{formatMoney(booking.depositINR, currency)}</strong></div>
                          <div><span>Guest</span><strong>{booking.tenantName}</strong></div>
                          <div><span>Phone</span><strong>{booking.phone}</strong></div>
                        </div>
                        {booking.note && <p className="booking-note">Note: {booking.note}</p>}
                        <div className="booking-card-actions">
                          <Link className="btn btn-outline" to={`/account/messages?property=${encodeURIComponent(booking.propertyId)}`}>
                            <MessageSquare size={15} aria-hidden="true" /> Message owner
                          </Link>
                          <Link className="btn btn-outline" to={`/pg/${booking.propertyId}`}>View PG</Link>
                          {canCancel && (
                            <button type="button" className="btn btn-outline booking-cancel-btn" onClick={() => setCancelTarget(booking)}>
                              Cancel request
                            </button>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="account-section">
              <div className="section-heading">
                <h2>Visit enquiries ({enquiries.length})</h2>
              </div>
              {enquiries.length === 0 ? (
                <div className="account-empty-inline">
                  <p>No visit enquiries submitted yet.</p>
                </div>
              ) : (
                <div className="enquiry-table">
                  <div className="enquiry-row enquiry-header">
                    <span>Property</span>
                    <span>Room</span>
                    <span>Move-in</span>
                    <span>Submitted</span>
                    <span>Status</span>
                  </div>
                  {enquiries.map((enquiry, index) => {
                    const isContacted = Boolean(enquiry.contacted || enquiry.status === 'Contacted' || enquiry.status === 'Resolved')
                    return (
                      <div className="enquiry-row" key={`${enquiry.id}-${index}`}>
                        <span data-label="Property">
                          <Link to={`/pg/${enquiry.propertyId}`} className="text-link">{resolvePropertyName(enquiry.propertyId)}</Link>
                        </span>
                        <span data-label="Room">{enquiry.room}</span>
                        <span data-label="Move-in">{enquiry.moveIn}</span>
                        <span data-label="Submitted">{new Date(enquiry.createdAt).toLocaleDateString()}</span>
                        <span data-label="Status">
                          <span className={`status ${isContacted ? 'status-contacted' : 'status-pending'}`}>
                            {isContacted ? 'Contacted' : 'New'}
                          </span>
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
      <Footer />

      {cancelTarget && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCancelTarget(null) }}>
          <section className="listing-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-booking-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">CANCELLATION</p>
                <h2 id="cancel-booking-title">Cancel booking request?</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setCancelTarget(null)}><X /></button>
            </div>
            <p className="muted">
              Cancel your <strong>{cancelTarget.room}</strong> request for <strong>{resolvePropertyName(cancelTarget.propertyId)}</strong>
              {cancelTarget.status === 'Confirmed' ? '? One available bed will be restored in this demo.' : '?'}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setCancelTarget(null)}>Keep booking</button>
              <button type="button" className="btn btn-primary" onClick={confirmCancel}>Yes, cancel request</button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
