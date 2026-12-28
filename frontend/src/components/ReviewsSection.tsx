import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MessageSquarePlus, Star, Trash2 } from 'lucide-react'
import { addReview, deleteReview, getUserDisplayLabel, useDemoUser, useReviews } from '../services'

const REVIEW_TAGS = ['Cleanliness', 'Safety', 'Food', 'Location']

export function ReviewsSection({ propertyId, notify }: { propertyId: string; notify: (message: string) => void }) {
  const user = useDemoUser()
  const allReviews = useReviews()
  const reviews = allReviews.filter((item) => item.propertyId === propertyId)

  const [rating, setRating] = useState(5)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
    : null

  const toggleTag = (tag: string) => {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    )
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (!user) {
      setError('Sign in with a demo account first to post a review.')
      return
    }
    const trimmed = comment.trim()
    if (rating < 1 || rating > 5) {
      setError('Select a rating from 1 to 5 stars.')
      return
    }
    if (trimmed.length < 5) {
      setError('Write a short review (at least 5 characters).')
      return
    }
    addReview({
      propertyId,
      authorId: user.id,
      authorName: getUserDisplayLabel(user),
      rating,
      tags: selectedTags,
      comment: trimmed,
    })
    setComment('')
    setSelectedTags([])
    setRating(5)
    notify('Demo review saved in this browser.')
  }

  const handleDelete = (id: string) => {
    if (!user) return
    deleteReview(id, user.id)
    notify('Review removed.')
  }

  return (
    <section className="detail-section reviews-section" id="reviews">
      <div className="reviews-head">
        <div>
          <h2>Reviews &amp; ratings</h2>
          <p className="muted">Demo reviews stored in this browser only.</p>
        </div>
        {avgRating !== null && (
          <div className="reviews-avg-badge" aria-label={`Average rating ${avgRating.toFixed(1)} out of 5`}>
            <Star size={16} fill="currentColor" aria-hidden="true" />
            <strong>{avgRating.toFixed(1)}</strong>
            <span>({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})</span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="reviews-empty">
          <MessageSquarePlus size={22} aria-hidden="true" />
          <div>
            <strong>No reviews yet — be the first to review.</strong>
            <p className="muted">Share your experience with cleanliness, safety, food, or commute.</p>
          </div>
        </div>
      ) : (
        <div className="reviews-list">
          {reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card-top">
                <div>
                  <strong>{review.authorName}</strong>
                  <span className="review-date"> · {new Date(review.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="review-card-right">
                  <span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        fill={star <= review.rating ? 'currentColor' : 'none'}
                        className={star <= review.rating ? 'filled' : ''}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  {user && user.id === review.authorId && (
                    <button
                      type="button"
                      className="review-delete-btn"
                      aria-label={`Delete your review from ${new Date(review.createdAt).toLocaleDateString()}`}
                      onClick={() => handleDelete(review.id)}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              {review.tags.length > 0 && (
                <div className="review-tags">
                  {review.tags.map((tag) => <span key={tag}>{tag}</span>)}
                </div>
              )}
              <p className="review-comment">{review.comment}</p>
            </article>
          ))}
        </div>
      )}

      <div className="review-form-box">
        <h3>Write a review</h3>
        {!user ? (
          <div className="review-signin-prompt">
            <p className="muted">Sign in to the local demo to submit a rating and review.</p>
            <Link className="btn btn-outline" to="/auth/login">Sign in to review</Link>
          </div>
        ) : (
          <form className="review-form" onSubmit={handleSubmit} noValidate>
            <div className="review-rating-picker">
              <span>Your rating</span>
              <div role="group" aria-label="Choose star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    className={`star-pick-btn ${star <= rating ? 'active' : ''}`}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    aria-pressed={rating === star}
                    onClick={() => setRating(star)}
                  >
                    <Star size={20} fill={star <= rating ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div className="review-tag-picker">
              <span>Highlights (optional)</span>
              <div className="review-tag-buttons">
                {REVIEW_TAGS.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    className={selectedTags.includes(tag) ? 'active' : ''}
                    aria-pressed={selectedTags.includes(tag)}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <label className="review-textarea-label">
              Your review
              <textarea
                rows={3}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Mention room upkeep, neighborhood safety, food quality, or distance to transit..."
                maxLength={500}
                required
              />
            </label>

            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary">Submit demo review</button>
          </form>
        )}
      </div>
    </section>
  )
}
