import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';

export default function Reservations() {
  const { isStaff } = useAuth();
  const staff = isStaff();

  const [reservations, setReservations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [extendTarget, setExtendTarget] = useState(null);
  const [newEndDate, setNewEndDate] = useState('');
  const [extending, setExtending] = useState(false);

  const [docData, setDocData] = useState(null);
  const [docLoading, setDocLoading] = useState(false);

  const refreshReservations = async (status = statusFilter) => {
    try {
      const res = await api.get('/reservations', {
        params: status ? { status } : {},
      });
      setReservations(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const res = await api.get('/reservations', {
          params: statusFilter ? { status: statusFilter } : {},
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setReservations(res.data);
          setError('');
        }
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Failed to load reservations.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();
    return () => controller.abort();
  }, [statusFilter]);

  const handleStatus = async (id, status) => {
    setError('');
    setMessage('');
    try {
      await api.patch(`/reservations/${id}/status`, { status });
      setMessage(`Reservation #${id} updated to ${status}.`);
      await refreshReservations();
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed.');
    }
  };

  const openExtendModal = (r) => {
    setExtendTarget(r);
    setNewEndDate(String(r.end_date || '').slice(0, 10));
    setError('');
  };

  const handleExtendSubmit = async (e) => {
    e.preventDefault();
    if (!extendTarget || !newEndDate) return;

    setExtending(true);
    setError('');
    setMessage('');
    try {
      await api.patch(`/reservations/${extendTarget.id}/extend`, { end_date: newEndDate });
      setMessage(`Reservation #${extendTarget.id} extended to ${newEndDate}.`);
      setExtendTarget(null);
      await refreshReservations();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not extend reservation.');
    } finally {
      setExtending(false);
    }
  };

  const handleOpenDocument = async (id, type) => {
    setDocLoading(true);
    setError('');
    try {
      const res = await api.get(`/reservations/${id}/${type}`);
      setDocData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to load ${type}.`);
    } finally {
      setDocLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {staff ? 'Reservations Desk' : 'My Bookings'}
          </h1>
          <p className="text-slate-600 mt-1">
            {staff
              ? 'Approve pending requests, extend bookings, issue quotes/contracts, and manage status.'
              : 'Track your booking requests, extend dates, print documents, or cancel pending ones.'}
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 bg-white text-sm"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="p-4 rounded-lg bg-teal-50 border border-teal-200 text-teal-800">
          {message}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm overflow-x-auto">
        {loading ? (
          <p className="text-slate-500">Loading reservations...</p>
        ) : reservations.length === 0 ? (
          <p className="text-slate-500">No reservations found.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-3">#</th>
                {staff && <th className="p-3">Customer</th>}
                <th className="p-3">Dates</th>
                <th className="p-3">Items</th>
                <th className="p-3">Estimated</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 align-top">
                  <td className="p-3 font-semibold">{r.id}</td>
                  {staff && (
                    <td className="p-3">
                      {r.customer_name || `Customer #${r.customer_id}`}
                    </td>
                  )}
                  <td className="p-3 whitespace-nowrap">
                    {String(r.start_date).slice(0, 10)} → {String(r.end_date).slice(0, 10)}
                    {Number(r.extended_count || 0) > 0 && (
                      <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                        Ext x{r.extended_count}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {(r.items || [])
                      .map((i) => `${i.equipment_name || `#${i.equipment_id}`} (x${i.quantity || 1})`)
                      .join(', ') || '-'}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    PKR {Number(r.total_estimated || 0).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold">{r.status}</span>
                    {r.status === 'Cancelled' && (
                      <div className="text-xs text-slate-600 mt-1">
                        Refund: PKR {Number(r.refund_amount || 0).toLocaleString()}
                        {r.refund_reason ? ` — ${r.refund_reason}` : ''}
                      </div>
                    )}
                  </td>
                  <td className="p-3 flex flex-wrap gap-2">
                    {staff && r.status === 'Pending' && (
                      <button
                        onClick={() => handleStatus(r.id, 'Confirmed')}
                        className="px-2.5 py-1 rounded bg-[#0d9488] text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                    )}
                    {staff && r.status === 'Confirmed' && (
                      <button
                        onClick={() => handleStatus(r.id, 'Active')}
                        className="px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-semibold"
                      >
                        Activate
                      </button>
                    )}
                    {staff && r.status === 'Active' && (
                      <button
                        onClick={() => handleStatus(r.id, 'Completed')}
                        className="px-2.5 py-1 rounded bg-slate-800 text-white text-xs font-semibold"
                      >
                        Complete
                      </button>
                    )}
                    {['Pending', 'Confirmed', 'Active'].includes(r.status) && (
                      <button
                        onClick={() => openExtendModal(r)}
                        className="px-2.5 py-1 rounded bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Extend
                      </button>
                    )}
                    <button
                      disabled={docLoading}
                      onClick={() => handleOpenDocument(r.id, 'quotation')}
                      className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs font-semibold"
                    >
                      Quote
                    </button>
                    <button
                      disabled={docLoading}
                      onClick={() => handleOpenDocument(r.id, 'contract')}
                      className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-800 text-xs font-semibold"
                    >
                      Contract
                    </button>
                    {((staff && ['Pending', 'Confirmed'].includes(r.status)) ||
                      (!staff && r.status === 'Pending')) && (
                      <button
                        onClick={() => handleStatus(r.id, 'Cancelled')}
                        className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {extendTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleExtendSubmit}
            className="w-full max-w-md bg-white rounded-xl border border-slate-200 p-5 space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Extend Reservation #{extendTarget.id}
            </h2>
            <p className="text-xs text-slate-600">
              Current end date: <strong>{String(extendTarget.end_date).slice(0, 10)}</strong>
            </p>
            <div>
              <label className="block text-xs text-slate-600 mb-1">New End Date</label>
              <input
                type="date"
                required
                min={String(extendTarget.end_date).slice(0, 10)}
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExtendTarget(null)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={extending}
                className="px-4 py-1.5 rounded-lg bg-[#0d9488] text-white text-sm font-semibold disabled:opacity-60"
              >
                {extending ? 'Saving...' : 'Save Extension'}
              </button>
            </div>
          </form>
        </div>
      )}

      {docData && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 uppercase">
                  RentSphere {docData.type === 'contract' ? 'Rental Contract' : 'Quotation'}
                </h2>
                <p className="text-xs text-slate-500">
                  Ref: <strong>{docData.contract_number}</strong> • Issued:{' '}
                  {String(docData.issued_at).slice(0, 10)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-semibold"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setDocData(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Customer</p>
                <p className="font-semibold text-slate-900">
                  {docData.reservation?.customer_name || `Customer #${docData.reservation?.customer_id}`}
                </p>
                <p className="text-xs text-slate-600">{docData.reservation?.customer_email || ''}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Rental Period</p>
                <p className="font-semibold text-slate-900">
                  {String(docData.reservation?.start_date || '').slice(0, 10)} →{' '}
                  {String(docData.reservation?.end_date || '').slice(0, 10)}
                </p>
                <p className="text-xs text-slate-600">Status: {docData.reservation?.status}</p>
              </div>
            </div>

            <table className="w-full text-sm border border-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-2 text-left">Equipment</th>
                  <th className="p-2 text-left">Qty</th>
                  <th className="p-2 text-left">Daily Rate</th>
                  <th className="p-2 text-left">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {(docData.reservation?.items || []).map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="p-2">{item.equipment_name || `#${item.equipment_id}`}</td>
                    <td className="p-2">{item.quantity || 1}</td>
                    <td className="p-2">PKR {Number(item.daily_rate || 0).toLocaleString()}</td>
                    <td className="p-2">PKR {Number(item.subtotal || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex flex-wrap justify-between gap-4 text-sm pt-2 border-t border-slate-200">
              <div>
                <p className="text-slate-600">
                  Security Deposit: <strong>PKR {Number(docData.reservation?.deposit_amount || 0).toLocaleString()}</strong>
                </p>
                {docData.reservation?.refund_reason && (
                  <p className="text-xs text-slate-500">
                    Refund Note: {docData.reservation.refund_reason} (PKR{' '}
                    {Number(docData.reservation.refund_amount || 0).toLocaleString()})
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-base font-extrabold text-slate-900">
                  Estimated Total: PKR {Number(docData.reservation?.total_estimated || 0).toLocaleString()}
                </p>
              </div>
            </div>

            {docData.type === 'contract' && (
              <div className="grid grid-cols-2 gap-8 pt-6 text-xs text-slate-600">
                <div className="border-t border-slate-400 pt-2">Customer Signature</div>
                <div className="border-t border-slate-400 pt-2">RentSphere Authorized Staff</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
