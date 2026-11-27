// Estimates derived from the energy delivered in a session. Display values, not measurements.
const PETROL_L_PER_KWH = 0.361 // 6.5 km/kWh EV vs 18 km/L petrol car
const CO2_KG_PER_PETROL_L = 2.31
const GRID_CO2_KG_PER_KWH = 0.716 // India CEA grid emission factor
const DC_FAST_KW = 50
const DEFAULT_CHARGER_KW = 7.4
const PEAK_PCT_CAP = 85

/** Returns null values when the session energy is unknown. */
export function impactFor(energyKwh, chargerKw) {
  const kWh = Number(energyKwh)
  if (energyKwh == null || energyKwh === '' || !Number.isFinite(kWh) || kWh < 0) {
    return { netCo2SavedKg: null, petrolSavedL: null, peakStrainSavedPct: null }
  }
  const kw = Number(chargerKw) > 0 ? Number(chargerKw) : DEFAULT_CHARGER_KW
  const petrolSavedL = kWh * PETROL_L_PER_KWH
  return {
    petrolSavedL,
    netCo2SavedKg: Math.max(0, petrolSavedL * CO2_KG_PER_PETROL_L - kWh * GRID_CO2_KG_PER_KWH),
    // Chargers above 50 kW save nothing, so never go below zero.
    peakStrainSavedPct: Math.max(0, Math.min(PEAK_PCT_CAP, Math.round((1 - kw / DC_FAST_KW) * 100))),
  }
}
