import React from "react";
import { Zap, MapPin, Route, ShieldCheck, BatteryCharging, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-between p-6 md:p-12">
      {/* Navigation header */}
      <header className="w-full max-w-6xl flex items-center justify-between py-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-600 text-white p-2 rounded-xl shadow-md">
            <Zap className="w-6 h-6 fill-current" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            Charge<span className="text-emerald-600">Share</span>
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Monorepo Initialized
          </span>
        </div>
      </header>

      {/* Hero Content */}
      <div className="max-w-4xl text-center my-16 space-y-6">
        <div className="inline-block px-4 py-1.5 rounded-full bg-slate-100 border border-slate-300 text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Peer-to-Peer EV Charging Point Rental Platform
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Turn Every Idle Home Charger Into a{" "}
          <span className="text-emerald-600 underline decoration-emerald-300 underline-offset-8">
            Neighbourhood Station
          </span>
        </h1>
        <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto">
          Rent private EV chargers nearby, plan charge-optimized long trips, and monetize unused home power capacity with verified neighbours.
        </p>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-10 text-left">
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="p-2.5 w-fit rounded-xl bg-emerald-50 text-emerald-600 mb-3">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Grid-Based Discovery</h3>
            <p className="text-xs text-slate-500 mt-1">
              Find chargers matching connector type, power rating, and live availability.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="p-2.5 w-fit rounded-xl bg-blue-50 text-blue-600 mb-3">
              <Route className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Smart Trip Planner</h3>
            <p className="text-xs text-slate-500 mt-1">
              Optimized charging stops along routes and “I need X% by T” deadline scheduler.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="p-2.5 w-fit rounded-xl bg-purple-50 text-purple-600 mb-3">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Safe Handover</h3>
            <p className="text-xs text-slate-500 mt-1">
              Check-in OTP codes, verified neighbours, and dispute protection layer.
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="p-2.5 w-fit rounded-xl bg-amber-50 text-amber-600 mb-3">
              <BatteryCharging className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">Razorpay UPI & IoT</h3>
            <p className="text-xs text-slate-500 mt-1">
              Dynamic UPI QR code payments upon session completion and kWh tracking.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full max-w-6xl py-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <p>Team Bytespace • Sharan Prashan, Kishore D, Mukesh G, Uganthan M</p>
        <p>Spring Boot 3 + Next.js + PostgreSQL + RabbitMQ + Socket.IO</p>
      </footer>
    </main>
  );
}
