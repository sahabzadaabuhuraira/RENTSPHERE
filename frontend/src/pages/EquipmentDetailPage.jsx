import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import BookEquipmentModal from '../components/BookEquipmentModal';
import { resolvePhotoUrl } from '../utils/resolvePhotoUrl';

const STATUS_STYLES = {
  available: 'bg-teal-50 text-[#0d9488] border border-teal-200',
  reserved: 'bg-amber-100 text-amber-800',
  rented: 'bg-sky-100 text-sky-800',
  maintenance: 'bg-purple-100 text-purple-800',
  damaged: 'bg-red-100 text-red-800',
  retired: 'bg-slate-200 text-black',
};

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookedMsg, setBookedMsg] = useState('');

  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [bookedRanges, setBookedRanges] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/equipment/${id}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setData(res.data);

        const units = res.data?.units || [];
        const firstAvailable = units.find((u) => u.status === 'available') || units[0];
        setSelectedUnitId(firstAvailable ? String(firstAvailable.id) : '');
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Failed to load equipment.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDetail();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!selectedUnitId) return;

    const controller = new AbortController();

    const fetchAvailability = async () => {
      setCalendarLoading(true);
      try {
        const res = await api.get(`/reservations/units/${selectedUnitId}/availability`, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setBookedRanges(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setBookedRanges([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCalendarLoading(false);
        }
      }
    };

    fetchAvailability();
    return () => controller.abort();
  }, [selectedUnitId]);

  if (loading) {
    return <div className="w-full px-6 lg:px-10 py-8 text-sm text-slate-600">Loading...</div>;
  }
  if (error) {
    return <div className="w-full px-6 lg:px-10 py-8 text-sm text-red-600">{error}</div>;
  }
  if (!data?.equipment) return null;

  const { equipment, photos = [], units = [] } = data;
  const availableUnits = units.filter((u) => u.status === 'available');
  const displayedRanges = selectedUnitId ? bookedRanges : [];

  return (
    <div className="w-full px-6 lg:px-10 py-8 space-y-8">
      <Link to="/catalog" className="text-sm font-semibold text-black hover:text-[#0d9488]">
        ← Back to Catalog
      </Link>

      {bookedMsg && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold">{bookedMsg}</span>
          <button
            type="button"
            onClick={() => navigate('/reservations')}
            className="px-3.5 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-semibold"
          >
            View My Bookings
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-3">
          <div className="h-64 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
            {photos[0] ? (
              <img
                src={resolvePhotoUrl(photos[0].image_url)}
                alt={equipment.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm text-slate-400">No Photo Available</span>
            )}
          </div>
          {photos.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {photos.map((p) => (
                <img
                  key={p.id}
                  src={resolvePhotoUrl(p.image_url)}
                  alt={p.caption || equipment.name}
                  className="h-16 w-full object-cover rounded-lg border border-slate-200"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200">
            {equipment.category_name}
          </span>
          <h1 className="text-2xl font-extrabold text-black">{equipment.name}</h1>
          <p className="text-sm text-slate-600">
            Brand: <strong className="text-black">{equipment.brand || 'N/A'}</strong> • Model:{' '}
            <strong className="text-black">{equipment.model || 'N/A'}</strong>
          </p>
          <p className="text-sm text-slate-700">{equipment.specifications || 'No specifications listed.'}</p>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-6">
            <div>
              <p className="text-xs text-slate-500">Base Daily Rate</p>
              <p className="text-xl font-extrabold text-[#0d9488]">
                PKR {Number(equipment.base_daily_rate).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Security Deposit</p>
              <p className="text-xl font-extrabold text-black">
                PKR {Number(equipment.security_deposit_amount).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div>
          {user ? (
            <BookEquipmentModal
              equipment={{
                ...equipment,
                security_deposit: equipment.security_deposit_amount,
                available_units: availableUnits.length,
              }}
              units={availableUnits}
              onBooked={(created) => {
                setBookedMsg(`Booking request #${created.id} submitted (Pending approval).`);
                if (selectedUnitId) {
                  api
                    .get(`/reservations/units/${selectedUnitId}/availability`)
                    .then((r) => setBookedRanges(Array.isArray(r.data) ? r.data : []))
                    .catch(() => {});
                }
              }}
            />
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="font-bold text-slate-900">Want to rent this item?</h3>
              <p className="text-sm text-slate-600">
                Sign in to your customer account to request a reservation.
              </p>
              <Link
                to="/login"
                className="inline-block px-4 py-2 rounded-lg bg-[#0d9488] hover:bg-teal-700 text-white text-sm font-semibold"
              >
                Login to Book
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-black">Unit Availability Schedule</h2>
            <p className="text-xs text-slate-500">
              Dates below are already held by Pending, Confirmed, or Active reservations.
            </p>
          </div>

          {units.length > 0 && (
            <select
              value={selectedUnitId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedUnitId(nextId);
                if (!nextId) setBookedRanges([]);
              }}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-black"
            >
              <option value="">Select a unit to check dates</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.serial_number} ({u.status})
                </option>
              ))}
            </select>
          )}
        </div>

        {units.length === 0 ? (
          <p className="text-sm text-slate-500">No units registered yet.</p>
        ) : !selectedUnitId ? (
          <p className="text-sm text-slate-500">Choose a unit above to view booked date ranges.</p>
        ) : calendarLoading ? (
          <p className="text-sm text-slate-500">Checking availability...</p>
        ) : displayedRanges.length === 0 ? (
          <p className="text-sm text-teal-700 font-medium">
            No upcoming reservations on this unit — all dates are currently open.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {displayedRanges.map((b) => (
              <span
                key={`${b.reservation_id}-${b.start_date}`}
                className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold"
              >
                {String(b.start_date).slice(0, 10)} →{' '}
                {String(b.end_date).slice(0, 10)} ({b.status})
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-extrabold text-black mb-4">
          Individual Serial-Numbered Units ({units.length})
        </h2>

        {units.length === 0 ? (
          <p className="text-sm text-slate-500">No units registered under this item yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4">Serial Number</th>
                  <th className="py-2 pr-4">QR Code</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Condition Notes</th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-semibold text-black">{u.serial_number}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{u.qr_code_value}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          STATUS_STYLES[u.status] || 'bg-slate-100 text-black'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{u.condition_notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
