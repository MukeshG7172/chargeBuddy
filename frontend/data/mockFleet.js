export * from '@/src/mocks/fleet'

export const mockFleetOverview = {
  parcelsDelivered: 612,
  onTimeRate: '94%',
  costPerParcel: '₹3.2',
  co2SavedKg: 186,
}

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
  reports: {
    title: 'Reports',
    eyebrow: 'FLEET / INSIGHTS',
    description: 'Turn fleet activity into clear operational insights for your next planning cycle.',
    metrics: [
      ['612', 'Parcels delivered'],
      ['186 kg', 'CO₂ saved'],
      ['₹18.4k', 'Energy spend'],
    ],
    rows: [
      ['Daily operations', '30 Oct 2026', 'PDF · 2.4 MB', 'Ready'],
      ['Energy efficiency', 'October 2026', 'CSV · 84 KB', 'Ready'],
      ['Driver performance', 'Week 43', 'PDF · 1.1 MB', 'Ready'],
    ],
  },
}
