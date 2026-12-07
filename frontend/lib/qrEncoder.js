/**
 * Self-contained ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1-14).
 * Produces an N x N boolean module matrix with zero external dependencies.
 */

// [version, dataBytes, ecPerBlock, g1Blocks, g1DataBytes, g2Blocks, g2DataBytes] for EC Level M
const VERSION_SPECS_M = [
  null,
  [1, 16, 10, 1, 16, 0, 0],
  [2, 28, 16, 1, 28, 0, 0],
  [3, 44, 26, 1, 44, 0, 0],
  [4, 64, 18, 2, 32, 0, 0],
  [5, 86, 24, 2, 43, 0, 0],
  [6, 108, 16, 4, 27, 0, 0],
  [7, 124, 18, 4, 31, 0, 0],
  [8, 154, 22, 2, 38, 2, 39],
  [9, 182, 22, 3, 36, 2, 37],
  [10, 216, 26, 4, 43, 1, 44],
  [11, 254, 30, 1, 50, 4, 51],
  [12, 290, 22, 6, 36, 2, 37],
  [13, 334, 22, 8, 37, 1, 38],
  [14, 365, 24, 4, 40, 5, 41],
]

const ALIGNMENT_POSITIONS = [
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
]

// GF(256) log/exp tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGenerator(degree) {
  let poly = [1]
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0)
    const root = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], root)
    }
    poly = next
  }
  return poly
}

function rsCompute(data, ecCount) {
  const gen = rsGenerator(ecCount)
  const buf = new Uint8Array(data.length + ecCount)
  buf.set(data)
  for (let i = 0; i < data.length; i++) {
    const factor = buf[i]
    if (factor === 0) continue
    for (let j = 1; j < gen.length; j++) {
      buf[i + j] ^= gfMul(gen[j], factor)
    }
  }
  return buf.slice(data.length)
}

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str))
  }
  const encoded = unescape(encodeURIComponent(str))
  return Array.from(encoded, (c) => c.charCodeAt(0))
}

function pickVersion(byteLen) {
  for (let v = 1; v < VERSION_SPECS_M.length; v++) {
    const capacityBytes = VERSION_SPECS_M[v][1]
    const ccBits = v <= 9 ? 8 : 16
    const overheadBits = 4 + ccBits
    if (overheadBits + byteLen * 8 <= capacityBytes * 8) {
      return VERSION_SPECS_M[v]
    }
  }
  throw new Error('QR payload exceeds supported length')
}

function encodeDataCodewords(bytes, spec) {
  const [version, dataCap] = spec
  const bits = []
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }

  // Mode indicator 0100 (Byte), character count
  pushBits(0b0100, 4)
  pushBits(bytes.length, version <= 9 ? 8 : 16)
  for (const b of bytes) pushBits(b, 8)

  const totalBits = dataCap * 8
  const term = Math.min(4, totalBits - bits.length)
  pushBits(0, term)
  while (bits.length % 8 !== 0) bits.push(0)

  const codewords = []
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j]
    codewords.push(val)
  }
  const padBytes = [0xec, 0x11]
  for (let idx = 0; codewords.length < dataCap; idx++) {
    codewords.push(padBytes[idx & 1])
  }
  return codewords
}

function interleaveBlocks(codewords, spec) {
  const [, , ecPerBlock, g1Count, g1Len, g2Count, g2Len] = spec
  const dataBlocks = []
  const ecBlocks = []
  let offset = 0

  for (let i = 0; i < g1Count; i++) {
    const blk = codewords.slice(offset, offset + g1Len)
    offset += g1Len
    dataBlocks.push(blk)
    ecBlocks.push(rsCompute(blk, ecPerBlock))
  }
  for (let i = 0; i < g2Count; i++) {
    const blk = codewords.slice(offset, offset + g2Len)
    offset += g2Len
    dataBlocks.push(blk)
    ecBlocks.push(rsCompute(blk, ecPerBlock))
  }

  const out = []
  const maxData = Math.max(g1Len, g2Len)
  for (let col = 0; col < maxData; col++) {
    for (const blk of dataBlocks) {
      if (col < blk.length) out.push(blk[col])
    }
  }
  for (let col = 0; col < ecPerBlock; col++) {
    for (const ec of ecBlocks) {
      out.push(ec[col])
    }
  }
  return out
}

function createMatrix(version) {
  const size = version * 4 + 17
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1))
  const reserved = Array.from({ length: size }, () => new Uint8Array(size))

  const setFixed = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val ? 1 : 0
      reserved[r][c] = 1
    }
  }

  const drawFinder = (top, left) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r
        const cc = left + c
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const dark =
          inOuter &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
        setFixed(rr, cc, dark)
      }
    }
  }

  drawFinder(0, 0)
  drawFinder(0, size - 7)
  drawFinder(size - 7, 0)

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = (i & 1) === 0
    setFixed(6, i, dark)
    setFixed(i, 6, dark)
  }

  // Alignment patterns
  const centers = ALIGNMENT_POSITIONS[version]
  for (const r of centers) {
    for (const c of centers) {
      if (reserved[r][c]) continue
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)
          setFixed(r + dr, c + dc, dark)
        }
      }
    }
  }

  // Dark module
  setFixed(size - 8, 8, 1)

  // Reserve format info areas
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1
      reserved[i][8] = 1
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1
    if (i < 7) reserved[size - 1 - i][8] = 1
  }

  // Version info for versions >= 7 (18-bit BCH)
  if (version >= 7) {
    let rem = version
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25)
    }
    const bits = (version << 12) | rem
    for (let i = 0; i < 18; i++) {
      const bit = (bits >>> i) & 1
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      setFixed(a, b, bit)
      setFixed(b, a, bit)
    }
  }

  return { size, grid, reserved }
}

function placeDataBits(size, grid, reserved, codewords) {
  const totalBytes = codewords.length
  let bitIndex = 0
  let up = true

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      const r = up ? size - 1 - vert : vert
      for (let j = 0; j < 2; j++) {
        const c = right - j
        if (!reserved[r][c]) {
          const byteIdx = bitIndex >>> 3
          const bit = byteIdx < totalBytes ? (codewords[byteIdx] >>> (7 - (bitIndex & 7))) & 1 : 0
          grid[r][c] = bit
          bitIndex++
        }
      }
    }
    up = !up
  }
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0
    case 1: return r % 2 === 0
    case 2: return c % 3 === 0
    case 3: return (r + c) % 3 === 0
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    default: return false
  }
}

function applyFormat(grid, size, mask) {
  // EC Level M = 00 -> 5-bit data = mask
  const data = mask & 0x7
  let rem = data << 10
  for (let i = 4; i >= 0; i--) {
    if ((rem >>> (i + 10)) & 1) rem ^= 0x537 << i
  }
  const bits = ((data << 10) | rem) ^ 0x5412

  for (let i = 0; i <= 5; i++) grid[8][i] = (bits >>> (14 - i)) & 1
  grid[8][7] = (bits >>> 8) & 1
  grid[8][8] = (bits >>> 7) & 1
  grid[7][8] = (bits >>> 6) & 1
  for (let i = 9; i <= 14; i++) grid[14 - i][8] = (bits >>> (14 - i)) & 1

  for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (bits >>> i) & 1
  for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (bits >>> (14 - i)) & 1
}

function penaltyScore(grid, size) {
  let score = 0
  // Rule 1: runs of 5+ same-color modules
  for (let r = 0; r < size; r++) {
    let runH = 1
    let runV = 1
    for (let c = 1; c < size; c++) {
      if (grid[r][c] === grid[r][c - 1]) runH++
      else {
        if (runH >= 5) score += runH - 2
        runH = 1
      }
      if (grid[c][r] === grid[c - 1][r]) runV++
      else {
        if (runV >= 5) score += runV - 2
        runV = 1
      }
    }
    if (runH >= 5) score += runH - 2
    if (runV >= 5) score += runV - 2
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c]
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3
    }
  }
  // Rule 3: finder-like 1:1:3:1:1 patterns
  const matchPattern = (arr) => {
    for (let i = 0; i <= arr.length - 11; i++) {
      const a =
        arr[i] === 1 && arr[i + 1] === 0 && arr[i + 2] === 1 && arr[i + 3] === 1 && arr[i + 4] === 1 &&
        arr[i + 5] === 0 && arr[i + 6] === 1 && arr[i + 7] === 0 && arr[i + 8] === 0 && arr[i + 9] === 0 && arr[i + 10] === 0
      const b =
        arr[i] === 0 && arr[i + 1] === 0 && arr[i + 2] === 0 && arr[i + 3] === 0 && arr[i + 4] === 1 &&
        arr[i + 5] === 0 && arr[i + 6] === 1 && arr[i + 7] === 1 && arr[i + 8] === 1 && arr[i + 9] === 0 && arr[i + 10] === 1
      if (a || b) score += 40
    }
  }
  const colBuf = new Int8Array(size)
  for (let r = 0; r < size; r++) {
    matchPattern(grid[r])
    for (let c = 0; c < size; c++) colBuf[c] = grid[c][r]
    matchPattern(colBuf)
  }
  // Rule 4: dark ratio balance
  let dark = 0
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c]) dark++
  const pct = (dark * 100) / (size * size)
  score += Math.floor(Math.abs(pct - 50) / 5) * 10
  return score
}

/**
 * Generate an N x N boolean module matrix for `text`.
 * Returns `{ size, modules }` where `modules[r][c]` is true for dark modules.
 */
export function encodeQrMatrix(text) {
  const bytes = utf8Bytes(String(text || ''))
  const spec = pickVersion(bytes.length)
  const dataCodewords = encodeDataCodewords(bytes, spec)
  const finalCodewords = interleaveBlocks(dataCodewords, spec)
  const { size, grid, reserved } = createMatrix(spec[0])
  placeDataBits(size, grid, reserved, finalCodewords)

  let bestMask = 0
  let bestScore = Infinity
  let bestGrid = null

  for (let m = 0; m < 8; m++) {
    const candidate = grid.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? val : val ^ (maskBit(m, r, c) ? 1 : 0)))
    )
    applyFormat(candidate, size, m)
    const s = penaltyScore(candidate, size)
    if (s < bestScore) {
      bestScore = s
      bestMask = m
      bestGrid = candidate
    }
  }

  return {
    size,
    mask: bestMask,
    modules: bestGrid.map((row) => Array.from(row, (v) => v === 1)),
  }
}
