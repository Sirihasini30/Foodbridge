import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import toast from 'react-hot-toast';
import { MapPin, Search, Navigation, Clock } from 'lucide-react';
import api, { getMediaUrl } from '../services/api';
import '../components/LeafletFix';
import StatusBadge from '../components/StatusBadge';

export default function NearbyFoodPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userCoords, setUserCoords] = useState({ lat: 17.385, lng: 78.4867, gpsGranted: false });
  const [filters, setFilters] = useState({
    search: '',
    city: '',
    foodCategory: 'ALL',
    dietaryType: 'ALL',
    minQuantity: '',
    maxDistanceKm: '',
    sortBy: 'newest',
  });

  const fetchDonations = async (coordsOverride = userCoords) => {
    setLoading(true);
    try {
      const params = {
        ...filters,
        lat: coordsOverride.lat,
        lng: coordsOverride.lng,
      };
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === 'ALL') delete params[k];
      });
      const { data } = await api.get('/donations', { params });
      setDonations(data.donations || []);
    } catch (err) {
      toast.error('Failed to load available food donations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Browser geolocation is unavailable. Use city search instead.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          gpsGranted: true,
        };
        setUserCoords(nextCoords);
        setFilters((f) => ({ ...f, sortBy: 'distance' }));
        toast.success('Using your current GPS location.');
        fetchDonations(nextCoords);
      },
      () => {
        toast.error('Location permission denied. You can search manually by city or area.');
      }
    );
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchDonations();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Nearby Food Donation Finder</h1>
          <p className="text-sm text-slate-600">
            Discover real-time surplus food donations using OpenStreetMap or search manually by city.
          </p>
        </div>
        <button
          onClick={requestGpsLocation}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 shadow-sm w-fit"
        >
          <Navigation className="w-4 h-4" />
          {userCoords.gpsGranted ? 'GPS Location Active' : 'Use My Location'}
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search food name or area..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <input
          type="text"
          placeholder="City (e.g. Hyderabad)"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <select
          value={filters.foodCategory}
          onChange={(e) => setFilters({ ...filters, foodCategory: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="ALL">All Categories</option>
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
        <select
          value={filters.dietaryType}
          onChange={(e) => setFilters({ ...filters, dietaryType: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
        >
          <option value="ALL">All Dietary Types</option>
          {['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Mixed'].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={filters.sortBy}
            onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            className="flex-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
          >
            <option value="newest">Newest</option>
            <option value="distance">Nearest</option>
            <option value="urgency">Urgent Deadline</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700">
            Filter
          </button>
        </div>
      </form>

      {/* Interactive Map */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3">
        <div className="h-[340px] w-full rounded-xl overflow-hidden">
          <MapContainer center={[userCoords.lat, userCoords.lng]} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {userCoords.gpsGranted && (
              <Marker position={[userCoords.lat, userCoords.lng]}>
                <Popup>Your Current Location</Popup>
              </Marker>
            )}
            {donations.map((d) => {
              const coords = d.location?.coordinates;
              if (!Array.isArray(coords) || coords.length !== 2) return null;
              return (
                <Marker key={d._id} position={[coords[1], coords[0]]}>
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[160px]">
                      <p className="font-bold text-slate-900">{d.foodName}</p>
                      <p className="text-slate-600">{d.restaurant?.restaurantName}</p>
                      <p className="text-brand-700 font-semibold">
                        {d.availableQuantity} {d.quantityUnit} available
                      </p>
                      <Link to={`/donations/${d._id}`} className="text-brand-700 underline font-semibold block pt-1">
                        View & Request →
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Donation Cards */}
      {loading ? (
        <div className="text-center py-12 text-sm text-slate-500">Searching nearby donations...</div>
      ) : donations.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500 text-sm">
          No matching active food donations found. Try broadening your city or category filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {donations.map((d) => (
            <div key={d._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
              <div>
                {d.foodImage ? (
                  <img src={getMediaUrl(d.foodImage)} alt={d.foodName} className="w-full h-44 object-cover" />
                ) : (
                  <div className="w-full h-32 bg-brand-50 flex items-center justify-center text-brand-700 text-xs font-semibold">
                    {d.foodCategory} • {d.dietaryType}
                  </div>
                )}
                <div className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-900">{d.foodName}</h3>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="text-xs font-medium text-brand-700">
                    {d.restaurant?.restaurantName} • {d.dietaryType}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">{d.description}</p>

                  <div className="pt-2 space-y-1 text-xs text-slate-600">
                    <p>
                      Available:{' '}
                      <strong className="text-slate-900">
                        {d.availableQuantity} {d.quantityUnit}
                      </strong>{' '}
                      (~{d.estimatedMeals} meals)
                    </p>
                    <p className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {d.pickupAddress}, {d.city}
                      {d.distanceKm !== null && (
                        <span className="ml-1 font-semibold text-brand-700">({d.distanceKm} km away)</span>
                      )}
                    </p>
                    <p className="flex items-center gap-1 text-amber-700 font-medium">
                      <Clock className="w-3.5 h-3.5" /> Collect before{' '}
                      {new Date(d.safeCollectionDeadline).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <Link to={`/donations/${d._id}`} className="text-xs font-semibold text-slate-700 hover:text-brand-700">
                  Details & Safety
                </Link>
                <Link
                  to={`/donations/${d._id}/request`}
                  className="px-3.5 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700"
                >
                  Request Food
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
