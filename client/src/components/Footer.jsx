import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, HeartHandshake } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-white font-bold text-lg mb-3">
              <Leaf className="w-5 h-5 text-brand-500" />
              FoodBridge
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Connecting surplus food from restaurants, bakeries, hotels, and events with NGOs,
              shelters, volunteers, and disaster relief teams. Every meal shared is 100% free — no
              buying or selling.
            </p>
            <div className="flex items-center gap-4 mt-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-brand-500" /> Human-Verified Food Safety
              </span>
              <span className="inline-flex items-center gap-1">
                <HeartHandshake className="w-4 h-4 text-brand-500" /> Non-Commercial Redistribution
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/nearby-food" className="hover:text-white transition">Nearby Food Finder</Link></li>
              <li><Link to="/disaster-relief" className="hover:text-white transition">Disaster Relief</Link></li>
              <li><Link to="/history" className="hover:text-white transition">Impact & Analytics</Link></li>
              <li><Link to="/chatbot" className="hover:text-white transition">FoodBridge AI Assistant</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Get Involved</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-white transition">Register as Donor</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Register as NGO</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Join as Volunteer</Link></li>
              <li><Link to="/about" className="hover:text-white transition">Food Safety Guidelines</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} FoodBridge – Smart Food Donation & Disaster Relief System.</p>
          <p>All donated food is strictly free of cost. Final safety requires human inspection.</p>
        </div>
      </div>
    </footer>
  );
}
