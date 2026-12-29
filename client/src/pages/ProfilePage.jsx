import { useState } from 'react';
import toast from 'react-hot-toast';
import { User, KeyRound, MessageSquareWarning } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { user, roleProfile, refreshUser } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    preferredLanguage: user?.preferredLanguage || 'en',
    restaurantName: roleProfile?.restaurantName || '',
    ngoName: roleProfile?.ngoName || '',
    areaOfOperation: roleProfile?.areaOfOperation || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [complaint, setComplaint] = useState({ subject: '', category: 'Other', description: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', form);
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password.');
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/complaints', complaint);
      toast.success(data.message);
      setComplaint({ subject: '', category: 'Other', description: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit complaint.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2.5">
            <User className="w-6 h-6 text-brand-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Profile & Settings</h1>
              <p className="text-xs text-slate-500">
                {user?.email} • Role: <strong>{user?.role}</strong>
              </p>
            </div>
          </div>
          <StatusBadge status={user?.verificationStatus} />
        </div>

        {user?.verificationStatus === 'PENDING' && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-bold">Why is my profile showing PENDING?</p>
            <p>
              For food safety and disaster authenticity, newly registered{' '}
              <strong>Restaurant</strong>, <strong>NGO</strong>, and{' '}
              <strong>Disaster Coordinator</strong> accounts require Admin approval before posting
              donations, requesting food, or contributing to disaster relief.
            </p>
            <p className="text-amber-800">
              <strong>For Demo Testing:</strong> Log in as Admin (<code>admin@foodbridge.demo</code>{' '}
              / <code>Password@123</code>), open <strong>/admin → Users & Verification</strong>, and
              click <strong>Approve</strong> on this account.
            </p>
          </div>
        )}

        <form onSubmit={saveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
          </div>

          {user?.role === 'RESTAURANT' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Restaurant Name</label>
              <input value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
            </div>
          )}
          {user?.role === 'NGO' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">NGO Name</label>
              <input value={form.ngoName} onChange={(e) => setForm({ ...form, ngoName: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
            </div>
          )}
          {user?.role === 'VOLUNTEER' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Area of Operation</label>
              <input value={form.areaOfOperation} onChange={(e) => setForm({ ...form, areaOfOperation: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm" />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred AI Language</label>
            <select value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border text-sm">
              <option value="en">English</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700">
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>

      {/* Password & Support */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={changePassword} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-600" /> Change Password
          </h2>
          <input
            type="password"
            required
            placeholder="Current Password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min 6 chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Update Password
          </button>
        </form>

        <form onSubmit={submitComplaint} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-amber-600" /> Report Issue / Complaint
          </h2>
          <input
            required
            placeholder="Subject"
            value={complaint.subject}
            onChange={(e) => setComplaint({ ...complaint, subject: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          />
          <select
            value={complaint.category}
            onChange={(e) => setComplaint({ ...complaint, category: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          >
            {['Food Safety', 'Delayed Pickup', 'Misconduct', 'Verification', 'Technical', 'Other'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <textarea
            required
            rows={2}
            placeholder="Describe the issue for Admin review..."
            value={complaint.description}
            onChange={(e) => setComplaint({ ...complaint, description: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">
            Submit to Admin
          </button>
        </form>
      </div>
    </div>
  );
}
