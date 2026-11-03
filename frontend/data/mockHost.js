export const hostSections = {
  kyc: {
    title: 'KYC verification',
    eyebrow: 'HOST COMPLIANCE',
    description: 'Verify host identity, residential/commercial electricity service connection, and bank details.',
    statusBadge: 'Verified & Approved',
    metrics: [
      ['Tier 1', 'Verified Host Tier'],
      ['100%', 'Identity Verified'],
      ['Active', 'EB Service Connection'],
    ],
    details: [
      { label: 'Government ID', value: 'Aadhaar Card (•••• •••• 9214)', status: 'Approved' },
      { label: 'TNEB Consumer No.', value: '04-128-004-982 (Domestic Tariff 1A)', status: 'Approved' },
      { label: 'Installed Sanctioned Load', value: '11 kW 3-Phase Connection', status: 'Approved' },
      { label: 'Payout Account', value: 'HDFC Bank · AC •••• 4402', status: 'Linked' },
    ],
  },
  'add-charger': {
    title: 'Add charger',
    eyebrow: 'NODE REGISTRATION',
    description: 'List a new private wallbox or residential 15A socket on the community charging network.',
    metrics: [
      ['2', 'Registered Chargers'],
      ['7.4 kW', 'Max Charging Speed'],
      ['100%', 'Hardware Uptime'],
    ],
    chargers: [
      {
        name: 'Anna Nagar Home Wallbox #1',
        type: 'Type 2 AC (7.4 kW)',
        access: 'Private Parking / Gate Access',
        status: 'Online & Available',
        rate: '₹12.50 / kWh',
      },
      {
        name: 'Guest Porch 15A Heavy Socket #2',
        type: '15A Standard EV Plug (3.3 kW)',
        access: 'Porch Socket (2-Wheeler / 4-Wheeler)',
        status: 'Online & Available',
        rate: '₹10.00 / kWh',
      },
    ],
  },
  slots: {
    title: 'Slots, quiet hrs',
    eyebrow: 'AVAILABILITY & RULES',
    description: 'Configure daily public charging windows and enforce residential quiet hours.',
    metrics: [
      ['6h', 'Quiet Hours Blackout'],
      ['4', 'Daily Slots Allowed'],
      ['2h', 'Max Session Duration'],
    ],
    rules: [
      { rule: 'Morning Window', time: '06:00 AM - 12:00 PM', policy: 'Public EV Drivers & Fleet', active: true },
      { rule: 'Afternoon Fleet Window', time: '01:00 PM - 05:00 PM', policy: 'UPS / Delivery Priority', active: true },
      { rule: 'Evening Window', time: '05:30 PM - 10:00 PM', policy: 'Community EV Drivers', active: true },
      { rule: 'Residential Quiet Hours', time: '10:00 PM - 06:00 AM', policy: 'Blackout (No New Bookings)', active: true },
    ],
  },
  'checkin-codes': {
    title: 'Check-in codes',
    eyebrow: 'DRIVER HANDSHAKE',
    description: 'Verify driver 6-digit handshake OTP to authorize charger power unlock.',
    metrics: [
      ['482917', 'Active Arrival PIN'],
      ['Ravi K.', 'Assigned EV Driver'],
      ['Tata Nexon', 'Vehicle Arriving'],
    ],
    recentHandshakes: [
      { code: '482917', driver: 'Ravi Kumar (TN-09 EV-2041)', time: 'Scheduled 14:30', status: 'Awaiting Check-in' },
      { code: '912840', driver: 'Senthil M. (TN-01 AK-4911)', time: 'Completed Yesterday', status: 'Success' },
      { code: '334912', driver: 'Karthik S. (TN-07 BW-3810)', time: 'Completed 28 Oct', status: 'Success' },
    ],
  },
  'pricing-hint': {
    title: 'Pricing hint',
    eyebrow: 'SMART TARIFF AI',
    description: 'Dynamic pricing recommendations based on your local TNEB grid tariff and neighborhood demand.',
    metrics: [
      ['₹7.50', 'Base EB Cost / kWh'],
      ['₹12.50', 'Recommended Price'],
      ['+66%', 'Gross Margin'],
    ],
    hints: [
      { window: 'Solar Peak (11:00 - 15:00)', suggested: '₹9.50 / kWh', reason: 'High solar generation, attract delivery vans' },
      { window: 'Evening Rush (17:00 - 21:00)', suggested: '₹14.00 / kWh', reason: 'High neighborhood demand, maximum profit' },
      { window: 'Overnight Quiet (22:00 - 06:00)', suggested: 'Disabled', reason: 'Quiet hours blackout configured' },
    ],
  },
  earnings: {
    title: 'Earnings',
    eyebrow: 'HOST REVENUE & PAYOUTS',
    description: 'Review monthly electricity revenue, kWh dispensed, and bank payout history.',
    metrics: [
      ['₹8,450', 'This month revenue'],
      ['676 kWh', 'Total energy shared'],
      ['₹1,820', 'Next weekly payout'],
    ],
    payouts: [
      { date: '28 Oct 2026', amount: '₹2,450', status: 'Paid to HDFC •••• 4402', ref: 'UPI/2849182049' },
      { date: '21 Oct 2026', amount: '₹3,100', status: 'Paid to HDFC •••• 4402', ref: 'UPI/2194810294' },
      { date: '14 Oct 2026', amount: '₹2,900', status: 'Paid to HDFC •••• 4402', ref: 'UPI/1498102948' },
    ],
  },
  reviews: {
    title: 'Reviews, issues',
    eyebrow: 'COMMUNITY REPUTATION',
    description: 'Driver reviews, cleanliness ratings, and hardware maintenance status.',
    metrics: [
      ['4.9 ★', 'Overall Host Score'],
      ['38', 'Driver reviews'],
      ['100%', 'Issue resolution rate'],
    ],
    reviewsList: [
      { author: 'Ravi Kumar', rating: '5 ★', text: 'Clean porch, socket worked instantly with 6-digit code. Excellent host!', date: 'Yesterday' },
      { author: 'Meena S.', rating: '5 ★', text: 'Great charging spot while delivering packages in Anna Nagar. Fast AC.', date: '3 days ago' },
      { author: 'Vikram R.', rating: '4.8 ★', text: 'Clear parking instructions and easy gate access.', date: 'Last week' },
    ],
  },
}


export * from '@/src/mocks/host'
