import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Building2, MapPin } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const CATEGORIES = [
  'Orphanage',
  'Old-Age Home',
  'Homeless Shelter',
  'Slum Area',
  'Poor Community',
  'Community Food Centre',
  'Government Hospital',
  'Disaster-Affected Community',
];

export default function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    category: 'Orphanage',
    hospitalPermissionConfirmed: false,
    address: '',
    city: '',
    state: '',
    lng: '78.4867',
    lat: '17.3850',
    contactPerson: '',
    contactPhone: '',
    estimatedPeople: '50',
    dailyFoodRequirementKg: '20',
  });

  const loadBeneficiaries = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/beneficiaries');
      setBeneficiaries(data.beneficiaries || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load beneficiaries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBeneficiaries();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/beneficiaries', form);
      toast.success(data.message);
      setForm((prev) => ({ ...prev, name: '', address: '', contactPerson: '', contactPhone: '' }));
      loadBeneficiaries();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not register beneficiary.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this beneficiary record?')) return;
    try {
      await api.delete(`/beneficiaries/${id}`);
      toast.success('Beneficiary removed.');
      loadBeneficiaries();
    } catch (err) {
      toast.error('Failed to delete beneficiary.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Form */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-fit">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-5 h-5 text-brand-600" /> Register Beneficiary
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Add orphanages, shelters, communities, or permitted hospitals for food distribution.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Organization Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          {form.category === 'Government Hospital' && (
            <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <input
                type="checkbox"
                checked={form.hospitalPermissionConfirmed}
                onChange={(e) => setForm({ ...form, hospitalPermissionConfirmed: e.target.checked })}
                className="mt-0.5"
              />
              <span>
                I confirm formal authorization/permission has been obtained from the Government Hospital administration.
              </span>
            </label>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
            <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input required placeholder="State *" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Contact Person *" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <input required placeholder="Contact Phone *" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Estimated People</label>
              <input type="number" min="1" required value={form.estimatedPeople} onChange={(e) => setForm({ ...form, estimatedPeople: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Daily Need (kg)</label>
              <input type="number" min="1" required value={form.dailyFoodRequirementKg} onChange={(e) => setForm({ ...form, dailyFoodRequirementKg: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Latitude" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
            <input placeholder="Longitude" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 text-xs" />
          </div>

          <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700">
            Save Beneficiary
          </button>
        </form>
      </div>

      {/* List */}
      <div className="lg:col-span-2 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Registered Beneficiary Locations</h2>
        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">Loading...</div>
        ) : beneficiaries.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500 border border-slate-200">
            No beneficiaries registered yet. Use the form to register your first destination.
          </div>
        ) : (
          beneficiaries.map((b) => (
            <div key={b._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-brand-600" />
                    <h3 className="font-bold text-slate-900">{b.name}</h3>
                    <StatusBadge status={b.verificationStatus} />
                  </div>
                  <p className="text-xs font-medium text-brand-700 mt-0.5">{b.category}</p>
                  <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {b.address}, {b.city}, {b.state}
                  </p>
                </div>
                <button onClick={() => handleDelete(b._id)} className="p-2 text-slate-400 hover:text-rose-600" title="Remove">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-xl">
                <div><span className="text-slate-500">People:</span> <strong>{b.estimatedPeople}</strong></div>
                <div><span className="text-slate-500">Daily Need:</span> <strong>{b.dailyFoodRequirementKg} kg</strong></div>
                <div><span className="text-slate-500">Distributions:</span> <strong>{b.distributionCount}</strong></div>
                <div><span className="text-slate-500">Meals Received:</span> <strong>{b.totalMealsReceived}</strong></div>
              </div>
              {b.distributionRecords?.length > 0 && (
                <div className="text-xs text-slate-600">
                  <p className="font-semibold text-slate-700 mb-1">Recent Distributions:</p>
                  {b.distributionRecords.slice(0, 3).map((rec) => (
                    <p key={rec._id}>
                      • {rec.donation?.foodName}: {rec.quantityDelivered} {rec.quantityUnit} on{' '}
                      {new Date(rec.deliveredAt).toLocaleDateString()}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
