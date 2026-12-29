import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Truck, MapPin, CheckCircle2, QrCode, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function VolunteerDashboard() {
  const [volunteer, setVolunteer] = useState(null);
  const [myPickups, setMyPickups] = useState([]);
  const [openPickups, setOpenPickups] = useState([]);
  const [emergencyRequests, setEmergencyRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [assignRes, erRes] = await Promise.all([
        api.get('/tracking/volunteer/assignments'),
        api.get('/disasters/requests'),
      ]);
      setVolunteer(assignRes.data.volunteer);
      setMyPickups(assignRes.data.myPickups || []);
      setOpenPickups(assignRes.data.openPickups || []);
      setEmergencyRequests(
        (erRes.data.emergencyRequests || []).filter((e) => !e.assignedVolunteer && e.status !== 'Fulfilled')
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load volunteer dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleAvailability = async (nextAvailability) => {
    try {
      await api.put('/auth/profile', { availability: nextAvailability });
      toast.success(`Availability set to ${nextAvailability}`);
      loadData();
    } catch {
      toast.error('Failed to update availability.');
    }
  };

  const acceptPickup = async (pickupId) => {
    try {
      const { data } = await api.post(`/tracking/volunteer/accept/${pickupId}`);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not claim pickup.');
    }
  };

  const acceptEmergency = async (erId) => {
    try {
      const { data } = await api.post(`/disasters/requests/${erId}/accept`);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept emergency delivery.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Volunteer Coordination Dashboard</h1>
          <p className="text-sm text-slate-600">
            Area: {volunteer?.areaOfOperation} • Vehicle: {volunteer?.vehicleType} • Completed:{' '}
            <strong>{volunteer?.completedDeliveries ?? 0}</strong> • Reputation:{' '}
            <strong className="text-brand-700">{volunteer?.reputationScore ?? 100}/100</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Status:</span>
          {['AVAILABLE', 'OFFLINE'].map((st) => (
            <button
              key={st}
              onClick={() => toggleAvailability(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                volunteer?.availability === st
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Active & Past Assignments */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-lg text-slate-900">My Assigned Pickups & Deliveries</h2>
          <span className="text-xs text-slate-500">{myPickups.length} assignments</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading assignments...</div>
        ) : myPickups.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No pickups assigned to you yet. Claim an open pickup below!
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myPickups.map((p) => (
              <div key={p._id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{p.donation?.foodName}</span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    <strong>Pickup:</strong> {p.restaurant?.restaurantName} — {p.donation?.pickupAddress}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Deliver to:</strong> {p.ngo?.ngoName} — {p.foodRequest?.beneficiaryLocation?.address}
                  </p>
                </div>
                <Link
                  to={`/tracking/${p._id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700 w-fit"
                >
                  <QrCode className="w-4 h-4" /> Open Live Tracking & QR Scanner
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Open Pickups Waiting for Volunteer */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-lg text-slate-900">Open Approved Pickups Available to Claim</h2>
        </div>
        {openPickups.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">No unclaimed pickups at the moment.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {openPickups.map((p) => (
              <div key={p._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 text-sm">{p.donation?.foodName}</h3>
                  <p className="text-xs text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {p.restaurant?.restaurantName} ({p.donation?.pickupAddress}) →{' '}
                    {p.ngo?.ngoName}
                  </p>
                </div>
                <button
                  onClick={() => acceptPickup(p._id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                >
                  <CheckCircle2 className="w-4 h-4" /> Accept Assignment
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Emergency Relief Assignments */}
      <section className="bg-white rounded-2xl border border-rose-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-rose-100 bg-rose-50/60 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
          <h2 className="font-bold text-lg text-rose-950">Emergency Relief Requests Needing Volunteers</h2>
        </div>
        {emergencyRequests.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">No unassigned emergency requests right now.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {emergencyRequests.map((er) => (
              <div key={er._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{er.title}</span>
                    <StatusBadge status={er.priorityLevel} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {er.deliveryAddress} • {er.requiredMealPackets} meal packets ({er.requiredFoodQuantityKg} kg)
                  </p>
                </div>
                <button
                  onClick={() => acceptEmergency(er._id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  <Truck className="w-4 h-4" /> Accept Emergency Delivery
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
