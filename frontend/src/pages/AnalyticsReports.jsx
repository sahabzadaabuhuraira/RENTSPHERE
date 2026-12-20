import { useEffect, useState } from 'react';
import api from '../api/client';

const RISK_STYLES = {
  'High Risk': 'bg-red-100 text-red-800 border-red-200',
  'Medium Risk': 'bg-amber-100 text-amber-800 border-amber-200',
  'Low Risk': 'bg-teal-50 text-teal-800 border-teal-200',
};

const ALERT_STYLES = {
  OVERDUE: 'bg-red-50 border-red-200 text-red-800',
  RETURN_TODAY: 'bg-amber-50 border-amber-200 text-amber-900',
  PICKUP_SOON: 'bg-sky-50 border-sky-200 text-sky-900',
};

export default function AnalyticsReports() {
  const [dashboard, setDashboard] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadAll = async () => {
      try {
        const [dashRes, notifRes, warnRes] = await Promise.all([
          api.get('/analytics/dashboard', { signal: controller.signal }),
          api.get('/analytics/notifications', { signal: controller.signal }),
          api.get('/analytics/predictive-maintenance', { signal: controller.signal }),
        ]);

        if (controller.signal.aborted) return;
        setDashboard(dashRes.data);
        setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
        setWarnings(Array.isArray(warnRes.data) ? warnRes.data : []);
      } catch (err) {
        if (err.name === 'CanceledError' || err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Failed to load analytics.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadAll();
    return () => controller.abort();
  }, []);

  if (loading) {
    return <div className="max-w-7xl mx-auto p-6 text-sm text-slate-600">Loading analytics...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Analytics &amp; Alerts</h1>
        <p className="text-sm text-slate-600 mt-1">
          Fleet utilization, revenue, pickup/overdue notifications, and predictive maintenance warnings.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {dashboard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-semibold uppercase">Utilization Rate</p>
            <p className="text-3xl font-extrabold text-[#0d9488] mt-1">
              {dashboard.units?.utilization_rate ?? 0}%
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {dashboard.units?.rented_units} rented • {dashboard.units?.reserved_units} reserved /{' '}
              {dashboard.units?.total_units} total
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-semibold uppercase">Gross Revenue</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">
              PKR {Number(dashboard.revenue?.gross_revenue || 0).toLocaleString()}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Refunds: PKR {Number(dashboard.revenue?.total_refunds || 0).toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-semibold uppercase">Active / Pending</p>
            <p className="text-3xl font-extrabold text-blue-700 mt-1">
              {dashboard.revenue?.active_rentals ?? 0} / {dashboard.revenue?.pending_requests ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-1">Live rentals / awaiting approval</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500 font-semibold uppercase">Maintenance Spend</p>
            <p className="text-3xl font-extrabold text-purple-700 mt-1">
              PKR {Number(dashboard.downtime?.total_maintenance_cost || 0).toLocaleString()}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {dashboard.downtime?.total_work_orders ?? 0} work orders •{' '}
              {dashboard.units?.maintenance_units ?? 0} in maintenance
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          Pickup, Return &amp; Overdue Alerts ({notifications.length})
        </h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">All clear — no pickups due or overdue rentals.</p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.reservation_id}
                className={`p-3 rounded-lg border text-sm flex flex-wrap items-center justify-between gap-2 ${
                  ALERT_STYLES[n.alert_type] || 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <span className="font-bold mr-2">[{n.alert_type}]</span>
                  Reservation #{n.reservation_id} ({n.customer_name || 'Customer'}) — {n.message}
                </div>
                <span className="text-xs font-semibold">
                  {String(n.start_date).slice(0, 10)} → {String(n.end_date).slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-900 mb-3">
          Predictive Maintenance Warnings ({warnings.length})
        </h2>
        {warnings.length === 0 ? (
          <p className="text-sm text-slate-500">No repair history recorded yet.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-3">Unit Serial</th>
                <th className="p-3">Equipment</th>
                <th className="p-3">Repairs</th>
                <th className="p-3">Total Repair Cost</th>
                <th className="p-3">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {warnings.map((w) => (
                <tr key={w.equipment_id} className="border-b border-slate-100">
                  <td className="p-3 font-semibold">{w.serial_number}</td>
                  <td className="p-3">{w.equipment_name}</td>
                  <td className="p-3">{w.repair_count}</td>
                  <td className="p-3">PKR {Number(w.total_repair_cost || 0).toLocaleString()}</td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                        RISK_STYLES[w.risk_level] || 'bg-slate-100'
                      }`}
                    >
                      {w.risk_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {dashboard && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Top Profitable Equipment</h2>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-2.5">Equipment</th>
                  <th className="p-2.5">Rentals</th>
                  <th className="p-2.5">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {(dashboard.top_profitable || []).map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="p-2.5 font-medium">{item.name}</td>
                    <td className="p-2.5">{item.rental_count}</td>
                    <td className="p-2.5 font-semibold text-[#0d9488]">
                      PKR {Number(item.total_revenue || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Most Damaged / Repaired Units</h2>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-2.5">Serial</th>
                  <th className="p-2.5">Equipment</th>
                  <th className="p-2.5">Cost</th>
                </tr>
              </thead>
              <tbody>
                {(dashboard.top_damaged || []).map((d) => (
                  <tr key={d.serial_number} className="border-b border-slate-100">
                    <td className="p-2.5 font-medium">{d.serial_number}</td>
                    <td className="p-2.5">{d.equipment_name}</td>
                    <td className="p-2.5 font-semibold text-red-700">
                      PKR {Number(d.repair_cost || 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
