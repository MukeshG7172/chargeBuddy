const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'

let leafletPromise = null
let cssPromise = null

function isCssLoaded(href) {
  try {
    return Array.from(document.styleSheets).some((sheet) => sheet.href === href)
  } catch {
    return false
  }
}

export function ensureLeafletCss() {
  if (typeof document === 'undefined') return Promise.resolve()
  if (isCssLoaded(LEAFLET_CSS)) return Promise.resolve()
  if (cssPromise) return cssPromise

  cssPromise = new Promise((resolve) => {
    let link = document.querySelector(`link[href="${LEAFLET_CSS}"]`)
    if (!link) {
      link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = LEAFLET_CSS
      link.crossOrigin = ''
      document.head.appendChild(link)
    }

    if (link.sheet || isCssLoaded(LEAFLET_CSS)) {
      resolve()
      return
    }

    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }

    link.addEventListener('load', finish, { once: true })
    link.addEventListener('error', finish, { once: true })
    // Fallback so a slow CDN never blocks map creation indefinitely.
    setTimeout(finish, 2000)
  })

  return cssPromise
}

export function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const waitForCss = ensureLeafletCss()

  if (window.L) {
    return waitForCss.then(() => window.L)
  }
  if (leafletPromise) return leafletPromise

  const waitForJs = new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${LEAFLET_JS}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = LEAFLET_JS
      script.crossOrigin = ''
      document.head.appendChild(script)
    }
    script.addEventListener('load', () => resolve(window.L), { once: true })
    script.addEventListener('error', () => {
      leafletPromise = null
      script.remove()
      reject(new Error('Map library failed to load'))
    }, { once: true })
  })

  leafletPromise = Promise.all([waitForCss, waitForJs]).then(([, L]) => L)
  return leafletPromise
}

/**
 * Keeps Leaflet's tile grid synchronized with container layout changes so tiles
 * render across the entire viewport immediately without requiring zoom in/out.
 */
export function attachMapResizeObserver(container, map) {
  if (!container || !map) return () => {}

  const sync = () => {
    if (!map || !map._loaded) return
    try {
      map.invalidateSize({ animate: false, pan: false })
    } catch {
      // Ignore if map was already torn down.
    }
  }

  const rafId = requestAnimationFrame(sync)
  const t1 = setTimeout(sync, 120)
  const t2 = setTimeout(sync, 450)

  let ro = null
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => sync())
    ro.observe(container)
  }
  window.addEventListener('resize', sync)

  return () => {
    cancelAnimationFrame(rafId)
    clearTimeout(t1)
    clearTimeout(t2)
    ro?.disconnect()
    window.removeEventListener('resize', sync)
  }
}
