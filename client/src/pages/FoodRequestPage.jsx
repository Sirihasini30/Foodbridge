import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Send } from 'lucide-react';
import api from '../services/api';

export default function FoodRequestPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [donation, setDonation] = useState(null);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [form, setForm] = useState({
    requestedQuantity: '',
    numberOfBeneficiaries: '25',
    beneficiaryId: '',
    beneficiaryAddress: '',
    beneficiaryCity: '',
    requiredDeliveryTime: '',
    additionalInstructions: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/donations/${id}`), api.get('/beneficiaries')])
      .then(([donRes, benRes]) => {
        const d = donRes.data.donation;
        setDonation(d);
        setBeneficiaries(benRes.data.beneficiaries || []);
        setForm((prev) => ({
          ...prev,
          requestedQuantity: String(d.availableQuantity || ''),
          requiredDeliveryTime: new Date(d.safeCollectionDeadline).toISOString().slice(0, 16),
          beneficiaryId: benRes.data.beneficiaries?.[0]?._id || '',
        }));
      })
      .catch(() => toast.error('Unable to load donation or beneficiary records.'));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/requests', {
        donationId: id,
        ...form,
      });
      toast.success(data.message);
      navigate('/ngo/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit food request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!donation) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading donation...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to={`/donations/${id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Donation Details
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Request Food Donation</h1>
        <p className="text-sm text-slate-600 mt-1">
          {donation.foodName} • Available:{' '}
          <strong className="text-brand-700">
            {donation.availableQuantity} {donation.quantityUnit}
          </strong>
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Requested Quantity ({donation.quantityUnit}) *
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max={donation.availableQuantity}
                required
                value={form.requestedQuantity}
                onChange={(e) => setForm({ ...form, requestedQuantity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Partial requests are supported; remaining quantity stays available for others.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Number of Beneficiaries *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.numberOfBeneficiaries}
                onChange={(e) => setForm({ ...form, numberOfBeneficiaries: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Registered Beneficiary
            </label>
            <select
              value={form.beneficiaryId}
              onChange={(e) => setForm({ ...form, beneficiaryId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            >
              <option value="">-- Enter custom destination below --</option>
              {beneficiaries.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name} ({b.category} — {b.estimatedPeople} people)
                </option>
              ))}
            </select>
          </div>

          {!form.beneficiaryId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                placeholder="Beneficiary Delivery Address *"
                value={form.beneficiaryAddress}
                onChange={(e) => setForm({ ...form, beneficiaryAddress: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                required
                placeholder="City *"
                value={form.beneficiaryCity}
                onChange={(e) => setForm({ ...form, beneficiaryCity: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Required Delivery Time *
            </label>
            <input
              type="datetime-local"
              required
              value={form.requiredDeliveryTime}
              onChange={(e) => setForm({ ...form, requiredDeliveryTime: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Instructions
            </label>
            <textarea
              rows={3}
              value={form.additionalInstructions}
              onChange={(e) => setForm({ ...form, additionalInstructions: e.target.value })}
              placeholder="Container needs, gate contact, special timing..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Reserving & Sending...' : 'Submit Food Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
