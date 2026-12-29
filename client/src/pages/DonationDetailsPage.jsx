import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Clock, ShieldAlert, Star, ArrowLeft } from 'lucide-react';
import api, { getMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function DonationDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [donation, setDonation] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/donations/${id}`)
      .then(({ data }) => {
        setDonation(data.donation);
        if (data.donation?.restaurant?._id) {
          api
            .get(`/reviews/restaurant/${data.donation.restaurant._id}`)
            .then((r) => setReviews(r.data.reviews || []))
            .catch(() => {});
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading donation details...</div>;
  }
  if (!donation) {
    return <div className="p-12 text-center text-sm text-rose-600">Donation not found.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <Link to="/nearby-food" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700">
        <ArrowLeft className="w-4 h-4" /> Back to Nearby Food
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {donation.foodImage && (
          <img src={getMediaUrl(donation.foodImage)} alt={donation.foodName} className="w-full h-64 object-cover" />
        )}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{donation.foodName}</h1>
              <p className="text-sm text-brand-700 font-semibold mt-1">
                {donation.restaurant?.restaurantName} ({donation.restaurant?.restaurantType}) •{' '}
                {donation.foodCategory} • {donation.dietaryType}
              </p>
            </div>
            <StatusBadge status={donation.status} />
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{donation.description}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
            <div>
              <p className="text-slate-500">Available Qty</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">
                {donation.availableQuantity} / {donation.quantity} {donation.quantityUnit}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Estimated Meals</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">~{donation.estimatedMeals}</p>
            </div>
            <div>
              <p className="text-slate-500">Storage Method</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">{donation.storageMethod}</p>
            </div>
            <div>
              <p className="text-slate-500">Prepared At</p>
              <p className="font-bold text-slate-900 text-sm mt-0.5">
                {new Date(donation.preparationTime).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-slate-700">
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-600" />
              <span>
                <strong>Pickup Address:</strong> {donation.pickupAddress}, {donation.city}
              </span>
            </p>
            <p className="flex items-center gap-2 text-amber-800">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>
                <strong>Safe Collection Deadline:</strong>{' '}
                {new Date(donation.safeCollectionDeadline).toLocaleString()}
              </span>
            </p>
            {donation.allergens?.length > 0 && (
              <p className="text-xs text-rose-700 font-medium">
                Allergens: {donation.allergens.join(', ')}
              </p>
            )}
            {donation.pickupInstructions && (
              <p className="text-xs text-slate-600">
                <strong>Pickup Instructions:</strong> {donation.pickupInstructions}
              </p>
            )}
          </div>

          {/* Safety Warnings */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
            <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" /> Food Safety & Human Verification Notice
            </p>
            {(donation.safetyWarnings || []).map((w, idx) => (
              <p key={idx} className="text-xs text-amber-800">
                • {w}
              </p>
            ))}
          </div>

          {donation.status === 'Available' && donation.availableQuantity > 0 && (
            <div className="pt-2">
              {user?.role === 'NGO' ? (
                <Link
                  to={`/donations/${donation._id}/request`}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 shadow-sm"
                >
                  Request This Food Donation
                </Link>
              ) : (
                <p className="text-xs text-slate-500">
                  Log in as a verified NGO to request this donation.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Restaurant Reputation & Reviews */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-slate-900">Donor Reputation & Reviews</h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-brand-700">
              Reputation: {donation.restaurant?.reputationScore ?? 100}/100
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
              {donation.restaurant?.averageRating || 0} <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            </span>
          </div>
        </div>
        {reviews.length === 0 ? (
          <p className="text-xs text-slate-500">No reviews yet for this donor.</p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r) => (
              <div key={r._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{r.reviewer?.fullName}</span>
                  <span className="text-amber-600">{r.rating} / 5 ★</span>
                </div>
                <p className="text-slate-600 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
