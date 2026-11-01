export const adminSections = {
  'host-approvals': {
    title: 'Host approvals',
    eyebrow: 'SAFETY & COMPLIANCE QUEUE',
    description: 'Review pending residential & commercial host applications, inspect EB service connections, and issue approval.',
    metrics: [
      ['4', 'Pending applications'],
      ['142', 'Active approved hosts'],
      ['98.5%', 'Verification rate'],
    ],
    applications: [
      {
        host: 'Sundararajan V.',
        location: 'Besant Nagar, Chennai',
        charger: 'Type 2 AC Wallbox (7.4 kW)',
        ebNo: '04-201-084-112',
        status: 'Pending Review',
      },
      {
        host: 'Kavitha M.',
        location: 'Velachery Bypass Road',
        charger: '15A Dedicated Porch (3.3 kW)',
        ebNo: '04-192-045-981',
        status: 'Documents Verified',
      },
      {
        host: 'Murugan Logistics Yard',
        location: 'Ambattur Industrial Estate',
        charger: 'Dual 22 kW AC Fast Socket',
        ebNo: '04-301-112-402',
        status: 'Pending Electrical Inspection',
      },
    ],
  },
  disputes: {
    title: 'Disputes',
    eyebrow: 'RESOLUTION & ESCALATION',
    description: 'Resolve driver vs host session disputes, overstay penalty appeals, and refund requests.',
    metrics: [
      ['2', 'Open disputes'],
      ['18 min', 'Average resolution time'],
      ['99.1%', 'Satisfied resolution'],
    ],
    cases: [
      {
        caseId: 'DSP-20419',
        driver: 'Karthik S.',
        host: 'Anna Nagar Hub',
        issue: 'Session disconnected early due to power fluctuation',
        amount: '₹84.00 refund requested',
        status: 'Under Review',
      },
      {
        caseId: 'DSP-19842',
        driver: 'Arun P. (UPS Fleet)',
        host: 'Guindy Host #4',
        issue: 'Host vehicle blocked charging bay',
        amount: 'Overstay fee dispute',
        status: 'Resolved · Fee Waived',
      },
    ],
  },
  'platform-stats': {
    title: 'Platform stats',
    eyebrow: 'COMMUNITY MACRO METRICS',
    description: 'Network-wide utilization, total energy distributed, and carbon offset benchmarks.',
    metrics: [
      ['48.6 MWh', 'Total Energy Delivered'],
      ['14.2 Tons', 'CO₂ Emissions Offset'],
      ['2,410', 'Completed Sessions'],
    ],
    statsGrid: [
      { label: 'Active Driver Network', value: '1,840 drivers', change: '+18% this month' },
      { label: 'Verified Community Nodes', value: '142 hosts', change: '+12 new this week' },
      { label: 'Fleet Integration', value: '21 UPS EV Vans', change: '100% electrified in Chennai' },
      { label: 'Total Platform GMV', value: '₹5,84,200', change: '+24% QoQ growth' },
    ],
  },
  'grid-heatmap': {
    title: 'Grid heat map',
    eyebrow: 'TNEB LOAD & CONGESTION',
    description: 'Chennai transformer substation load distribution and dynamic green power corridors.',
    metrics: [
      ['32', 'Monitored Substations'],
      ['Normal', 'Grid Health Index'],
      ['4', 'Congestion Warning Zones'],
    ],
    zones: [
      { substation: 'Anna Nagar 110kV Substation', load: '64% capacity', status: 'Stable', hint: 'Safe for heavy EV charging' },
      { substation: 'Guindy Industrial 230kV', load: '82% capacity', status: 'High Load', hint: 'Peak tariff applied' },
      { substation: 'OMR Cyber Corridor 110kV', load: '58% capacity', status: 'Optimal', hint: 'Solar surplus available' },
      { substation: 'T. Nagar Commercial 110kV', load: '88% capacity', status: 'Congested', hint: 'Shift sessions to post-21:00' },
    ],
  },
  'users-chargers': {
    title: 'Users, chargers',
    eyebrow: 'DIRECTORY & ASSET REGISTRY',
    description: 'Unified management directory of drivers, hosts, commercial fleets, and registered sockets.',
    metrics: [
      ['1,982', 'Total Platform Users'],
      ['184', 'Total Charging Sockets'],
      ['99.4%', 'Network Availability'],
    ],
    directory: [
      { name: 'Ravi Kumar', role: 'EV Driver (UPS Logistics)', id: 'USR-8491', status: 'Active' },
      { name: 'Anna Nagar Community Host', role: 'Host (7.4 kW Wallbox)', id: 'HST-1029', status: 'Online' },
      { name: 'UPS Chennai Depot Fleet', role: 'Commercial Fleet Manager', id: 'FLT-0921', status: 'Active' },
      { name: 'Meena Sundaram', role: 'EV Driver', id: 'USR-7741', status: 'Active' },
    ],
  },
}

