# Charge Buddy — Peer-to-Peer EV Charging Point Rental Platform

> **“Turn every idle home charger into a neighbourhood charging station.”**

**Team Name:** Bytespace  
**Trainer:** Akash J   
**Team Members:** Sharan Prashanth S, Kishore D, Mukesh G, Uganthan M  

---

## ⚡ Project Overview
Public EV charging infrastructure is limited, frequently congested, and capital-intensive to build. Meanwhile, millions of residential and private chargers sit idle for the majority of the day.

**Charge Buddy** bridges this gap through a peer-to-peer EV charging marketplace featuring:
- **Grid-Based Charger Discovery:** Map-based search filtered by connector types (Type 2, CCS, CHAdeMO, 3-Pin), power (kW), and live availability.
- **Smart Charge-Aware Trip Planner:** Multi-stop charging itinerary optimizer with road circuity simulation and "I need X% by T" deadline scheduler.
- **Strict Concurrency Booking:** Double-booking prevention with pessimistic locking and flexible rescheduling.
- **Safe Handover Protocol:** 6-digit OTP check-in mechanism to prevent squatting and start charging sessions.
- **Charge-and-Pay Session Tracker:** Automated cost calculations and Razorpay UPI QR code payment flow.
- **Real-Time Telemetry:** RabbitMQ event broker paired with Socket.IO for real-time alerts without polling.
- **Green Impact Dashboard:** Tracks CO₂ emissions avoided and equivalent new physical stations saved.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js (App Router, React 18/19), Tailwind CSS, Lucide Icons, Axios, Socket.IO Client |
| **Backend** | Java 21, Spring Boot 3.3.x, Spring Security 6, JWT, Spring Data JPA, Spring AMQP |
| **Database** | PostgreSQL 16 (via Supabase / Local Docker Compose) |
| **Messaging** | RabbitMQ 3.13 (AMQP with Topic Exchanges) |
| **Real-Time Communication** | Socket.IO |
| **Payment Gateway** | Razorpay Test API (UPI QR Code Flow) |
| **Testing** | JUnit 5, Mockito, Postman |
| **Cloud & Deployment** | AWS (EC2/ECS, S3, RDS), Docker Compose |

---

## 📁 Monorepo Directory Layout

```
ChargeBuddy/
├── backend/                     # Java 21 & Spring Boot 3 Backend
│   ├── src/main/java/com/chargeshare/
│   │   ├── ChargeShareApplication.java
│   │   ├── config/              # Security, RabbitMQ, Razorpay configs
│   │   ├── security/            # JWT filters, UserDetails service
│   │   ├── user/                # Driver/Host/Admin management
│   │   ├── vehicle/             # EV models, connectors, battery capacities
│   │   ├── charger/             # Charger listings, hardware specs
│   │   ├── availability/        # Recurring slots & host quiet hours
│   │   ├── search/              # Haversine nearby geo-discovery
│   │   ├── trip/                # Multi-stop trip planner & deadline engine
│   │   ├── booking/             # Slot reservations & conflict prevention
│   │   ├── session/             # Active charging sessions & kWh metering
│   │   ├── payment/             # Razorpay UPI QR order generation & webhooks
│   │   ├── review/              # Mutual ratings & trust building
│   │   ├── impact/              # CO2 and green metrics calculator
│   │   ├── notification/        # RabbitMQ AMQP message consumers/producers
│   │   ├── scheduler/           # Automated booking expiration jobs
│   │   └── exception/           # Global exception handling
│   ├── src/main/resources/      # application.yml configuration
│   └── pom.xml                  # Maven dependencies & build settings
│
├── frontend/                    # Next.js & Tailwind CSS Frontend
│   ├── src/
│   │   ├── app/                 # Next.js App Router (pages & layouts)
│   │   ├── components/          # Reusable UI widgets & map pins
│   │   ├── lib/                 # Axios API & Socket.IO clients
│   │   └── types/               # TypeScript interfaces
│   ├── public/                  # Static assets & icons
│   ├── package.json             # NPM dependencies & scripts
│   ├── tailwind.config.ts       # Tailwind CSS design system
│   └── tsconfig.json            # TypeScript configuration
│
├── docker-compose.yml           # Local dev services (PostgreSQL + RabbitMQ)
├── .gitignore                   # Global VCS ignore configuration
└── README.md                    # Project documentation & team guide
```

---

## 🚀 Quickstart for Local Development

### Prerequisites
- **Java 21** (`java -version`)
- **Maven 3.9+** (`mvn -version`)
- **Node.js 18+** & **npm 9+** (`node -v`, `npm -v`)
- **Docker & Docker Compose** (Optional for local PostgreSQL & RabbitMQ)

### 1. Start Local Infrastructure (Database & RabbitMQ)
```bash
docker compose up -d
```
- PostgreSQL available on `localhost:5432` (db: `chargeshare_db`)
- RabbitMQ AMQP on `localhost:5672`
- RabbitMQ Management Console on `http://localhost:15672` (User: `chargebuddy`, Pass: `chargebuddy_pass`)

### 2. Run Spring Boot Backend
```bash
cd backend
JAVA_HOME=/usr/lib/jvm/java-21-openjdk mvn spring-boot:run
```
- Health Check: `http://localhost:8080/api/health`

### 3. Run Next.js Frontend
```bash
cd frontend
npm run dev
```
- Open [http://localhost:3000](http://localhost:3000) in your browser.
