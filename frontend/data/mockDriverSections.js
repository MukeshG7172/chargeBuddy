export const driverSections = {
  book: {
    title: 'Book, reschedule',
    eyebrow: 'CHARGING RESERVATION',
    description: 'Select arrival window, reserve dedicated socket time, or reschedule an active reservation.',
    activeBooking: {
      location: 'Anna Nagar Residential Hub #1',
      slot: 'Today · 14:30 - 15:30 (1 Hour)',
      rate: '₹12.50 / kWh · ~22 kWh requested',
      vehicle: 'Tata Nexon EV (TN-09 EV-2041)',
      status: 'Confirmed & Guaranteed',
    },
    availableSlots: [
      { time: 'Today · 14:30 - 15:30', status: 'Your Active Slot', current: true },
      { time: 'Today · 16:00 - 17:00', status: 'Available' },
      { time: 'Today · 17:30 - 18:30', status: 'Available' },
      { time: 'Tomorrow · 08:00 - 09:00', status: 'Available' },
    ],
  },
  'live-session': {
    title: 'Live session',
    eyebrow: 'REAL-TIME TELEMETRY',
    description: 'Active charging session metrics, energy transfer rate, and current battery percentage.',
    vehicle: 'TN-09 EV-2041 · Tata Nexon EV',
    charger: 'Anna Nagar Hub #1 (Type 2 AC)',
    metrics: [
      ['7.2 kW', 'Current Power Flow'],
      ['14.8 kWh', 'Energy Delivered'],
      ['72%', 'Battery SoC'],
    ],
    timeRemaining: '24 minutes to 80% cutoff',
    costAccrued: '₹185.00',
  },
  payment: {
    title: 'UPI QR payment',
    eyebrow: 'INSTANT DIGITAL SETTLEMENT',
    description: 'Scan UPI QR code or pay with PhonePe, Google Pay, or Paytm directly to the host.',
    amount: '₹225.00',
    upiId: 'chargebuddy.host@icici',
    breakdown: [
      { item: 'Energy Charges (18 kWh @ ₹12.50)', amount: '₹225.00' },
      { item: 'Community Grid Access Fee', amount: '₹0.00 (Waived)' },
      { item: 'GST (18% inclusive)', amount: 'Included' },
      { item: 'Net Payable', amount: '₹225.00', bold: true },
    ],
  },
  'trip-planner': {
    title: 'Trip planner',
    eyebrow: 'CORRIDOR CHARGING ALGORITHM',
    description: 'Plan multi-stop intercity or delivery routes with battery SoC arrival guarantees.',
    corridors: [
      {
        name: 'Chennai to Bengaluru (NH 48)',
        distance: '348 km',
        stops: '2 Charging Stops Recommended',
        stopsList: ['Ranipet Community DC (Stop 1)', 'Krishnagiri Hub AC Fast (Stop 2)'],
        estArrivalSoC: '42%',
      },
      {
        name: 'Chennai to Puducherry (ECR Scenic)',
        distance: '152 km',
        stops: '1 Top-up Stop Recommended',
        stopsList: ['Mahabalipuram Host Wallbox (45 min top-up)'],
        estArrivalSoC: '65%',
      },
    ],
  },
  impact: {
    title: 'Impact, reviews',
    eyebrow: 'SUSTAINABILITY & FEEDBACK',
    description: 'Your carbon offset milestones, clean energy achievements, and community host feedback.',
    metrics: [
      ['186 kg', 'CO₂ Saved Today'],
      ['1,420 km', 'Clean Electric Distance'],
      ['4.9 ★', 'Driver Reputation'],
    ],
    badges: ['Green Delivery Pioneer', 'Zero-Emission Week', 'Top Host Partner'],
    hostReviewPrompt: 'Rate your last charging session at Anna Nagar Residential Hub #1',
  },
}

