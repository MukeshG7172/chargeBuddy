const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'

let leafletPromise = null

export function ensureLeafletCss() {
  if (typeof document === 'undefined') return
  if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = LEAFLET_CSS
    document.head.appendChild(link)
  }
}

export function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  ensureLeafletCss()
  if (window.L) return Promise.resolve(window.L)
  if (leafletPromise) return leafletPromise

  leafletPromise = new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${LEAFLET_JS}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = LEAFLET_JS
      script.crossOrigin = ''
      document.head.appendChild(script)
    }
    script.addEventListener('load', () => resolve(window.L))
    script.addEventListener('error', () => {
      leafletPromise = null
      script.remove()
      reject(new Error('Map library failed to load'))
    })
  })

  return leafletPromise
}
