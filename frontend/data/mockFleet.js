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
    title: 'Vehicles',
    eyebrow: 'FLEET / ASSETS',
    description: 'Monitor vehicle health, battery levels and driver assignments from one workspace.',
    metrics: [
      ['21', 'Active vehicles'],
      ['86%', 'Average battery'],
      ['4', 'Needs attention'],
    ],
    rows: [
      ['TN-09 EV-2041', 'Ravi K.', '72%', 'Moving'],
      ['TN-09 EV-2057', 'Meena S.', '41%', 'Charging'],
      ['TN-09 EB-1103', 'Arun P.', '18%', 'At risk'],
    ],
  },
  routes: {
    title: 'Routes',
    eyebrow: 'FLEET / OPERATIONS',
    description: 'Plan efficient delivery runs and keep every stop visible to your dispatch team.',
    metrics: [
      ['18', 'Routes today'],
      ['94%', 'On time'],
      ['212', 'Stops planned'],
    ],
    rows: [
      ['North Chennai Loop', 'Ravi K.', '28 / 40 stops', 'On track'],
      ['Anna Salai Express', 'Meena S.', '12 / 38 stops', 'Charging'],
      ['Airport Return', 'Arun P.', '9 / 45 stops', 'Review'],
    ],
  },
  'charging-plan': {
    title: 'Charging plan',
    eyebrow: 'FLEET / ENERGY',
    description: 'Balance charging windows, depot capacity and vehicle readiness before dispatch.',
    metrics: [
      ['5', 'Charging now'],
      ['11', 'Slots booked'],
      ['₹3.2', 'Cost per parcel'],
    ],
    rows: [
      ['Depot-B · 11 kW', 'TN-09 EV-2057', '3:00 PM', 'Booked'],
      ['Anna Nagar Hub', 'TN-09 EV-2041', '4:30 PM', 'Recommended'],
      ['Depot-A · 22 kW', 'TN-09 EB-1103', '5:00 PM', 'At risk'],
    ],
  },
  recurring: {
    title: 'Recurring',
    eyebrow: 'FLEET / AUTOMATION',
    description: 'Manage repeating routes, charging reservations and weekly dispatch routines.',
    metrics: [
      ['12', 'Active routines'],
      ['6', 'This week'],
      ['98%', 'Completion rate'],
    ],
    rows: [
      ['Morning city loop', 'Every weekday', '6:30 AM', 'Active'],
      ['Depot charging sweep', 'Mon · Wed · Fri', '3:00 PM', 'Active'],
      ['Weekend reserve run', 'Every Saturday', '8:00 AM', 'Paused'],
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

