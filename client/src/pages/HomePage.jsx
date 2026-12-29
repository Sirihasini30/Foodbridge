import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  QrCode,
  Truck,
  ArrowRight,
  Utensils,
  Building2,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user, getDashboardRoute } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/analytics/overview')
      .then(({ data }) => setStats(data.analytics))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-emerald-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-100 text-xs font-semibold mb-5 border border-white/20">
                <Leaf className="w-3.5 h-3.5" /> 100% Free Non-Commercial Redistribution
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Rescue Surplus Food.{' '}
                <span className="text-brand-200">Deliver Rapid Disaster Relief.</span>
              </h1>
              <p className="mt-5 text-brand-50/90 text-base sm:text-lg leading-relaxed max-w-xl">
                FoodBridge connects restaurants, hotels, bakeries, and caterers directly with
                verified NGOs, orphanages, shelters, volunteers, and emergency relief teams using
                live geolocation, QR verification, and Gemini AI guidance.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                {user ? (
                  <Link
                    to={getDashboardRoute()}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-800 font-bold text-sm hover:bg-brand-50 transition shadow-md"
                  >
                    Go to Your Dashboard <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-800 font-bold text-sm hover:bg-brand-50 transition shadow-md"
                  >
                    Join FoodBridge <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/nearby-food"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-700/80 text-white font-semibold text-sm hover:bg-brand-600 transition border border-white/20"
                >
                  <MapPin className="w-4 h-4" /> Find Nearby Food
                </Link>
                <Link
                  to="/disaster-relief"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 transition shadow-md"
                >
                  <AlertTriangle className="w-4 h-4" /> Disaster Relief
                </Link>
              </div>
            </div>

            {/* Live Impact Summary Card */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-lg text-white">Live Platform Impact</h2>
                <span className="text-[11px] bg-white/15 px-2.5 py-1 rounded-full text-brand-100">
                  Database Metrics
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 rounded-xl p-4">
                  <p className="text-xs text-brand-100">Estimated Meals Donated*</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {stats ? stats.estimatedMealsDonated.toLocaleString() : '—'}
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-4">
                  <p className="text-xs text-brand-100">Successful Deliveries</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {stats ? stats.totalSuccessfulDonations.toLocaleString() : '—'}
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-4">
                  <p className="text-xs text-brand-100">Verified Donors & NGOs</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {stats
                      ? (stats.totalRegisteredRestaurants + stats.totalRegisteredNGOs).toLocaleString()
                      : '—'}
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-4">
                  <p className="text-xs text-brand-100">Active Volunteers</p>
                  <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                    {stats ? stats.totalActiveVolunteers.toLocaleString() : '—'}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-brand-100/80 mt-4">
                *Meal counts and CO2 savings are estimates based on configurable serving weights (
                {stats?.assumptions?.servingSizeKg || 0.4} kg/meal).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Two Core Scenarios */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Two Mission-Critical Workflows
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            Built for everyday surplus redistribution and rapid emergency food coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center mb-4">
              <Utensils className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">A. Everyday Surplus Food Donation</h3>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              Restaurants, hotels, marriage halls, bakeries, and supermarkets publish safe surplus
              food with storage and collection deadlines. Nearby NGOs reserve exact quantities,
              assign volunteers, and verify pickups via secure QR codes.
            </p>
            <Link
              to="/nearby-food"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 mt-4"
            >
              Browse Available Donations <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-7 border border-rose-200 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">B. Disaster Relief Food Distribution</h3>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              During floods, cyclones, earthquakes, or landslides, verified Disaster Relief
              Coordinators publish priority alerts. Restaurants pledge meal packets and volunteers
              deliver directly to relief camps mapped in real time.
            </p>
            <Link
              to="/disaster-relief"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700 hover:text-rose-800 mt-4"
            >
              Open Disaster Relief Portal <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Food Safety Checks',
                desc: 'Configurable preparation, storage temperature, and deadline validation with mandatory human verification.',
              },
              {
                icon: QrCode,
                title: 'Secure QR Handover',
                desc: 'Cryptographic QR tokens verify both pickup and delivery once, preventing duplicate claims.',
              },
              {
                icon: Truck,
                title: 'Live Socket.IO Tracking',
                desc: 'Real-time volunteer status transitions and opt-in GPS updates during active deliveries.',
              },
              {
                icon: Building2,
                title: 'Beneficiary Registry',
                desc: 'NGOs manage orphanages, shelters, old-age homes, and permitted hospital distributions.',
              },
            ].map((item) => (
              <div key={item.title} className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <item.icon className="w-7 h-7 text-brand-600 mb-3" />
                <h4 className="font-bold text-slate-900 text-base">{item.title}</h4>
                <p className="text-slate-600 text-xs mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-brand-50 border border-brand-200 rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <Users className="w-10 h-10 text-brand-700 shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-slate-900">Ready to Bridge the Gap?</h3>
              <p className="text-slate-600 text-sm mt-1">
                Register as a Restaurant / Food Donor, NGO, Volunteer, or Disaster Relief Coordinator.
              </p>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition"
            >
              Create Account
            </Link>
            <Link
              to="/about"
              className="px-5 py-2.5 rounded-xl bg-white text-slate-700 font-semibold text-sm border border-slate-300 hover:bg-slate-50 transition"
            >
              Learn More
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
