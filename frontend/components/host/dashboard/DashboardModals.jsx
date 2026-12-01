'use client'

import { useEffect } from 'react'

const button = 'flex h-9 items-center justify-center gap-2 rounded-full px-5 text-[14px] disabled:cursor-not-allowed disabled:opacity-50'

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-[440px] rounded-[12px] bg-white p-6">
        <h2 className="text-[20px] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function ConfirmStatusModal({ status, charger, onClose, onConfirm }) {
  return (
    <Modal title={`Set charger to ${status}?`} onClose={onClose}>
      <p className="mt-2 text-[14px] leading-[1.5] text-[#47464A]">
        {charger.title} will be hidden from nearby drivers. Existing bookings are not cancelled. Manage them under
        Sessions.
      </p>
      <div className="mt-5 flex justify-end gap-2.5">
        <button type="button" onClick={onClose} className={`${button} bg-[#E6EFF8] text-[#141D23]`}>
          Keep current status
        </button>
        <button type="button" onClick={onConfirm} className={`${button} bg-black text-white`}>
          Confirm
        </button>
      </div>
    </Modal>
  )
}
