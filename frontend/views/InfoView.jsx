'use client'

import { useRouter, usePathname } from 'next/navigation'

export default function InfoView({ title, eyebrow, description, cards = [] }) {
  const router = useRouter()
  const base = usePathname()

  return (
    <section className="info-page">
      <div className="info-hero">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <div className="info-grid">
        {cards.map((card, index) => (
          <article className="info-card" key={card}>
            <span className="info-number">0{index + 1}</span>
            <h2>{card}</h2>
            <p>
              View useful details and manage this part of your ChargeBuddy experience.
            </p>
            <button
              onClick={() =>
                router.push(
                  `${base}?section=${encodeURIComponent(
                    card.toLowerCase().replaceAll(' ', '-')
                  )}`
                )
              }
            >
              Open {card}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

