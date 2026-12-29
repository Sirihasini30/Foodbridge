import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { Html5QrcodeScanner } from 'html5-qrcode';
import toast from 'react-hot-toast';
import { QrCode, Navigation, CheckCircle2, Camera, Clock } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';
import '../components/LeafletFix';

const STEPS = [
  'Volunteer Assigned',
  'Pickup Started',
  'Food Picked Up',
  'Delivery In Progress',
  'Successfully Delivered',
];

export default function TrackingPage() {
  const { pickupId } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket() || {};

  const [pickup, setPickup] = useState(null);
  const [delivery, setDelivery] = useState(null);
  const [liveCoords, setLiveCoords] = useState(null);
  const [sharingGps, setSharingGps] = useState(false);
  const [manualQr, setManualQr] = useState('');
  const [qrPhase, setQrPhase] = useState('pickup');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [routeLine, setRouteLine] = useState([]);
  const scannerRef = useRef(null);

  const loadPickup = async () => {
    try {
      const { data } = await api.get(`/tracking/${pickupId}`);
      setPickup(data.pickup);
      setDelivery(data.delivery);
      setSharingGps(Boolean(data.pickup?.volunteer?.locationSharingEnabled));
      if (data.pickup?.liveLocation?.coordinates) {
        setLiveCoords(data.pickup.liveLocation.coordinates);
      }
      if (data.pickup?.qrPickupVerified && !data.pickup?.qrDeliveryVerified) {
        setQrPhase('delivery');
      }

      // Optional OSRM route fetch between restaurant and beneficiary
      const rCoords = data.pickup?.restaurant?.location?.coordinates;
      const bCoords = data.pickup?.foodRequest?.beneficiaryLocation?.coordinates;
      if (rCoords?.length === 2 && bCoords?.length === 2) {
        fetch(
          `https://router.project-osrm.org/route/v1/driving/${rCoords[0]},${rCoords[1]};${bCoords[0]},${bCoords[1]}?overview=full&geometries=geojson`
        )
          .then((res) => res.json())
          .then((osrm) => {
            const coords = osrm?.routes?.[0]?.geometry?.coordinates;
            if (Array.isArray(coords)) {
              setRouteLine(coords.map(([lng, lat]) => [lat, lng]));
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load pickup tracking.');
    }
  };

  useEffect(() => {
    loadPickup();
  }, [pickupId]);

  useEffect(() => {
    if (!socket) return;
    socket.emit('pickup:join', pickupId);
    const onUpdate = () => loadPickup();
    const onLocation = (payload) => {
      if (payload.pickupId === pickupId && payload.coordinates) {
        setLiveCoords(payload.coordinates);
      }
    };
    socket.on('tracking:update', onUpdate);
    socket.on('volunteer:location', onLocation);
    return () => {
      socket.emit('pickup:leave', pickupId);
      socket.off('tracking:update', onUpdate);
      socket.off('volunteer:location', onLocation);
    };
  }, [socket, pickupId]);

  useEffect(() => {
    if (!scannerOpen) return;
    const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: 220 }, false);
    scanner.render(
      async (decodedText) => {
        setScannerOpen(false);
        scanner.clear().catch(() => {});
        await submitQrVerification(decodedText);
      },
      () => {}
    );
    scannerRef.current = scanner;
    return () => {
      scanner.clear().catch(() => {});
    };
  }, [scannerOpen, qrPhase]);

  const advanceStatus = async (nextStatus) => {
    try {
      const { data } = await api.patch(`/tracking/${pickupId}/status`, { status: nextStatus });
      toast.success(data.message);
      loadPickup();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status.');
    }
  };

  const submitQrVerification = async (rawQrData) => {
    try {
      const { data } = await api.post('/tracking/verify-qr', {
        rawQrData,
        phase: qrPhase,
      });
      toast.success(data.message);
      setManualQr('');
      loadPickup();
    } catch (err) {
      toast.error(err.response?.data?.message || 'QR verification failed.');
    }
  };

  const toggleAndSendGps = async () => {
    const nextShare = !sharingGps;
    if (!nextShare) {
      await api.post(`/tracking/${pickupId}/location`, { locationSharingEnabled: false });
      setSharingGps(false);
      toast.success('Live location sharing turned off.');
      return;
    }
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        await api.post(`/tracking/${pickupId}/location`, {
          lat: latitude,
          lng: longitude,
          locationSharingEnabled: true,
        });
        setSharingGps(true);
        setLiveCoords([longitude, latitude]);
        toast.success('Live volunteer location shared for this active delivery!');
      },
      () => toast.error('Location permission denied.')
    );
  };

  if (!pickup) {
    return <div className="p-12 text-center text-sm text-slate-500">Loading tracking details...</div>;
  }

  const rCoords = pickup.restaurant?.location?.coordinates || [78.4867, 17.385];
  const bCoords = pickup.foodRequest?.beneficiaryLocation?.coordinates || [78.4967, 17.395];
  const isAssignedVolunteer = user?._id && pickup.volunteer?.user?._id === user._id;
  const currentStepIdx = STEPS.indexOf(pickup.status);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">Live Pickup & Delivery Tracking</h1>
            <StatusBadge status={pickup.status} />
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {pickup.donation?.foodName} • {pickup.foodRequest?.requestedQuantity}{' '}
            {pickup.foodRequest?.quantityUnit}
          </p>
        </div>

        {isAssignedVolunteer &&
          ['Volunteer Assigned', 'Pickup Started', 'Food Picked Up', 'Delivery In Progress'].includes(
            pickup.status
          ) && (
            <button
              onClick={toggleAndSendGps}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-sm ${
                sharingGps
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Navigation className="w-4 h-4" />
              {sharingGps ? 'Sharing Live GPS (Click to Update/Stop)' : 'Enable Live GPS Sharing'}
            </button>
          )}
      </div>

      {/* Step Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STEPS.map((step, i) => {
            const done = currentStepIdx >= i;
            return (
              <div
                key={step}
                className={`p-3 rounded-xl border text-xs ${
                  done ? 'bg-brand-50 border-brand-300 text-brand-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <p>Step {i + 1}</p>
                <p className="mt-0.5">{step}</p>
              </div>
            );
          })}
        </div>

        {isAssignedVolunteer && (
          <div className="mt-4 flex flex-wrap gap-2">
            {pickup.status === 'Volunteer Assigned' && (
              <button onClick={() => advanceStatus('Pickup Started')} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Start Pickup Navigation
              </button>
            )}
            {pickup.status === 'Pickup Started' && (
              <button onClick={() => advanceStatus('Food Picked Up')} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Confirm Food Picked Up
              </button>
            )}
            {pickup.status === 'Food Picked Up' && (
              <button onClick={() => advanceStatus('Delivery In Progress')} className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Start Delivery to Beneficiary
              </button>
            )}
            {pickup.status === 'Delivery In Progress' && (
              <button onClick={() => advanceStatus('Successfully Delivered')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                Mark Delivered
              </button>
            )}
          </div>
        )}
      </div>

      {/* Map & QR Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-3">
          <div className="h-[380px] rounded-xl overflow-hidden">
            <MapContainer center={[rCoords[1], rCoords[0]]} zoom={12} className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[rCoords[1], rCoords[0]]}>
                <Popup>Pickup: {pickup.restaurant?.restaurantName}</Popup>
              </Marker>
              <Marker position={[bCoords[1], bCoords[0]]}>
                <Popup>Beneficiary: {pickup.foodRequest?.beneficiaryLocation?.address}</Popup>
              </Marker>
              {liveCoords?.length === 2 && (
                <Marker position={[liveCoords[1], liveCoords[0]]}>
                  <Popup>Volunteer Live Location</Popup>
                </Marker>
              )}
              {routeLine.length > 0 && <Polyline positions={routeLine} color="#16a34a" weight={4} />}
            </MapContainer>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-xs text-slate-600 px-2 pb-1">
            <div>
              <strong>Restaurant:</strong> {pickup.restaurant?.restaurantName} ({pickup.restaurant?.businessAddress})
            </div>
            <div>
              <strong>Beneficiary:</strong> {pickup.ngo?.ngoName} — {pickup.foodRequest?.beneficiaryLocation?.address}
            </div>
          </div>
        </div>

        {/* QR Verification Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-brand-600" />
            <h2 className="font-bold text-slate-900">QR Handover Verification</h2>
          </div>

          {pickup.qrCodeDataUrl && (
            <div className="flex flex-col items-center p-4 rounded-xl bg-brand-50 border border-brand-200">
              <img src={pickup.qrCodeDataUrl} alt="Donation QR" className="w-40 h-40 rounded-lg bg-white p-1 border" />
              <p className="mt-2 font-mono text-xs text-brand-900">{pickup.qrToken}</p>
            </div>
          )}

          <div className="space-y-1.5 text-xs">
            <p className="flex items-center justify-between">
              <span className="text-slate-600">Pickup QR Verified:</span>
              <span className={pickup.qrPickupVerified ? 'text-emerald-700 font-bold' : 'text-amber-600 font-semibold'}>
                {pickup.qrPickupVerified ? `Yes (${new Date(pickup.qrPickupVerifiedAt).toLocaleTimeString()})` : 'Pending'}
              </span>
            </p>
            <p className="flex items-center justify-between">
              <span className="text-slate-600">Delivery QR Verified:</span>
              <span className={pickup.qrDeliveryVerified ? 'text-emerald-700 font-bold' : 'text-amber-600 font-semibold'}>
                {pickup.qrDeliveryVerified ? `Yes (${new Date(pickup.qrDeliveryVerifiedAt).toLocaleTimeString()})` : 'Pending'}
              </span>
            </p>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex gap-2">
              {['pickup', 'delivery'].map((ph) => (
                <button
                  key={ph}
                  onClick={() => setQrPhase(ph)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize border ${
                    qrPhase === ph ? 'bg-brand-600 text-white border-brand-600' : 'bg-slate-50 text-slate-600'
                  }`}
                >
                  Verify {ph}
                </button>
              ))}
            </div>

            <button
              onClick={() => setScannerOpen(!scannerOpen)}
              className="w-full py-2 rounded-xl border border-brand-600 text-brand-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-brand-50"
            >
              <Camera className="w-4 h-4" />
              {scannerOpen ? 'Close Camera Scanner' : 'Scan QR with Camera'}
            </button>

            {scannerOpen && <div id="qr-reader" className="rounded-xl overflow-hidden border" />}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQrVerification(manualQr);
              }}
              className="flex gap-2"
            >
              <input
                value={manualQr}
                onChange={(e) => setManualQr(e.target.value)}
                placeholder="Or enter QR token (FBQR-...)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
              <button type="submit" className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Verify
              </button>
            </form>
          </div>

          {/* Timestamps */}
          <div className="border-t border-slate-200 pt-3 text-[11px] text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Chain of Custody Timestamps
            </p>
            <p>Assigned: {pickup.assignedAt ? new Date(pickup.assignedAt).toLocaleString() : '—'}</p>
            <p>Picked Up: {pickup.pickedUpAt ? new Date(pickup.pickedUpAt).toLocaleString() : '—'}</p>
            <p>Delivered: {pickup.deliveredAt ? new Date(pickup.deliveredAt).toLocaleString() : '—'}</p>
            {delivery?.ngoConfirmed && (
              <p className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> NGO Receipt Confirmed
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
