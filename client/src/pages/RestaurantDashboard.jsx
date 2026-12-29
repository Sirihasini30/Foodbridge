import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  PlusCircle,
  CheckCircle2,
  XCircle,
  Star,
  AlertCircle,
  QrCode,
  Truck,
  Ban,
} from 'lucide-react';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function RestaurantDashboard() {
  const { user, roleProfile } = useAuth();
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackModal, setFeedbackModal] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [donRes, reqRes, revRes] = await Promise.all([
        api.get('/donations/my'),
        api.get('/requests/restaurant'),
        api.get('/reviews/my'),
      ]);
      setDonations(donRes.data.donations || []);
      setRequests(reqRes.data.requests || []);
      setReviews(revRes.data.reviews || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load restaurant dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRespond = async (requestId, action) => {
    let rejectionReason = '';
    if (action === 'reject') {
      rejectionReason = window.prompt('Optional reason for declining this request:') || '';
    }
    try {
      const { data } = await api.patch(`/requests/${requestId}/respond`, { action, rejectionReason });
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to respond to request.');
    }
  };

  const handleCancelDonation = async (id) => {
    if (!window.confirm('Cancel this surplus food donation?')) return;
    try {
      await api.patch(`/donations/${id}/cancel`);
      toast.success('Donation cancelled.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel donation.');
    }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        foodRequestId: feedbackModal._id,
        rating: Number(rating),
        onTimePickup: true,
        comment,
      });
      toast.success('Pickup coordination feedback saved!');
      setFeedbackModal(null);
      setComment('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {roleProfile?.restaurantName || 'Restaurant Dashboard'}
          </h1>
          <p className="text-sm text-slate-600">
            {roleProfile?.restaurantType} • {user?.city}, {user?.state} • Reputation:{' '}
            <span className="font-semibold text-brand-700">{roleProfile?.reputationScore ?? 100}/100</span>
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/profile"
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Edit Profile
          </Link>
          <Link
            to="/restaurant/add-donation"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Add Surplus Food
          </Link>
        </div>
      </div>

      {!user?.isVerified && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <p className="font-semibold">Account Pending Admin Verification</p>
            <p className="text-xs mt-0.5">
              You can manage your profile now. Once an Admin verifies your restaurant, you can publish surplus food donations.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Total Donations Listed</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{donations.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Pending NGO Requests</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {requests.filter((r) => r.status === 'Request Pending').length}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Successful Deliveries</p>
          <p className="text-2xl font-bold text-brand-700 mt-1">
            {roleProfile?.successfulDonations ?? 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs text-slate-500">Average Rating</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 flex items-center gap-1">
            {roleProfile?.averageRating || '—'} <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
          </p>
        </div>
      </div>

      {/* Incoming NGO Requests */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-lg text-slate-900">Incoming NGO Food Requests</h2>
          <span className="text-xs text-slate-500">{requests.length} total</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No NGO food requests received yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((reqItem) => (
              <div key={reqItem._id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{reqItem.ngo?.ngoName}</span>
                    <StatusBadge status={reqItem.status} />
                  </div>
                  <p className="text-sm text-slate-700">
                    Food: <span className="font-semibold">{reqItem.donation?.foodName}</span> • Requested:{' '}
                    <span className="font-semibold">
                      {reqItem.requestedQuantity} {reqItem.quantityUnit}
                    </span>{' '}
                    ({reqItem.numberOfBeneficiaries} beneficiaries)
                  </p>
                  <p className="text-xs text-slate-500">
                    Beneficiary: {reqItem.beneficiary?.name || reqItem.beneficiaryLocation?.address} • Needed by{' '}
                    {new Date(reqItem.requiredDeliveryTime).toLocaleString()}
                  </p>
                  {reqItem.pickup?.qrCodeDataUrl && (
                    <div className="mt-2 flex items-center gap-3 p-2.5 rounded-xl bg-brand-50 border border-brand-200 w-fit">
                      <img src={reqItem.pickup.qrCodeDataUrl} alt="Pickup QR" className="w-16 h-16 rounded border bg-white" />
                      <div className="text-xs">
                        <p className="font-semibold text-brand-900 flex items-center gap-1">
                          <QrCode className="w-3.5 h-3.5" /> Handover QR Code
                        </p>
                        <p className="text-slate-600 font-mono text-[11px]">{reqItem.pickup.qrToken}</p>
                        <p className="text-slate-500">
                          Pickup Verified: {reqItem.pickup.qrPickupVerified ? 'Yes' : 'Pending'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {reqItem.status === 'Request Pending' && (
                    <>
                      <button
                        onClick={() => handleRespond(reqItem._id, 'approve')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve
                      </button>
                      <button
                        onClick={() => handleRespond(reqItem._id, 'reject')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </>
                  )}
                  {reqItem.pickup && (
                    <Link
                      to={`/tracking/${reqItem.pickup._id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                    >
                      <Truck className="w-4 h-4" /> Track Pickup
                    </Link>
                  )}
                  {reqItem.status === 'Successfully Delivered' && (
                    <button
                      onClick={() => setFeedbackModal(reqItem)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100"
                    >
                      <Star className="w-4 h-4" /> Rate Pickup
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Previous Donations */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-bold text-lg text-slate-900">Your Food Donations</h2>
        </div>
        {donations.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No surplus food uploaded yet.{' '}
            <Link to="/restaurant/add-donation" className="text-brand-700 font-semibold underline">
              Upload your first donation
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {donations.map((d) => (
              <div key={d._id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                <div>
                  {d.foodImage && (
                    <img
                      src={getMediaUrl(d.foodImage)}
                      alt={d.foodName}
                      className="w-full h-36 object-cover rounded-lg mb-3"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">{d.foodName}</h3>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {d.foodCategory} • {d.dietaryType}
                  </p>
                  <p className="text-xs text-slate-700 mt-2">
                    Available: <span className="font-semibold">{d.availableQuantity}</span> / {d.quantity}{' '}
                    {d.quantityUnit} (~{d.estimatedMeals} meals)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Deadline: {new Date(d.safeCollectionDeadline).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <Link to={`/donations/${d._id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                    View Details
                  </Link>
                  {['Available', 'Requested'].includes(d.status) && (
                    <button
                      onClick={() => handleCancelDonation(d._id)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium"
                    >
                      <Ban className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ratings & Feedback */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h2 className="font-bold text-lg text-slate-900 mb-3">Ratings & Feedback</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No reviews recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reviews.map((rev) => (
              <div key={rev._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    {rev.reviewer?.fullName} ({rev.reviewerRole})
                  </span>
                  <span className="text-xs font-bold text-amber-600">{rev.rating} / 5 ★</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{rev.comment || 'No comment provided.'}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feedback Modal */}
      {feedbackModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={submitFeedback} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">Rate Pickup Coordination</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rating (1–5)</label>
              <select value={rating} onChange={(e) => setRating(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Feedback Comment</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                placeholder="Share pickup punctuality and coordination notes..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFeedbackModal(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Submit Feedback
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
