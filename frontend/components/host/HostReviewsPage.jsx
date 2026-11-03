'use client'

import { useState } from 'react'
import {
  Star,
  MessageSquare,
  CornerDownRight,
  Flag,
  CheckCircle2,
  AlertTriangle,
  User,
  Clock,
  Car,
  X,
  Send,
} from 'lucide-react'
import { mockHostReviews, mockHostBookings, USE_MOCKS } from '@/src/mocks/host'

export default function HostReviewsPage({ onShowToast }) {
  const [activeTab, setActiveTab] = useState('REVIEWS') // 'REVIEWS' | 'TO_REVIEW'
  const [reviews, setReviews] = useState(mockHostReviews)
  const [replyTextMap, setReplyTextMap] = useState({})
  const [reportingReview, setReportingReview] = useState(null)
  const [reportReason, setReportReason] = useState('OFF_TOPIC')
  const [submittingReport, setSubmittingReport] = useState(false)

  // Unreviewed bookings
  const [unratedBookings, setUnratedBookings] = useState(() => {
    return mockHostBookings.filter((b) => b.status === 'COMPLETED' && !b.hasDriverRating)
  })

  // Rating Modal state
  const [selectedBookingToRate, setSelectedBookingToRate] = useState(null)
  const [driverStars, setDriverStars] = useState(5)
  const [driverFeedback, setDriverFeedback] = useState('')
  const [submittingRating, setSubmittingRating] = useState(false)

  // Star distribution calculation
  const totalReviews = reviews.length
  const avgRating = totalReviews > 0 ? (reviews.reduce((acc, r) => acc + r.driverRating, 0) / totalReviews).toFixed(1) : '5.0'
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.driverRating === star).length
    const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0
    return { star, count, percentage }
  })

  // Submit Host Reply
  const handleSendReply = (reviewId) => {
    const text = replyTextMap[reviewId]?.trim()
    if (!text) return

    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? { ...r, reply: text, repliedAt: new Date().toISOString() }
          : r
      )
    )

    setReplyTextMap((prev) => ({ ...prev, [reviewId]: '' }))

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: 'Your response to the driver review has been posted publicly.',
      })
    }
  }

  // Submit Report Review
  const handleSubmitReport = () => {
    setSubmittingReport(true)
    setTimeout(() => {
      setSubmittingReport(false)
      const targetId = reportingReview.id
      setReportingReview(null)
      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Review #${targetId} reported to Trust & Safety team for investigation.`,
        })
      }
    }, 500)
  }

  // Submit Driver Rating from "To Review"
  const handleSubmitDriverRating = (e) => {
    e.preventDefault()
    setSubmittingRating(true)
    setTimeout(() => {
      setSubmittingRating(false)
      const targetId = selectedBookingToRate.id
      setUnratedBookings((prev) => prev.filter((b) => b.id !== targetId))
      setSelectedBookingToRate(null)
      setDriverFeedback('')
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Driver feedback saved and published to driver community profile.',
        })
      }
    }, 500)
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
          Reviews & Driver Ratings
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
          Inspect verified reviews from visiting drivers and rate drivers who charged at your plugs.
        </p>
      </div>

      {/* Ratings Overview Card */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #E4DED5',
          padding: '24px',
          display: 'grid',
          gridTemplateColumns: '240px 1fr',
          gap: '32px',
          alignItems: 'center',
        }}
      >
        {/* Left: Big Score */}
        <div style={{ textAlign: 'center', borderRight: '1px solid #E4DED5', paddingRight: '24px' }}>
          <div style={{ fontSize: '48px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
            {avgRating}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', margin: '8px 0', color: '#F0A500' }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={18} fill={s <= Math.round(Number(avgRating)) ? '#F0A500' : 'none'} />
            ))}
          </div>
          <div style={{ fontSize: '12px', color: '#6F665D' }}>
            Based on {totalReviews} verified driver sessions
          </div>
        </div>

        {/* Right: Distribution Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {distribution.map((item) => (
            <div key={item.star} style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px' }}>
              <span style={{ width: '32px', color: '#1E1915', fontWeight: 500 }}>{item.star} ★</span>
              <div style={{ flex: 1, height: '8px', background: '#F6F3EE', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${item.percentage}%`,
                    height: '100%',
                    background: '#3A271C',
                    borderRadius: '4px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
              <span style={{ width: '36px', textAlign: 'right', color: '#6F665D', fontVariantNumeric: 'tabular-nums' }}>
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs Row */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E4DED5' }}>
        <button
          onClick={() => setActiveTab('REVIEWS')}
          style={{
            padding: '10px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'REVIEWS' ? '2px solid #3A271C' : '2px solid transparent',
            color: activeTab === 'REVIEWS' ? '#1E1915' : '#6F665D',
            fontWeight: activeTab === 'REVIEWS' ? 600 : 500,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '-1px',
          }}
        >
          <span>Driver Reviews</span>
          <span
            style={{
              background: activeTab === 'REVIEWS' ? '#3A271C' : '#E4DED5',
              color: activeTab === 'REVIEWS' ? '#ffffff' : '#6F665D',
              padding: '1px 6px',
              borderRadius: '10px',
              fontSize: '11px',
              fontWeight: 600,
            }}
          >
            {reviews.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('TO_REVIEW')}
          style={{
            padding: '10px 16px',
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'TO_REVIEW' ? '2px solid #3A271C' : '2px solid transparent',
            color: activeTab === 'TO_REVIEW' ? '#1E1915' : '#6F665D',
            fontWeight: activeTab === 'TO_REVIEW' ? 600 : 500,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '-1px',
          }}
        >
          <span>Pending Driver Feedback</span>
          <span
            style={{
              background: activeTab === 'TO_REVIEW' ? '#3A271C' : '#E4DED5',
              color: activeTab === 'TO_REVIEW' ? '#ffffff' : '#6F665D',
              padding: '1px 6px',
              borderRadius: '10px',
              fontSize: '11px',
              fontWeight: 600,
            }}
          >
            {unratedBookings.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Driver Reviews */}
      {activeTab === 'REVIEWS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {reviews.map((rev) => (
            <div
              key={rev.id}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: '#F6F3EE',
                      border: '1px solid #E4DED5',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 600,
                      color: '#3A271C',
                      fontSize: '13px',
                    }}
                  >
                    {rev.driverName.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>
                      {rev.driverName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6F665D' }}>
                      {rev.vehicleModel} • Booking #{rev.bookingId} • {rev.date}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '2px', color: '#F0A500' }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={15} fill={s <= rev.driverRating ? '#F0A500' : 'none'} />
                    ))}
                  </div>
                  <button
                    onClick={() => setReportingReview(rev)}
                    title="Report inappropriate review"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#6F665D',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    <Flag size={14} />
                  </button>
                </div>
              </div>

              <p style={{ fontSize: '13px', color: '#1E1915', margin: 0, lineHeight: 1.5 }}>
                {rev.comment}
              </p>

              {/* Existing Host Reply */}
              {rev.reply ? (
                <div
                  style={{
                    background: '#F6F3EE',
                    borderRadius: '6px',
                    padding: '12px 16px',
                    borderLeft: '3px solid #3A271C',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#6F665D' }}>
                    <span style={{ fontWeight: 600, color: '#3A271C', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CornerDownRight size={12} /> Your Response (Host)
                    </span>
                    <span>1 reply limit reached (locked)</span>
                  </div>
                  <p style={{ fontSize: '12px', color: '#1E1915', margin: 0, lineHeight: 1.4 }}>
                    {rev.reply}
                  </p>
                </div>
              ) : (
                /* Inline Reply Input */
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <input
                    type="text"
                    value={replyTextMap[rev.id] || ''}
                    onChange={(e) => setReplyTextMap({ ...replyTextMap, [rev.id]: e.target.value })}
                    placeholder="Write a public response to this driver review…"
                    style={{
                      flex: 1,
                      height: '36px',
                      padding: '0 12px',
                      background: '#F6F3EE',
                      border: '1px solid #E4DED5',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#1E1915',
                      outline: 'none',
                    }}
                  />
                  <button
                    onClick={() => handleSendReply(rev.id)}
                    disabled={!replyTextMap[rev.id]?.trim()}
                    style={{
                      height: '36px',
                      padding: '0 14px',
                      background: '#3A271C',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: !replyTextMap[rev.id]?.trim() ? 'not-allowed' : 'pointer',
                      opacity: !replyTextMap[rev.id]?.trim() ? 0.6 : 1,
                    }}
                  >
                    <Send size={13} /> Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Pending Driver Feedback */}
      {activeTab === 'TO_REVIEW' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {unratedBookings.length === 0 ? (
            <div style={{ background: '#ffffff', padding: '40px 20px', textAlign: 'center', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <CheckCircle2 size={36} style={{ color: '#2E7D4F', margin: '0 auto 10px' }} />
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                All completed sessions rated!
              </h3>
              <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
                You have submitted ratings for all visiting drivers.
              </p>
            </div>
          ) : (
            unratedBookings.map((bk) => (
              <div
                key={bk.id}
                style={{
                  background: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #E4DED5',
                  padding: '18px 24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915' }}>
                    {bk.driverName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                    {bk.vehicleModel} ({bk.vehiclePlate}) • Session #{bk.id} • Completed {bk.date}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedBookingToRate(bk)
                    setDriverStars(5)
                  }}
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Rate this driver
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Report Review Dialog */}
      {reportingReview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Report Review #{reportingReview.id}
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Reports are evaluated by our human moderator desk within 24 hours. Select violation category:
            </p>

            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 10px',
                background: '#F6F3EE',
                border: '1px solid #E4DED5',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1E1915',
                marginBottom: '20px',
              }}
            >
              <option value="OFF_TOPIC">Off-topic / spam advertising</option>
              <option value="ABUSE">Profanity or personal harassment</option>
              <option value="MISINFORMATION">Factually inaccurate claim about charger hardware</option>
            </select>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setReportingReview(null)}
                disabled={submittingReport}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  background: '#ffffff',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  color: '#1E1915',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReport}
                disabled={submittingReport}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#b91c1c',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: submittingReport ? 'not-allowed' : 'pointer',
                }}
              >
                {submittingReport ? 'Submitting…' : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rate Driver Modal */}
      {selectedBookingToRate && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
              Rate Driver {selectedBookingToRate.driverName}
            </h3>
            <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 16px 0' }}>
              Booking #{selectedBookingToRate.id} • {selectedBookingToRate.vehicleModel}
            </p>

            <form onSubmit={handleSubmitDriverRating} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setDriverStars(star)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: star <= driverStars ? '#F0A500' : '#E4DED5',
                      padding: '4px',
                    }}
                  >
                    <Star size={30} fill={star <= driverStars ? '#F0A500' : 'none'} />
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={driverFeedback}
                onChange={(e) => setDriverFeedback(e.target.value)}
                placeholder="Optional feedback: punctual arrival, gate care, parking alignment…"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  background: '#F6F3EE',
                  border: '1px solid #E4DED5',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: '#1E1915',
                  outline: 'none',
                  resize: 'none',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedBookingToRate(null)}
                  disabled={submittingRating}
                  style={{
                    height: '36px',
                    padding: '0 14px',
                    background: '#ffffff',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRating}
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: submittingRating ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingRating ? 'Saving…' : 'Submit Rating'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

