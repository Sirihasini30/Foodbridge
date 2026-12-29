import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import toast from 'react-hot-toast';
import { AlertTriangle, PlusCircle, HeartHandshake, Truck, Phone } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import '../components/LeafletFix';

export default function DisasterReliefPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [disasters, setDisasters] = useState([]);
  const [requests, setRequests] = useState([]);
  const [showCreateDisaster, setShowCreateDisaster] = useState(false);
  const [contributeTarget, setContributeTarget] = useState(null);
  const [contribForm, setContribForm] = useState({ quantityKg: '15', mealPackets: '35', notes: '' });
  const [form, setForm] = useState({
    disasterName: '',
    disasterType: 'Flood',
    description: '',
    affectedLocation: '',
    city: '',
    state: '',
    lat: '17.375',
    lng: '78.498',
    estimatedAffectedPopulation: '200',
    requiredFoodQuantityKg: '150',
    requiredMealPackets: '350',
    emergencyContactName: user?.fullName || '',
    emergencyContactPhone: user?.phone || '',
    priorityLevel: 'Critical',
  });
  const [docs, setDocs] = useState([]);

  const loadData = async () => {
    try {
      const [statsRes, disRes, reqRes] = await Promise.all([
        api.get('/disasters/stats'),
        api.get('/disasters'),
        api.get('/disasters/requests'),
      ]);
      setStats(statsRes.data.stats);
      setDisasters(disRes.data.disasters || []);
      setRequests(reqRes.data.emergencyRequests || []);
    } catch {
      toast.error('Failed to load disaster relief data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublishDisaster = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      for (const f of docs) fd.append('supportingDocuments', f);
      const { data } = await api.post('/disasters', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      setShowCreateDisaster(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to publish emergency alert.');
    }
  };

  const handleContributeSubmit = async (e) => {
    e.preventDefault();
    if (!contributeTarget) return;
    try {
      const { data } = await api.post(`/disasters/requests/${contributeTarget._id}/contribute`, {
        quantityKg: Number(contribForm.quantityKg),
        mealPackets: Number(contribForm.mealPackets) || 0,
        notes: contribForm.notes,
      });
      toast.success(data.message);
      setContributeTarget(null);
      setContribForm({ quantityKg: '15', mealPackets: '35', notes: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Contribution failed.');
    }
  };

  const handleVolunteerAccept = async (erId) => {
    try {
      const { data } = await api.post(`/disasters/requests/${erId}/accept`);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to accept emergency assignment.');
    }
  };

  const canPublishDisaster =
    user && (user.role === 'DISASTER_COORDINATOR' || user.role === 'ADMIN') && user.isVerified;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
            <AlertTriangle className="w-4 h-4" /> Verified Emergency Relief Operations
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Disaster Relief Food Distribution
          </h1>
          <p className="text-sm text-slate-600">
            Only Admin-verified coordinators can publish official emergencies. Unverified reports are never shown as confirmed alerts.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {user && ['NGO', 'DISASTER_COORDINATOR', 'ADMIN'].includes(user.role) && (
            <Link
              to="/disaster-relief/request"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 shadow-sm"
            >
              <PlusCircle className="w-4 h-4" /> Submit Emergency Request
            </Link>
          )}
          {canPublishDisaster && (
            <button
              onClick={() => setShowCreateDisaster(!showCreateDisaster)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              {showCreateDisaster ? 'Close Alert Form' : 'Publish Verified Emergency'}
            </button>
          )}
        </div>
      </div>

      {/* Pending Verification Banner */}
      {user && !user.isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
          <p className="font-bold text-sm">Account Verification Pending (Admin Approval Required)</p>
          <p>
            Your <strong>{user.role}</strong> account is currently <strong>{user.verificationStatus}</strong>.
            Only Admin-verified Restaurants, NGOs, and Coordinators can contribute food or submit
            emergency requests.
          </p>
          <p>
            <strong>To verify in demo mode:</strong> Log in as Admin (<code>admin@foodbridge.demo</code>{' '}
            / <code>Password@123</code>), open the Admin Dashboard, and click <strong>Approve</strong>{' '}
            next to your account — or sign in directly with a verified demo restaurant account (
            <code>restaurant@foodbridge.demo</code> / <code>Password@123</code>).
          </p>
        </div>
      )}

      {/* Emergency Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Affected People', value: stats?.totalAffectedPeople ?? 0 },
          { label: 'Food Requested (kg)', value: stats?.totalFoodRequestedKg ?? 0 },
          { label: 'Food Collected (kg)', value: stats?.totalFoodCollectedKg ?? 0 },
          { label: 'Food Distributed (kg)', value: stats?.totalFoodDistributedKg ?? 0 },
          { label: 'Pending Requests', value: stats?.pendingEmergencyRequests ?? 0 },
          { label: 'Active Volunteers', value: stats?.activeVolunteers ?? 0 },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <p className="text-[11px] text-slate-500">{item.label}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{item.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Publish Disaster Form */}
      {showCreateDisaster && canPublishDisaster && (
        <form onSubmit={handlePublishDisaster} className="bg-white rounded-2xl border border-rose-200 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-lg text-slate-900">Register Verified Emergency Alert</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input required placeholder="Disaster Name *" value={form.disasterName} onChange={(e) => setForm({ ...form, disasterName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <select value={form.disasterType} onChange={(e) => setForm({ ...form, disasterType: e.target.value })} className="px-3 py-2 rounded-xl border text-sm">
              {['Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Fire', 'Drought', 'Other'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select value={form.priorityLevel} onChange={(e) => setForm({ ...form, priorityLevel: e.target.value })} className="px-3 py-2 rounded-xl border text-sm">
              {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <input required placeholder="Affected Location / Camp *" value={form.affectedLocation} onChange={(e) => setForm({ ...form, affectedLocation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="State *" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input type="number" required placeholder="Affected Population *" value={form.estimatedAffectedPopulation} onChange={(e) => setForm({ ...form, estimatedAffectedPopulation: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input type="number" required placeholder="Required Food (kg) *" value={form.requiredFoodQuantityKg} onChange={(e) => setForm({ ...form, requiredFoodQuantityKg: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input type="number" required placeholder="Required Meal Packets *" value={form.requiredMealPackets} onChange={(e) => setForm({ ...form, requiredMealPackets: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="Emergency Contact Name *" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <input required placeholder="Emergency Contact Phone *" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} className="px-3 py-2 rounded-xl border text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="Lat" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
              <input placeholder="Lng" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className="px-3 py-2 rounded-xl border text-xs" />
            </div>
            <textarea rows={2} placeholder="Situation details..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-xl border text-sm" />
            <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setDocs(Array.from(e.target.files))} className="text-xs self-center" />
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700">
            Publish Emergency Alert
          </button>
        </form>
      )}

      {/* Affected Locations Map */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
        <div className="h-[320px] rounded-xl overflow-hidden">
          <MapContainer center={[17.385, 78.4867]} zoom={11} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {disasters.map((d) => {
              const c = d.location?.coordinates;
              if (!c || c.length !== 2) return null;
              return (
                <Marker key={d._id} position={[c[1], c[0]]}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-rose-700">{d.disasterName}</p>
                      <p>{d.disasterType} • {d.priorityLevel}</p>
                      <p>{d.affectedLocation}, {d.city}</p>
                      <p>Needed: {d.requiredMealPackets} packets</p>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Verified Disasters List */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Verified Active Emergencies</h2>
        {disasters.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border">
            No active verified disaster alerts currently reported.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {disasters.map((d) => (
              <div key={d._id} className="bg-white rounded-2xl border border-rose-200 shadow-sm p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">{d.disasterName}</h3>
                    <p className="text-xs text-slate-600">
                      {d.disasterType} • {d.affectedLocation}, {d.city}, {d.state}
                    </p>
                  </div>
                  <StatusBadge status={d.priorityLevel} />
                </div>
                <p className="text-xs text-slate-600">{d.description}</p>
                <div className="grid grid-cols-3 gap-2 bg-rose-50/70 rounded-xl p-3 text-xs">
                  <div>
                    <span className="text-slate-500">Affected:</span> <strong>{d.estimatedAffectedPopulation}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Required:</span> <strong>{d.requiredFoodQuantityKg} kg</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Collected:</span> <strong>{d.collectedFoodQuantityKg} kg</strong>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-rose-600" /> {d.emergencyContactName}: {d.emergencyContactPhone}
                  </span>
                  <span className="text-emerald-700 font-semibold">Verified Alert</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Emergency Food Requests */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Emergency Food Requests</h2>
        {requests.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border">
            No emergency food requests submitted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((er) => (
              <div key={er._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900">{er.title}</h3>
                    <StatusBadge status={er.priorityLevel} />
                    <StatusBadge status={er.status} />
                  </div>
                  <p className="text-xs text-slate-600">{er.description}</p>
                  <p className="text-xs text-slate-700">
                    Address: {er.deliveryAddress} • Fulfilled:{' '}
                    <strong>
                      {er.fulfilledQuantityKg} / {er.requiredFoodQuantityKg} kg
                    </strong>{' '}
                    ({er.requiredMealPackets} meal packets)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  {user?.role === 'RESTAURANT' && er.status !== 'Fulfilled' && (
                    <button
                      onClick={() => {
                        if (!user.isVerified) {
                          toast.error('Your restaurant must be approved by Admin first (see banner above).');
                          return;
                        }
                        setContributeTarget(er);
                      }}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
                        user.isVerified
                          ? 'bg-brand-600 text-white hover:bg-brand-700'
                          : 'bg-slate-200 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      <HeartHandshake className="w-4 h-4" /> Contribute Food
                    </button>
                  )}
                  {user?.role === 'VOLUNTEER' && !er.assignedVolunteer && (
                    <button
                      onClick={() => handleVolunteerAccept(er._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      <Truck className="w-4 h-4" /> Accept Delivery
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contribute Food Modal */}
      {contributeTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleContributeSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">Contribute Food to Emergency Request</h3>
            <p className="text-xs text-slate-600">
              {contributeTarget.title} • {contributeTarget.deliveryAddress}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity (kg) *</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  required
                  value={contribForm.quantityKg}
                  onChange={(e) => setContribForm({ ...contribForm, quantityKg: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Meal Packets</label>
                <input
                  type="number"
                  min="1"
                  value={contribForm.mealPackets}
                  onChange={(e) => setContribForm({ ...contribForm, mealPackets: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Packaging Details</label>
              <textarea
                rows={2}
                value={contribForm.notes}
                onChange={(e) => setContribForm({ ...contribForm, notes: e.target.value })}
                placeholder="Hot-packed trays ready for pickup..."
                className="w-full px-3 py-2 rounded-xl border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setContributeTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700">
                Confirm Contribution
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
