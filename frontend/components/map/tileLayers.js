export const TILE_LAYERS = {
  streets: {
    label: 'Map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &amp; OpenStreetMap contributors',
    maxZoom: 18,
  },
  hybrid: {
    label: 'Hybrid',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri &amp; OpenStreetMap contributors',
    maxZoom: 18,
  },
  terrain: {
    label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap &amp; OpenStreetMap contributors',
    maxZoom: 17,
  },
  dark: {
    label: 'Dark',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19,
  },
  light: {
    label: 'Light',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19,
  },
}

/** Swap base (and optional label overlay) Leaflet tile layers cleanly. */
export function applyTileStyle(L, map, refs, styleKey) {
  if (!L || !map) return
  const spec = TILE_LAYERS[styleKey] || TILE_LAYERS.streets
  if (refs.base) {
    map.removeLayer(refs.base)
    refs.base = null
  }
  if (refs.overlay) {
    map.removeLayer(refs.overlay)
    refs.overlay = null
  }
  refs.base = L.tileLayer(spec.url, {
    maxZoom: spec.maxZoom,
    keepBuffer: 4,
    updateWhenIdle: false,
    attribution: spec.attribution,
  }).addTo(map)

  if (spec.overlayUrl) {
    refs.overlay = L.tileLayer(spec.overlayUrl, {
      maxZoom: spec.maxZoom,
      keepBuffer: 4,
      updateWhenIdle: false,
      pane: 'overlayPane',
      opacity: 0.92,
    }).addTo(map)
  }
}
