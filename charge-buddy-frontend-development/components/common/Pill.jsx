'use client'

export default function Pill({ children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`pill ${active ? 'active' : ''}`}
      type="button"
    >
      {children}
    </button>
  )
}

