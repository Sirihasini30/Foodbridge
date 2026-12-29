const STATUS_STYLES = {
  Available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Requested: 'bg-amber-100 text-amber-800 border-amber-200',
  Approved: 'bg-blue-100 text-blue-800 border-blue-200',
  'Request Pending': 'bg-amber-100 text-amber-800 border-amber-200',
  'Request Approved': 'bg-blue-100 text-blue-800 border-blue-200',
  'Awaiting Volunteer': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Volunteer Assigned': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Pickup Assigned': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Pickup Started': 'bg-cyan-100 text-cyan-800 border-cyan-200',
  'Food Picked Up': 'bg-purple-100 text-purple-800 border-purple-200',
  'Picked Up': 'bg-purple-100 text-purple-800 border-purple-200',
  'Delivery In Progress': 'bg-sky-100 text-sky-800 border-sky-200',
  'Successfully Delivered': 'bg-green-100 text-green-800 border-green-300',
  Delivered: 'bg-green-100 text-green-800 border-green-300',
  Expired: 'bg-slate-200 text-slate-700 border-slate-300',
  Cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  VERIFIED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  Critical: 'bg-red-100 text-red-800 border-red-300',
  High: 'bg-orange-100 text-orange-800 border-orange-200',
  Medium: 'bg-amber-100 text-amber-800 border-amber-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status}
    </span>
  );
}
