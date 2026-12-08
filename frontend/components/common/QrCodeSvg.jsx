'use client'

import { useEffect, useMemo, useState } from 'react'
import { encodeQrMatrix } from '@/lib/qrEncoder'
import mockQrImage from '@/data/mock_qr.png'

const DEFAULT_QR_SRC = typeof mockQrImage === 'string' ? mockQrImage : mockQrImage?.src || ''

/**
 * Renders a QR code from an official Razorpay QR image URL when provided and reachable,
 * or falls back to the default ChargeBuddy mock QR image (`frontend/data/mock_qr.png`).
 */
export default function QrCodeSvg({
  value,
  imageUrl = '',
  size = 164,
  fgColor = '#141D23',
  bgColor = '#FFFFFF',
  label = 'Scan to pay via Razorpay / UPI',
}) {
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [imageUrl])

  const svgData = useMemo(() => {
    const text = String(value || '').trim()
    if (!text) return null
    try {
      const { size: count, modules } = encodeQrMatrix(text)
      const quiet = 2
      const total = count + quiet * 2
      let d = ''
      for (let r = 0; r < count; r++) {
        let c = 0
        while (c < count) {
          if (!modules[r][c]) {
            c++
            continue
          }
          const start = c
          while (c < count && modules[r][c]) c++
          d += `M${start + quiet},${r + quiet}h${c - start}v1h-${c - start}z`
        }
      }
      return { total, d }
    } catch {
      return null
    }
  }, [value])

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={label}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size, objectFit: 'contain', display: 'block', borderRadius: 8 }}
      />
    )
  }

  if (DEFAULT_QR_SRC) {
    return (
      <img
        src={DEFAULT_QR_SRC}
        alt={label}
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: 'contain', display: 'block', borderRadius: 8 }}
      />
    )
  }

  if (!svgData) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{
          width: size,
          height: size,
          display: 'grid',
          placeItems: 'center',
          background: bgColor,
          color: fgColor,
          fontSize: 11,
          borderRadius: 8,
        }}
      >
        Generating QR…
      </div>
    )
  }

  return (
    <svg
      viewBox={`0 0 ${svgData.total} ${svgData.total}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ display: 'block', background: bgColor, borderRadius: 8 }}
    >
      <rect width={svgData.total} height={svgData.total} fill={bgColor} />
      <path d={svgData.d} fill={fgColor} />
    </svg>
  )
}
