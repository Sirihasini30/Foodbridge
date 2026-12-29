import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapPin, Users, Truck, CheckCircle2, Star, AlertCircle, QrCode } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function NgoDashboard() {
  const { user, roleProfile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVolunteers, setSelectedVolunteers] = useState({});
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [foodQualityRating, setFoodQualityRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [reqRes, volRes] = await Promise.all([
        api.get('/requests/my'),
        api.get('/tracking/volunteers'),
      ]);
      setRequests(reqRes.data.requests || []);
      setVolunteers(volRes.data.volunteers || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load NGO dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const assignVolunteer = async (pickupId) => {
    const volunteerId = selectedVolunteers[pickupId];
    if (!volunteerId) {
      toast.error('Please select a volunteer first.');
      return;
    }
    try {
      const { data } = await api.post(`/tracking/${pickupId}/assign`, { volunteerId });
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign volunteer.');
    }
  };

  const confirmReceipt = async (pickupId) => {
    try {
      const { data } = await api.post(`/tracking/${pickupId}/confirm-delivery`, {
        conditionOnArrival: 'Good',
      });
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not confirm delivery.');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        foodRequestId: reviewTarget._id,
        rating: Number(rating),
        foodQualityRating: Number(foodQualityRating),
        onTimePickup: true,
        comment,
      });
      toast.success('Thank you! Your review has been recorded.');
      setReviewTarget(null);
      setComment('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {roleProfile?.ngoName || 'NGO Dashboard'}
          </h1>
          <p className="text-sm text-slate-600">
            {roleProfile?.organizationType} • Reg: {roleProfile?.registrationNumber} • {user?.city}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/ngo/beneficiaries"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Users className="w-4 h-4" /> Manage Beneficiaries
          </Link>
          <Link
            to="/nearby-food"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 shadow-sm"
          >
            <MapPin className="w-4 h-4" /> Find Nearby Food
          </Link>
        </div>
      </div>

      {!user?.isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-semibold">NGO Verification Pending</p>
            <p className="text-xs mt-0.5">
              You can browse donations and prepare beneficiary records. Food requests unlock once Admin approves your registration.
            </p>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Total Requests</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{requests.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Approved / Active Pickups</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {
              requests.filter((r) =>
                ['Request Approved', 'Volunteer Assigned', 'Pickup Started', 'Food Picked Up', 'Delivery In Progress'].includes(
                  r.status
                )
              ).length
            }
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Completed Deliveries</p>
          <p className="text-2xl font-bold text-brand-700 mt-1">
            {requests.filter((r) => r.status === 'Successfully Delivered').length}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Available Volunteers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {volunteers.filter((v) => v.availability === 'AVAILABLE').length}
          </p>
        </div>
      </div>

      {/* Request Tracking List */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-lg text-slate-900">Your Food Requests & Deliveries</h2>
          <Link to="/history" className="text-xs font-semibold text-brand-700 hover:underline">
            View Full History
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No food requests yet.{' '}
            <Link to="/nearby-food" className="text-brand-700 font-semibold underline">
              Discover available donations nearby
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((r) => (
              <div key={r._id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{r.donation?.foodName || 'Food Donation'}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-700">
                    From <span className="font-semibold">{r.restaurant?.restaurantName}</span> • Quantity:{' '}
                    <span className="font-semibold">
                      {r.requestedQuantity} {r.quantityUnit}
                    </span>{' '}
                    • Beneficiaries: {r.numberOfBeneficiaries}
                  </p>
                  <p className="text-xs text-slate-500">
                    Destination: {r.beneficiary?.name || r.beneficiaryLocation?.address}
                  </p>
                  {r.pickup?.qrCodeDataUrl && (
                    <div className="mt-2 inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <QrCode className="w-4 h-4 text-brand-700" />
                      <span className="font-mono">{r.pickup.qrToken}</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {r.pickup && !r.pickup.volunteer && r.status === 'Request Approved' && (
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedVolunteers[r.pickup._id] || ''}
                        onChange={(e) =>
                          setSelectedVolunteers((prev) => ({ ...prev, [r.pickup._id]: e.target.value }))
                        }
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      >
                        <option value="">Select Volunteer...</option>
                        {volunteers.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.user?.fullName} ({v.vehicleType} • {v.availability})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => assignVolunteer(r.pickup._id)}
                        className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                      >
                        Assign
                      </button>
                    </div>
                  )}

                  {r.pickup && (
                    <Link
                      to={`/tracking/${r.pickup._id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                    >
                      <Truck className="w-4 h-4" /> Live Track & QR
                    </Link>
                  )}

                  {r.pickup && ['Food Picked Up', 'Delivery In Progress'].includes(r.status) && (
                    <button
                      onClick={() => confirmReceipt(r.pickup._id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Confirm Receipt
                    </button>
                  )}

                  {r.status === 'Successfully Delivered' && (
                    <button
                      onClick={() => setReviewTarget(r)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100"
                    >
                      <Star className="w-4 h-4" /> Rate Restaurant
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">
              Rate {reviewTarget.restaurant?.restaurantName}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Overall Rating</label>
                <select value={rating} onChange={(e) => setRating(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-sm">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Food Quality</label>
                <select value={foodQualityRating} onChange={(e) => setFoodQualityRating(e.target.value)} className="w-full px-3 py-2 rounded-xl border text-sm">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Comments</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share packaging, freshness, and handover feedback..."
                className="w-full px-3 py-2 rounded-xl border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
