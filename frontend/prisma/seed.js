const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting Charge Buddy PostgreSQL database seeding...')

  // Clean existing records in reverse dependency order
  await prisma.greenImpactMetric.deleteMany()
  await prisma.review.deleteMany()
  await prisma.payment.deleteMany()
  await prisma.chargingSession.deleteMany()
  await prisma.booking.deleteMany()
  await prisma.fleetSchedule.deleteMany()
  await prisma.fleetVehicle.deleteMany()
  await prisma.quietHours.deleteMany()
  await prisma.availabilitySlot.deleteMany()
  await prisma.charger.deleteMany()
  await prisma.vehicle.deleteMany()
  await prisma.user.deleteMany()

  // 1. Seed Users
  console.log('👤 Seeding Users...')
  const driverUser = await prisma.user.create({
    data: {
      email: 'driver@chargebuddy.in',
      fullName: 'Mukesh G (EV Driver)',
      role: 'DRIVER',
      loginPin: '482917',
      isVerified: true,
      walletBalance: 1500.00,
      phoneNumber: '+91 98765 43210',
    },
  })

  const hostUser = await prisma.user.create({
    data: {
      email: 'host@chargebuddy.in',
      fullName: 'Ramesh Kumar (Host)',
      role: 'HOST',
      loginPin: '482917',
      isVerified: true,
      walletBalance: 4200.00,
      phoneNumber: '+91 98765 12345',
    },
  })

  const fleetUser = await prisma.user.create({
    data: {
      email: 'fleet@ups-chennai.com',
      fullName: 'Sharan P (UPS Dispatcher)',
      role: 'FLEET_DISPATCHER',
      loginPin: '992041',
      isVerified: true,
      walletBalance: 25000.00,
      phoneNumber: '+91 98765 67890',
    },
  })

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@chargebuddy.in',
      fullName: 'Akash J (Platform Admin)',
      role: 'ADMIN',
      loginPin: '999999',
      isVerified: true,
      walletBalance: 0.00,
      phoneNumber: '+91 98765 00000',
    },
  })

  // 2. Seed Driver Vehicles
  console.log('🚗 Seeding Vehicles...')
  const nexonVehicle = await prisma.vehicle.create({
    data: {
      userId: driverUser.id,
      makeModel: 'Tata Nexon EV Max',
      regNumber: 'TN-01 EV-1008',
      connectorType: 'TYPE_2',
      batteryCapacityKwh: 40.5,
      maxChargingRateKw: 30.0,
      efficiencyKmPerKwh: 7.2,
      isDefault: true,
    },
  })

  await prisma.vehicle.create({
    data: {
      userId: driverUser.id,
      makeModel: 'MG ZS EV',
      regNumber: 'TN-02 EV-4421',
      connectorType: 'CCS_2',
      batteryCapacityKwh: 50.3,
      maxChargingRateKw: 50.0,
      efficiencyKmPerKwh: 6.8,
      isDefault: false,
    },
  })

  // 3. Seed Chargers (Aligned with Leaflet Map and mockChargers.js)
  console.log('⚡ Seeding Chargers...')
  const c1 = await prisma.charger.create({
    data: {
      hostId: hostUser.id,
      title: 'Anna Nagar Home Charger',
      address: 'Anna Nagar, Chennai',
      latitude: 13.0850,
      longitude: 80.2101,
      connectorType: 'TYPE_2',
      powerOutputKw: 7.4,
      pricePerKwh: 14.00,
      pricingModel: 'PER_KWH',
      status: 'AVAILABLE',
      accessInstructions: 'Driveway on left of green gate. Smart meter on wall.',
      checkinPasscode: '2026',
    },
  })

  const c2 = await prisma.charger.create({
    data: {
      hostId: hostUser.id,
      title: 'Kilpauk Apartment Pool',
      address: 'Kilpauk, Chennai',
      latitude: 13.0780,
      longitude: 80.2350,
      connectorType: 'TYPE_2',
      powerOutputKw: 11.0,
      pricePerHour: 12.00,
      pricingModel: 'PER_HOUR',
      status: 'AVAILABLE',
      accessInstructions: 'Basement parking slot B-14. Security has gate access.',
      checkinPasscode: '1102',
    },
  })

  const c3 = await prisma.charger.create({
    data: {
      hostId: hostUser.id,
      title: 'VR Mall Fast Charger',
      address: 'Aminjikarai, Chennai',
      latitude: 13.0890,
      longitude: 80.1980,
      connectorType: 'CCS_2',
      powerOutputKw: 60.0,
      pricePerKwh: 18.00,
      pricingModel: 'PER_KWH',
      status: 'BUSY',
      accessInstructions: 'Ground floor EV charging bay near Entry Gate 3.',
      checkinPasscode: '6001',
    },
  })

  const c4 = await prisma.charger.create({
    data: {
      hostId: hostUser.id,
      title: 'T. Nagar Community Hub',
      address: 'T. Nagar, Chennai',
      latitude: 13.0418,
      longitude: 80.2341,
      connectorType: 'TYPE_2',
      powerOutputKw: 22.0,
      pricePerKwh: 16.00,
      pricingModel: 'PER_KWH',
      status: 'AVAILABLE',
      accessInstructions: 'Community park parking area. Well lit at night.',
      checkinPasscode: '2204',
    },
  })

  // 4. Seed Availability Slots and Quiet Hours
  console.log('⏰ Seeding Availability Slots & Quiet Hours...')
  for (let day = 1; day <= 7; day++) {
    await prisma.availabilitySlot.create({
      data: {
        chargerId: c1.id,
        dayOfWeek: day,
        startTime: '06:00',
        endTime: '23:00',
      },
    })
    await prisma.quietHours.create({
      data: {
        chargerId: c1.id,
        dayOfWeek: day,
        quietStart: '14:00',
        quietEnd: '16:00',
        reason: 'Host Family Rest & Afternoon Quiet Time',
      },
    })
  }

  // 5. Seed Active Booking & Session for TicketView.jsx
  console.log('🎟️ Seeding Active Booking & Session...')
  const now = new Date()
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
  const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000)

  const activeBooking = await prisma.booking.create({
    data: {
      driverId: driverUser.id,
      chargerId: c1.id,
      vehicleId: nexonVehicle.id,
      startTime: oneHourAgo,
      endTime: oneHourLater,
      status: 'IN_PROGRESS',
      estimatedCost: 280.00,
      finalCost: null,
      checkinOtp: '482917',
      isCheckedIn: true,
    },
  })

  await prisma.chargingSession.create({
    data: {
      bookingId: activeBooking.id,
      actualStartTime: oneHourAgo,
      initialSocPercent: 24.0,
      finalSocPercent: 68.0,
      energyDeliveredKwh: 17.8,
      totalAmount: 249.20,
      sessionStatus: 'STARTED',
    },
  })

  // 6. Seed Delivery-Fleet Vehicles (UPS Fleet Mode)
  console.log('🚚 Seeding Delivery Fleet Vehicles...')
  const fleetData = [
    {
      regNumber: 'TN-09 EV-2041',
      driverName: 'Ravi K',
      batterySoc: 72,
      rangeKm: 92.0,
      status: 'MOVING',
      currentLat: 13.0450,
      currentLng: 80.2250,
      currentRoute: '28 of 40 stops',
    },
    {
      regNumber: 'TN-09 EV-2057',
      driverName: 'Meena S',
      batterySoc: 41,
      rangeKm: 54.0,
      status: 'CHARGING',
      currentLat: 13.0180,
      currentLng: 80.2120,
      currentRoute: '12 of 38 stops',
    },
    {
      regNumber: 'TN-09 EB-1103',
      driverName: 'Arun P',
      batterySoc: 18,
      rangeKm: 22.0,
      status: 'AT_RISK',
      currentLat: 13.0620,
      currentLng: 80.2450,
      currentRoute: '9 of 45 stops',
    },
    {
      regNumber: 'TN-09 EV-2062',
      driverName: 'Divya M',
      batterySoc: 0,
      rangeKm: 0.0,
      status: 'IDLE',
      currentLat: 13.0065,
      currentLng: 80.2010,
      currentRoute: 'Route not started',
    },
  ]

  for (const f of fleetData) {
    await prisma.fleetVehicle.create({ data: f })
  }

  // 7. Seed Green Impact Metric
  console.log('🌿 Seeding Green Impact Metrics...')
  await prisma.greenImpactMetric.create({
    data: {
      userId: driverUser.id,
      totalKwhDelivered: 1240.5,
      co2SavedKg: 442.8,
      stationsAvoidedCount: 8,
    },
  })

  console.log('✅ Charge Buddy database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

