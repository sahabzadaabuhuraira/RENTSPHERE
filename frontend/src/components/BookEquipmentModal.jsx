import { useState } from 'react';
import api from '../api/client';

export default function BookEquipmentModal({ equipment, units = [], onBooked }) {
  const today = new Date().toISOString().slice(0, 10);
  const maxUnits = Math.max(1, Number(equipment?.available_units || units.length || 99));

  const [form, setForm] = useState({
    equipment_unit_id: '',
    quantity: 1,
    start_date: '',
    end_date: '',
    deposit_amount: equipment?.security_deposit ?? '0',
    notes: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const calcDays = () => {
    if (!form.start_date || !form.end_date || form.end_date < form.start_date) return 0;
    const s = new Date(`${form.start_date}T00:00:00`);
    const e = new Date(`${form.end_date}T00:00:00`);
    return Math.max(1, Math.floor((e - s) / 86400000) + 1);
  };

  const days = calcDays();
  const dailyRate = Number(equipment?.base_daily_rate || 0);
  const qty = Math.max(1, Number(form.quantity || 1));
  const estimatedTotal = days * qty * dailyRate;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.start_date || !form.end_date) {
      setError('Please select both a start date and an end date.');
      return;
    }

    if (form.end_date < form.start_date) {
      setError('End date cannot be earlier than the start date. Please pick a valid date range.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post('/reservations', {
        start_date: form.start_date,
        end_date: form.end_date,
        deposit_amount: Number(form.deposit_amount || 0),
        notes: form.notes || null,
        items: [
          {
            equipment_id: equipment.id,
            equipment_unit_id: form.equipment_unit_id
              ? Number(form.equipment_unit_id)
              : null,
            quantity: qty,
          },
        ],
      });
      onBooked?.(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || '';
      if (msg.toLowerCase().includes('reservations_check')) {
        setError('Invalid date range: end date must be on or after the start date.');
      } else {
        setError(msg || 'Could not submit booking.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 bg-white border border-slate-200 rounded-xl p-4">
      <h3 className="font-bold text-slate-900">Book {equipment.name}</h3>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {error}
        </div>
      )}

      {units.length > 0 && (
        <select
          value={form.equipment_unit_id}
          onChange={(e) => {
            const unitId = e.target.value;
            setForm((prev) => ({
              ...prev,
              equipment_unit_id: unitId,
              quantity: unitId ? 1 : prev.quantity,
            }));
          }}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">Any available unit (assigned by staff)</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.serial_number} ({u.status})
            </option>
          ))}
        </select>
      )}

      <div>
        <label className="block text-xs text-slate-600 mb-1">Quantity</label>
        <input
          type="number"
          min={1}
          max={form.equipment_unit_id ? 1 : maxUnits}
          value={form.equipment_unit_id ? 1 : form.quantity}
          disabled={Boolean(form.equipment_unit_id)}
          onChange={(e) =>
            setForm({ ...form, quantity: Math.max(1, Number(e.target.value || 1)) })
          }
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-slate-600 mb-1">Start Date</label>
          <input
            type="date"
            required
            min={today}
            value={form.start_date}
            onChange={(e) => {
              const newStart = e.target.value;
              setForm((prev) => ({
                ...prev,
                start_date: newStart,
                end_date: prev.end_date && prev.end_date < newStart ? '' : prev.end_date,
              }));
              setError('');
            }}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-600 mb-1">End Date</label>
          <input
            type="date"
            required
            min={form.start_date || today}
            value={form.end_date}
            onChange={(e) => {
              setForm({ ...form, end_date: e.target.value });
              setError('');
            }}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      <input
        type="text"
        placeholder="Notes (optional)"
        value={form.notes}
        onChange={(e) => setForm({ ...form, notes: e.target.value })}
        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
      />

      {days > 0 && (
        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between">
          <span>
            {days} day(s) × {qty} unit(s)
          </span>
          <strong className="text-slate-900">
            Est. PKR {estimatedTotal.toLocaleString()}
          </strong>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2 rounded-lg bg-[#0d9488] hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-60"
      >
        {submitting ? 'Submitting...' : 'Request Booking'}
      </button>
    </form>
  );
}
