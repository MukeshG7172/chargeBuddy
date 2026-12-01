'use client'

import { MessageSquare, Star } from 'lucide-react'
import { getReviews, isEndpointPending } from '@/lib/api'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import { PageHeader, Skeleton, card, cx, inset } from '@/components/common/ui'
import { initialsOf } from '@/components/host/dashboard/dashboardData'

const SCORES = [5, 4, 3, 2, 1]

function Stars({ value, size = 14 }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          aria-hidden="true"
          className={n <= Math.round(value) ? 'fill-[#FFAB00] text-[#FFAB00]' : 'text-[#D1D5DB]'}
        />
      ))}
    </span>
  )
}

/** Average and per-star counts over reviews that carry a 1–5 rating. */
function summarise(reviews) {
  const ratings = reviews.map((r) => Math.round(Number(r.rating))).filter((n) => n >= 1 && n <= 5)
  const total = ratings.length
  return {
    total,
    average: total ? ratings.reduce((sum, n) => sum + n, 0) / total : 0,
    counts: SCORES.map((score) => ({ score, count: ratings.filter((n) => n === score).length })),
  }
}

function ReviewItem({ review }) {
  const name = review.reviewerName || review.reviewer?.fullName || review.driverName || 'EV driver'
  const date = review.createdAt ? new Date(review.createdAt) : null
  return (
    <li className={cx(card, 'flex min-w-0 gap-3 p-5')}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F8F9FA] text-[12px] font-bold">
        {initialsOf(name)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[14px] font-semibold break-words">{name}</p>
          {date && !Number.isNaN(date.getTime()) && (
            <p className="text-[12px] text-[#6B7280]">
              {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          )}
        </div>
        <Stars value={Number(review.rating) || 0} />
        {review.chargerTitle && <p className="mt-1 text-[12px] text-[#6B7280]">{review.chargerTitle}</p>}
        <p className="mt-2 text-[14px] leading-relaxed break-words">{review.comment || 'No comment left.'}</p>
      </div>
    </li>
  )
}

export default function HostReviewsView() {
  const { data, error, loading, reload } = useApi(getReviews)
  const reviews = data || []
  const summary = summarise(reviews)

  let content
  if (error && isEndpointPending(error)) {
    content = (
      <EmptyState
        icon={MessageSquare}
        title="Reviews service is being connected"
        description="Ratings from drivers will show here once the service is live."
        actionLabel="Check again"
        onAction={reload}
      />
    )
  } else if (error) {
    content = <ErrorState title="Could not load reviews" error={error} onRetry={reload} retrying={loading} />
  } else if (!data) {
    content = <Skeleton rows={3} className="h-28" />
  } else if (reviews.length === 0) {
    content = (
      <EmptyState icon={Star} title="No reviews yet" description="Drivers can rate you after a completed session." />
    )
  } else {
    content = (
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <section className={cx(card, 'flex flex-col gap-4 p-5')}>
          <div className={cx(inset, 'flex flex-col items-center gap-1.5')}>
            <h2 className="text-[13px] font-semibold text-[#6B7280]">Overall rating</h2>
            <p className="cb-num text-[44px] leading-none font-bold">{summary.total ? summary.average.toFixed(1) : '—'}</p>
            <Stars value={summary.average} size={18} />
            <p className="text-[12px] text-[#6B7280]">
              {summary.total} {summary.total === 1 ? 'rating' : 'ratings'}
            </p>
          </div>
          <ul className="flex flex-col gap-2">
            {summary.counts.map(({ score, count }) => (
              <li key={score} className="flex items-center gap-3 text-[12px]">
                <span className="cb-num w-7">{score} ★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1F2F4]">
                  <span
                    className="block h-full rounded-full bg-[#FFAB00]"
                    style={{ width: `${summary.total ? (count / summary.total) * 100 : 0}%` }}
                  />
                </span>
                <span className="cb-num w-8 text-right text-[#6B7280]">{count}</span>
              </li>
            ))}
          </ul>
        </section>
        <ul className="flex min-w-0 flex-col gap-3">
          {reviews.map((review, index) => (
            <ReviewItem key={review.id || index} review={review} />
          ))}
        </ul>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="Reviews" description="What drivers say about charging with you." />
      {content}
    </>
  )
}
