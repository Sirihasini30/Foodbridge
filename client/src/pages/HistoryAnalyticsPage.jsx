import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const COLORS = ['#16a34a', '#22c55e', '#15803d', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6'];

export default function HistoryAnalyticsPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const reqs = [api.get('/analytics/overview')];
    if (user) reqs.push(api.get('/analytics/history'));

    Promise.all(reqs)
      .then(([ovRes, histRes]) => {
        setAnalytics(ovRes.data.analytics);
        if (histRes) setDeliveries(histRes.data.deliveries || []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading analytics & history...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Donation History & Impact Analytics</h1>
        <p className="text-sm text-slate-600">
          Real-time statistics aggregated directly from MongoDB collections.
        </p>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Food Donated (Units/kg)', value: analytics.totalFoodDonated },
              { label: 'Total Food Distributed', value: analytics.totalFoodDistributed },
              { label: 'Successful Donations', value: analytics.totalSuccessfulDonations },
              { label: 'Registered Restaurants', value: analytics.totalRegisteredRestaurants },
              { label: 'Registered NGOs', value: analytics.totalRegisteredNGOs },
              { label: 'Active Volunteers', value: analytics.totalActiveVolunteers },
              { label: 'Beneficiaries Reached', value: analytics.totalBeneficiariesReached },
              { label: 'Emergency Actions', value: analytics.totalEmergencyDonations },
              { label: 'Pending Requests', value: analytics.pendingRequests },
              { label: 'Cancelled Donations', value: analytics.cancelledDonations },
            ].map((k) => (
              <div key={k.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                <p className="text-[11px] text-slate-500">{k.label}</p>
                <p className="text-xl font-bold text-slate-900 mt-1">{Number(k.value || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 text-xs text-brand-900">
            <strong>Estimate Disclosure:</strong> {analytics.assumptions?.disclaimer} Estimated meals donated:{' '}
            <strong>{analytics.estimatedMealsDonated}</strong> | Estimated CO₂ avoided:{' '}
            <strong>{analytics.assumptions?.estimatedCo2AvoidedKg} kg</strong>.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-4">Monthly Donation Report</h2>
              {analytics.monthlyReport?.length ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.monthlyReport}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="estimatedMeals" name="Estimated Meals" fill="#16a34a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No monthly data recorded yet.</p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-4">Donations by Food Category</h2>
              {analytics.categoryBreakdown?.length ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryBreakdown}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ category, count }) => `${category} (${count})`}
                      >
                        {analytics.categoryBreakdown.map((_, idx) => (
                          <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No category breakdown available yet.</p>
              )}
            </div>
          </div>
        </>
      )}

      {user && (
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-bold text-lg text-slate-900">Your Completed Delivery Records</h2>
          </div>
          {deliveries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No completed delivery records yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b">
                  <tr>
                    <th className="px-4 py-3">Food</th>
                    <th className="px-4 py-3">Donor</th>
                    <th className="px-4 py-3">NGO / Beneficiary</th>
                    <th className="px-4 py-3">Delivered</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deliveries.map((del) => (
                    <tr key={del._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{del.donation?.foodName}</td>
                      <td className="px-4 py-3">{del.restaurant?.restaurantName}</td>
                      <td className="px-4 py-3">{del.beneficiary?.name || del.ngo?.ngoName}</td>
                      <td className="px-4 py-3">
                        {del.quantityDelivered} {del.quantityUnit} (~{del.estimatedMealsDelivered} meals)
                      </td>
                      <td className="px-4 py-3">{new Date(del.deliveredAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
