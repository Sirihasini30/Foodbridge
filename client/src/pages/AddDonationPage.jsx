import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldAlert, UploadCloud, MapPin } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AddDonationPage() {
  const { user, roleProfile } = useAuth();
  const navigate = useNavigate();

  const nowLocal = new Date(Date.now() - 30 * 60 * 1000).toISOString().slice(0, 16);
  const deadlineLocal = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const [form, setForm] = useState({
    foodName: '',
    description: '',
    foodCategory: 'Cooked Meals',
    dietaryType: 'Vegetarian',
    quantity: '',
    quantityUnit: 'kg',
    estimatedMeals: '',
    preparationTime: nowLocal,
    storageMethod: 'Hot-Held (>60C)',
    safeCollectionDeadline: deadlineLocal,
    handlingDetails: '',
    allergens: '',
    pickupAddress: roleProfile?.businessAddress || user?.address || '',
    city: roleProfile?.city || user?.city || '',
    lng: roleProfile?.location?.coordinates?.[0] || user?.location?.coordinates?.[0] || 78.4867,
    lat: roleProfile?.location?.coordinates?.[1] || user?.location?.coordinates?.[1] || 17.385,
    pickupInstructions: '',
    safetyAcknowledged: false,
  });
  const [foodImage, setFoodImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const detectLocation = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        toast.success('GPS location updated.');
      },
      () => toast.error('Unable to read GPS coordinates.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.safetyAcknowledged) {
      toast.error('Please acknowledge the Food Safety declaration before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (foodImage) fd.append('foodImage', foodImage);

      const { data } = await api.post('/donations', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message || 'Surplus food listed!');
      navigate('/restaurant/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create donation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Upload Surplus Food Donation</h1>
        <p className="text-sm text-slate-600 mt-1">
          Only list safe, edible, hygienically stored food. All donations are strictly free.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name *</label>
              <input name="foodName" required value={form.foodName} onChange={handleChange} placeholder="e.g. Vegetable Biryani & Raita Trays" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Description *</label>
              <textarea name="description" required rows={2} value={form.description} onChange={handleChange} placeholder="Ingredients, container type, freshness details..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Category *</label>
              <select name="foodCategory" value={form.foodCategory} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                {[
                  'Cooked Meals',
                  'Bakery & Bread',
                  'Fruits & Vegetables',
                  'Dairy & Perishables',
                  'Dry Rations & Packaged',
                  'Beverages',
                  'Mixed Surplus',
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dietary Type *</label>
              <select name="dietaryType" value={form.dietaryType} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                {['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Mixed'].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
              <input type="number" step="0.1" min="0.5" name="quantity" required value={form.quantity} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity Unit *</label>
              <select name="quantityUnit" value={form.quantityUnit} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                <option value="kg">kg</option>
                <option value="packets">packets</option>
                <option value="meals">meals</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Meals *</label>
              <input type="number" min="1" name="estimatedMeals" required value={form.estimatedMeals} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Storage Method *</label>
              <select name="storageMethod" value={form.storageMethod} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
                <option>Hot-Held (&gt;60C)</option>
                <option>Refrigerated (&lt;5C)</option>
                <option>Frozen (&lt;-18C)</option>
                <option>Room Temperature (Dry)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preparation Date & Time *</label>
              <input type="datetime-local" name="preparationTime" required value={form.preparationTime} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Safe Collection Deadline *</label>
              <input type="datetime-local" name="safeCollectionDeadline" required value={form.safeCollectionDeadline} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Allergens (comma-separated)</label>
              <input name="allergens" value={form.allergens} onChange={handleChange} placeholder="e.g. Nuts, Dairy, Gluten" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Handling Details</label>
              <input name="handlingDetails" value={form.handlingDetails} onChange={handleChange} placeholder="Sealed containers, sanitized prep" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Address *</label>
              <input name="pickupAddress" required value={form.pickupAddress} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input name="city" required value={form.city} onChange={handleChange} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Instructions</label>
              <input name="pickupInstructions" value={form.pickupInstructions} onChange={handleChange} placeholder="Gate number, contact person..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Pickup GPS Coordinates</span>
              <button type="button" onClick={detectLocation} className="text-xs font-semibold text-brand-700 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Detect GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input name="lat" value={form.lat} onChange={handleChange} placeholder="Latitude" className="px-3 py-2 rounded-lg border text-xs" />
              <input name="lng" value={form.lng} onChange={handleChange} placeholder="Longitude" className="px-3 py-2 rounded-lg border text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Food Image (Max 5MB)</label>
            <input type="file" accept="image/*" onChange={(e) => setFoodImage(e.target.files[0] || null)} className="w-full text-xs text-slate-600" />
          </div>

          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-xs">
              <ShieldAlert className="w-4 h-4 text-amber-600" /> Food Safety Compliance & Human Verification
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">
              Food appearance alone does not guarantee safety. Cooked meals held at room temperature
              beyond 4 hours or expired items are automatically rejected. Final safety requires human
              inspection and adherence to local food safety regulations.
            </p>
            <label className="flex items-start gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                name="safetyAcknowledged"
                checked={form.safetyAcknowledged}
                onChange={handleChange}
                className="mt-0.5 rounded border-amber-400 text-brand-600"
              />
              <span className="text-xs font-medium text-slate-800">
                I confirm this food was hygienically prepared, properly stored, is safe for human
                consumption, and is donated completely free of cost.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <UploadCloud className="w-4 h-4" />
            {submitting ? 'Publishing Donation...' : 'Publish Surplus Food Donation'}
          </button>
        </form>
      </div>
    </div>
  );
}
