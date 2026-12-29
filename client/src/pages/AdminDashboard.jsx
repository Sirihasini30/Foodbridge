import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Users, AlertTriangle, ClipboardList, MessageSquareWarning } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [ops, setOps] = useState({
    donations: [],
    requests: [],
    disasters: [],
    volunteers: [],
    complaints: [],
    auditLogs: [],
  });
  const [analytics, setAnalytics] = useState(null);
  const [roleFilter, setRoleFilter] = useState('ALL');

  const loadAll = async () => {
    try {
      const [uRes, oRes, aRes] = await Promise.all([
        api.get('/admin/users', { params: roleFilter !== 'ALL' ? { role: roleFilter } : {} }),
        api.get('/admin/operations'),
        api.get('/analytics/overview'),
      ]);
      setUsers(uRes.data.users || []);
      setOps(oRes.data);
      setAnalytics(aRes.data.analytics);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load admin data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, [roleFilter]);

  const verifyUser = async (id, status) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}/verify`, { status });
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification update failed.');
    }
  };

  const toggleSuspend = async (user) => {
    const reason = !user.isSuspended ? window.prompt('Reason for suspension:') || 'Policy violation' : '';
    try {
      const { data } = await api.patch(`/admin/users/${user._id}/suspend`, {
        isSuspended: !user.isSuspended,
        reason,
      });
      toast.success(data.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const resolveComplaint = async (id, status) => {
    const adminResponse = window.prompt(`Enter response for status "${status}":`) || '';
    try {
      await api.patch(`/admin/complaints/${id}`, { status, adminResponse });
      toast.success('Complaint updated.');
      loadAll();
    } catch {
      toast.error('Failed to update complaint.');
    }
  };

  const verifyDisaster = async (id, verificationStatus) => {
    try {
      await api.patch(`/admin/disasters/${id}/verify`, { verificationStatus });
      toast.success(`Disaster marked ${verificationStatus}.`);
      loadAll();
    } catch {
      toast.error('Failed to update disaster status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-brand-600" /> Admin Control Center
          </h1>
          <p className="text-sm text-slate-600">
            Verify organizations, monitor donations & disasters, handle complaints, and review audit logs.
          </p>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Users', value: users.length },
            { label: 'Pending Verifications', value: users.filter((u) => u.verificationStatus === 'PENDING').length },
            { label: 'Total Donations', value: analytics.totalDonations },
            { label: 'Pending Requests', value: analytics.pendingRequests },
            { label: 'Open Complaints', value: ops.complaints.filter((c) => c.status === 'Open').length },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500">{s.label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'users', label: 'Users & Verification', icon: Users },
          { id: 'donations', label: 'Donations & Requests', icon: ClipboardList },
          { id: 'disasters', label: 'Disaster Relief', icon: AlertTriangle },
          { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning },
          { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              tab === t.id ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-bold text-slate-900">Registered Accounts</h2>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-1.5 rounded-lg border text-xs">
              <option value="ALL">All Roles</option>
              <option value="RESTAURANT">Restaurants</option>
              <option value="NGO">NGOs</option>
              <option value="VOLUNTEER">Volunteers</option>
              <option value="DISASTER_COORDINATOR">Disaster Coordinators</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name & Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 font-medium">{u.role}</td>
                    <td className="px-4 py-3">{u.city}</td>
                    <td className="px-4 py-3 space-x-1">
                      <StatusBadge status={u.verificationStatus} />
                      {u.isSuspended && <StatusBadge status="Cancelled" />}
                    </td>
                    <td className="px-4 py-3 flex flex-wrap gap-1.5">
                      {u.verificationStatus !== 'APPROVED' && (
                        <button onClick={() => verifyUser(u._id, 'APPROVED')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                          Approve
                        </button>
                      )}
                      {u.verificationStatus === 'PENDING' && (
                        <button onClick={() => verifyUser(u._id, 'REJECTED')} className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-semibold">
                          Reject
                        </button>
                      )}
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={() => toggleSuspend(u)}
                          className={`px-2.5 py-1 rounded-lg font-semibold ${
                            u.isSuspended ? 'bg-slate-200 text-slate-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'donations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Recent Food Donations</h2>
            {ops.donations.map((d) => (
              <div key={d._id} className="p-3 rounded-xl bg-slate-50 border flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{d.foodName}</p>
                  <p className="text-slate-500">{d.restaurant?.restaurantName} • {d.availableQuantity}/{d.quantity} {d.quantityUnit}</p>
                </div>
                <StatusBadge status={d.status} />
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900">Recent Food Requests</h2>
            {ops.requests.map((r) => (
              <div key={r._id} className="p-3 rounded-xl bg-slate-50 border flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{r.donation?.foodName}</p>
                  <p className="text-slate-500">{r.ngo?.ngoName} • {r.requestedQuantity} {r.quantityUnit}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'disasters' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900">Disaster Reports</h2>
          {ops.disasters.map((d) => (
            <div key={d._id} className="p-4 rounded-xl bg-slate-50 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-900 text-sm">{d.disasterName} ({d.disasterType})</p>
                <p className="text-slate-600">{d.affectedLocation}, {d.city} • Coordinator: {d.coordinator?.fullName}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={d.verificationStatus} />
                {d.verificationStatus !== 'VERIFIED' && (
                  <button onClick={() => verifyDisaster(d._id, 'VERIFIED')} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                    Verify
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'complaints' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-bold text-slate-900">User Complaints</h2>
          {ops.complaints.length === 0 ? (
            <p className="text-xs text-slate-500">No complaints filed.</p>
          ) : (
            ops.complaints.map((c) => (
              <div key={c._id} className="p-4 rounded-xl bg-slate-50 border space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{c.subject} ({c.category})</span>
                  <StatusBadge status={c.status === 'Resolved' ? 'APPROVED' : 'PENDING'} />
                </div>
                <p className="text-slate-700">{c.description}</p>
                <p className="text-slate-500">Submitted by: {c.submittedBy?.fullName} ({c.submittedBy?.email})</p>
                {c.status !== 'Resolved' && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => resolveComplaint(c._id, 'Resolved')} className="px-3 py-1 rounded-lg bg-brand-600 text-white font-semibold">
                      Resolve
                    </button>
                    <button onClick={() => resolveComplaint(c._id, 'Dismissed')} className="px-3 py-1 rounded-lg bg-slate-200 text-slate-700 font-semibold">
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <h2 className="font-bold text-slate-900 mb-3">Security & Admin Audit Trail</h2>
          {ops.auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No audit events recorded yet.</p>
          ) : (
            ops.auditLogs.map((log) => (
              <div key={log._id} className="p-3 rounded-xl bg-slate-50 border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-brand-800">{log.action}</span> • Actor:{' '}
                  <span>{log.actor?.fullName || 'System'}</span> ({log.actorRole})
                </div>
                <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
