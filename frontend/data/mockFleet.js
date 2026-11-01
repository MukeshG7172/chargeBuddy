export const mockFleetOverview = {
  parcelsDelivered: 612,
  onTimeRate: '94%',
  costPerParcel: '₹3.2',
  co2SavedKg: 186,
}

export const mockFleetVehicles = [
  {
    id: 'v1',
    reg: 'TN-09 EV-2041',
    driver: 'Ravi K',
    stops: '28 of 40 stops',
    battery: 72,
    rangeKm: 92,
    status: 'Moving',
    lat: 13.0450,
    lng: 80.2250,
  },
  {
    id: 'v2',
    reg: 'TN-09 EV-2057',
    driver: 'Meena S',
    stops: '12 of 38 stops',
    battery: 41,
    rangeKm: 54,
    status: 'Charging',
    lat: 13.0180,
    lng: 80.2120,
  },
  {
    id: 'v3',
    reg: 'TN-09 EB-1103',
    driver: 'Arun P',
    stops: '9 of 45 stops',
    battery: 18,
    rangeKm: 22,
    status: 'At risk',
    lat: 13.0620,
    lng: 80.2450,
  },
  {
    id: 'v4',
    reg: 'TN-09 EV-2062',
    driver: 'Divya M',
    stops: 'Route not started',
    battery: 0,
    rangeKm: 0,
    status: 'Idle',
    lat: 13.0065,
    lng: 80.2085,
  },
]

export const fleetSections = {
  vehicles: {
    title: 'Fleet vehicles',
    eyebrow: 'UPS FLEET ASSETS',
    description: 'Monitor vehicle health, battery levels and driver assignments from one centralized dispatch board.',
    metrics: [
      ['21', 'Active electric vans'],
      ['74%', 'Average fleet SoC'],
      ['1', 'Critical low battery'],
    ],
    rows: [
      ['TN-09 EV-2041', 'Ravi K.', '72% SoC · 92 km range', 'Moving'],
      ['TN-09 EV-2057', 'Meena S.', '41% SoC · Depot-B 11kW', 'Charging'],
      ['TN-09 EB-1103', 'Arun P.', '18% SoC · Needs top-up', 'At risk'],
      ['TN-09 EV-2062', 'Divya M.', '95% SoC · Standby depot', 'Ready'],
    ],
  },
  routes: {
    title: 'Daily routes',
    eyebrow: 'DISPATCH & LOGISTICS',
    description: 'Track ongoing delivery runs across Chennai corridors with real-time waypoint completion.',
    metrics: [
      ['18', 'Active routes today'],
      ['94%', 'On-time delivery rate'],
      ['212', 'Total packages out'],
    ],
    rows: [
      ['North Chennai Loop', 'Ravi K. (Van 2041)', '28 / 40 stops completed', 'On track'],
      ['Anna Salai Express', 'Meena S. (Van 2057)', '12 / 38 stops completed', 'Charging'],
      ['GST Corridor Run', 'Arun P. (EB-1103)', '9 / 45 stops completed', 'Review'],
      ['OMR IT Expressway', 'Karthik V. (Van 2088)', '34 / 35 stops completed', 'Near finish'],
    ],
  },
  'charging-plan': {
    title: 'Charging plan',
    eyebrow: 'ENERGY & BATTERY DEADLINES',
    description: 'Optimized overnight depot charging and community host top-ups to guarantee zero deadhead miles.',
    metrics: [
      ['5', 'Vehicles charging now'],
      ['11', 'Reserved community slots'],
      ['₹3.20', 'Electricity cost / parcel'],
    ],
    rows: [
      ['Depot-B Fast AC · 11 kW', 'TN-09 EV-2057 (Meena)', 'Slot 14:30 - 15:30', 'Booked'],
      ['Anna Nagar Community Hub', 'TN-09 EV-2041 (Ravi)', 'Slot 16:30 - 17:15', 'Scheduled'],
      ['Guindy Depot · 22 kW DC', 'TN-09 EB-1103 (Arun)', 'Emergency priority slot', 'At risk'],
      ['T. Nagar Private Host Wallbox', 'TN-09 EV-2090 (Suresh)', 'Slot 18:00 - 19:00', 'Confirmed'],
    ],
  },
  recurring: {
    title: 'Recurring slots',
    eyebrow: 'REPEATING RESERVATIONS',
    description: 'Automate weekly and daily reserved charging intervals at trusted residential and partner hubs.',
    metrics: [
      ['14', 'Active recurring rules'],
      ['7', 'Host partner sites'],
      ['99.2%', 'Host adherence'],
    ],
    rows: [
      ['Depot Morning Sweep', 'Every weekday · 06:00 - 07:30', 'Depot Central 22kW', 'Active'],
      ['Anna Nagar Hub Afternoon Top-up', 'Mon - Sat · 14:00 - 15:00', 'Anna Nagar Community', 'Active'],
      ['Airport Logistics Buffer', 'Daily · 21:00 - 22:30', 'Airport Road Hub', 'Active'],
      ['Weekend Deep Charge', 'Sundays · 01:00 - 06:00', 'Central Hub All Vans', 'Paused'],
    ],
  },
  alerts: {
    title: 'At-risk alerts',
    eyebrow: 'OPERATIONAL RISK MANAGEMENT',
    description: 'Automated telemetry threshold triggers for low SoC, traffic congestion, and charger disconnects.',
    metrics: [
      ['3', 'Active alert incidents'],
      ['1', 'Immediate action required'],
      ['8 min', 'Avg resolution time'],
    ],
    rows: [
      ['Battery Critical (< 20%)', 'TN-09 EB-1103 (Arun P.)', 'Battery at 18% with 36 stops left', 'At risk'],
      ['Charger Access Delay', 'Anna Nagar Hub Host unreachable', 'Host gate locked, driver waiting', 'Review'],
      ['Traffic Delay on GST Road', 'TN-09 EV-2041 (Ravi K.)', '+22 min delay due to congestion', 'Monitor'],
    ],
  },
  kpis: {
    title: 'Fleet KPIs',
    eyebrow: 'EXECUTIVE DISPATCH METRICS',
    description: 'Fleet-wide performance indicators, parcel delivery unit economics, and carbon reduction metrics.',
    metrics: [
      ['₹3.20', 'Operating cost per parcel'],
      ['94.2%', 'On-time delivery performance'],
      ['186 kg', 'CO₂ emissions avoided today'],
    ],
    rows: [
      ['Electrification Efficiency', 'October 2026', '6.8 km per kWh average', 'Optimal'],
      ['Fleet Uptime & Availability', 'Past 30 days', '98.6% readiness rate', 'Optimal'],
      ['Depot Off-Peak Charging Ratio', 'TNEB Night Tariff', '84% charged during green hours', 'Target met'],
      ['Host Partner Satisfaction', 'Quarter 4', '4.85 / 5.0 rating', 'Optimal'],
    ],
  },
}
