import { ShieldCheck, HeartHandshake, AlertTriangle, QrCode, Bot } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
        <h1 className="text-3xl font-extrabold text-slate-900">About FoodBridge</h1>
        <p className="mt-4 text-slate-600 leading-relaxed">
          FoodBridge is a smart food donation, redistribution, and disaster relief coordination
          platform built to combat hunger and reduce edible food waste. All food listed on
          FoodBridge is strictly free of charge — buying or selling food is never permitted.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <ShieldCheck className="w-7 h-7 text-brand-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Food Safety & Human Verification</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Every donation records preparation timestamp, storage method (Hot-Held, Refrigerated,
            Frozen, or Room Temperature), allergens, and safe collection deadline. Expired listings
            are automatically locked. Final safety always requires human inspection and compliance
            with applicable food safety standards.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <QrCode className="w-7 h-7 text-brand-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Accountability & QR Verification</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Once a restaurant approves an NGO request, FoodBridge generates a one-time cryptographic
            QR code. Volunteers scan it at pickup and delivery to maintain tamper-resistant
            chain-of-custody timestamps without exposing sensitive database IDs.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <AlertTriangle className="w-7 h-7 text-rose-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Verified Disaster Relief</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Only Admin-verified Disaster Relief Coordinators can publish official emergency alerts
            for floods, earthquakes, cyclones, or landslides, ensuring donors and volunteers respond
            to authentic relief needs.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <Bot className="w-7 h-7 text-brand-600 mb-3" />
          <h2 className="font-bold text-lg text-slate-900">Multilingual AI Assistance</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            The FoodBridge AI Assistant (powered by Google Gemini when configured) supports English,
            Telugu, and Hindi, providing role-aware guidance and authorized real-time database
            lookups.
          </p>
        </div>
      </div>

      <div className="bg-brand-50 rounded-2xl p-6 border border-brand-200 flex items-start gap-4">
        <HeartHandshake className="w-8 h-8 text-brand-700 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-bold text-slate-900">Who Uses FoodBridge?</h3>
          <p className="text-sm text-slate-700 mt-1">
            Restaurants, hotels, cafes, bakeries, marriage halls, catering services, supermarkets,
            NGOs, orphanages, old-age homes, homeless shelters, community kitchens, volunteers,
            and disaster relief coordinators.
          </p>
        </div>
      </div>
    </div>
  );
}
