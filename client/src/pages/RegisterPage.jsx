import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register, getDashboardRoute } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: 'RESTAURANT',
    address: '',
    city: '',
    state: '',
    lng: '78.4867',
    lat: '17.3850',
    preferredLanguage: 'en',
    // Restaurant
    restaurantName: '',
    restaurantType: 'Restaurant',
    businessAddress: '',
    fssaiLicense: '',
    // NGO
    ngoName: '',
    registrationNumber: '',
    organizationType: 'NGO',
    // Volunteer
    availability: 'AVAILABLE',
    areaOfOperation: '',
    vehicleType: 'Bike',
    // Coordinator
    coordinatorOrganization: '',
    authorizationDetails: '',
  });
  const [profileImage, setProfileImage] = useState(null);
  const [verificationDocs, setVerificationDocs] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        toast.success('GPS coordinates captured!');
      },
      () => toast.error('Location permission denied. Enter coordinates manually or use defaults.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (profileImage) fd.append('profileImage', profileImage);
      for (const doc of verificationDocs) {
        fd.append('verificationDocuments', doc);
      }

      const data = await register(fd);
      toast.success(data.message || 'Registration successful!');
      navigate(getDashboardRoute(data.user.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Create a FoodBridge Account</h1>
        <p className="text-sm text-slate-600 mt-1">
          Select your role to join our food rescue and emergency relief network.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Role Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Account Role</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { value: 'RESTAURANT', label: 'Restaurant / Donor' },
                { value: 'NGO', label: 'NGO / Shelter' },
                { value: 'VOLUNTEER', label: 'Volunteer' },
                { value: 'DISASTER_COORDINATOR', label: 'Disaster Coordinator' },
              ].map((r) => (
                <button
                  type="button"
                  key={r.value}
                  onClick={() => setForm({ ...form, role: r.value })}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                    form.role === r.value
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                name="fullName"
                required
                value={form.fullName}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars) *</label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                name="phone"
                required
                value={form.phone}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
              <input
                name="address"
                required
                value={form.address}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                name="city"
                required
                value={form.city}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
              <input
                name="state"
                required
                value={form.state}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* GPS Coordinates */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">GPS Location (for Nearby Discovery)</span>
              <button
                type="button"
                onClick={detectLocation}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800"
              >
                <MapPin className="w-3.5 h-3.5" /> Use Current GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Latitude</label>
                <input name="lat" value={form.lat} onChange={handleChange} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Longitude</label>
                <input name="lng" value={form.lng} onChange={handleChange} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              </div>
            </div>
          </div>

          {/* Role-Specific Fields */}
          {form.role === 'RESTAURANT' && (
            <div className="p-4 rounded-xl bg-brand-50/50 border border-brand-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Restaurant / Donor Name *</label>
                <input name="restaurantName" required value={form.restaurantName} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Donor Type</label>
                <select name="restaurantType" value={form.restaurantType} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  {['Restaurant', 'Hotel', 'Cafe', 'Bakery', 'Marriage Hall', 'Catering Service', 'Supermarket', 'Other'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Address</label>
                <input name="businessAddress" value={form.businessAddress} onChange={handleChange} placeholder="Leave blank to use main address" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">FSSAI / Food License Number (Optional)</label>
                <input name="fssaiLicense" value={form.fssaiLicense} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
            </div>
          )}

          {form.role === 'NGO' && (
            <div className="p-4 rounded-xl bg-brand-50/50 border border-brand-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NGO / Organization Name *</label>
                <input name="ngoName" required value={form.ngoName} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number *</label>
                <input name="registrationNumber" required value={form.registrationNumber} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Type</label>
                <select name="organizationType" value={form.organizationType} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  {['NGO', 'Orphanage', 'Old-Age Home', 'Homeless Shelter', 'Charitable Trust', 'Community Kitchen', 'Other'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Verification Documents (PDF/Images)</label>
                <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setVerificationDocs(Array.from(e.target.files))} className="w-full text-xs text-slate-600" />
              </div>
            </div>
          )}

          {form.role === 'VOLUNTEER' && (
            <div className="p-4 rounded-xl bg-brand-50/50 border border-brand-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area of Operation *</label>
                <input name="areaOfOperation" required value={form.areaOfOperation} onChange={handleChange} placeholder="e.g. Banjara Hills & Central" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
                <select name="vehicleType" value={form.vehicleType} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  {['Bike', 'Scooter', 'Car', 'Van', 'Foot', 'Other'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Availability</label>
                <select name="availability" value={form.availability} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="AVAILABLE">Available</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>
            </div>
          )}

          {form.role === 'DISASTER_COORDINATOR' && (
            <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organization / Agency Name *</label>
                <input name="coordinatorOrganization" required value={form.coordinatorOrganization} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Authorization Reference / ID *</label>
                <input name="authorizationDetails" required value={form.authorizationDetails} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Authorization Documents (PDF/Images)</label>
                <input type="file" multiple accept="image/*,.pdf" onChange={(e) => setVerificationDocs(Array.from(e.target.files))} className="w-full text-xs text-slate-600" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Image (Optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setProfileImage(e.target.files[0] || null)} className="w-full text-xs text-slate-600" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Chatbot Language</label>
              <select name="preferredLanguage" value={form.preferredLanguage} onChange={handleChange} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="text-brand-700 font-semibold hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
