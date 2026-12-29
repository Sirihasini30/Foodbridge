import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import api from '../services/api';

export default function EmergencyRequestPage() {
  const navigate = useNavigate();
  const [disasters, setDisasters] = useState([]);
  const [form, setForm] = useState({
    disasterId: '',
    title: '',
    description: '',
    requiredMealPackets: '150',
    requiredFoodQuantityKg: '60',
    deliveryAddress: '',
    contactPhone: '',
    priorityLevel: 'Critical',
  });

  useEffect(() => {
    api.get('/disasters').then(({ data }) => {
      const list = data.disasters || [];
      setDisasters(list);
      if (list[0]) setForm((prev) => ({ ...prev, disasterId: list[0]._id }));
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/disasters/requests', form);
      toast.success(data.message);
      navigate('/disaster-relief');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit emergency request.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to="/disaster-relief" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-rose-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Disaster Relief
      </Link>

      <div className="bg-white rounded-2xl border border-rose-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2 text-rose-700 mb-1">
          <AlertTriangle className="w-5 h-5" />
          <h1 className="text-xl font-bold text-slate-900">Submit Emergency Food Request</h1>
        </div>
        <p className="text-xs text-slate-500">
          Link your request to a verified active disaster so nearby donors and volunteers are alerted immediately.
        </p>

        {disasters.length === 0 ? (
          <div className="mt-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            No verified active disasters exist yet. A verified Disaster Relief Coordinator must publish an emergency alert first.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Disaster *</label>
              <select
                required
                value={form.disasterId}
                onChange={(e) => setForm({ ...form, disasterId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              >
                {disasters.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.disasterName} ({d.disasterType} — {d.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Request Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Immediate Meal Packets for Relief Camp B" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Details *</label>
              <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Packets Needed *</label>
                <input type="number" min="1" required value={form.requiredMealPackets} onChange={(e) => setForm({ ...form, requiredMealPackets: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Food Quantity (kg) *</label>
                <input type="number" min="1" required value={form.requiredFoodQuantityKg} onChange={(e) => setForm({ ...form, requiredFoodQuantityKg: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Address *</label>
                <input required value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone *</label>
                <input required value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700">
              Publish Emergency Request
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
