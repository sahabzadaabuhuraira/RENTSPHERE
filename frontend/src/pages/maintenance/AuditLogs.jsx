
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadAuditLogs = async () => {
      try {
        const response = await axios.get(`${API}/audit-logs`, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setLogs(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load audit logs. Please check your backend.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadAuditLogs();

    return () => controller.abort();
  }, []);

  const formatDate = (date) => {
    if (!date) return 'N/A';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'N/A';
    }

    return parsedDate.toLocaleString();
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          Audit Logs
        </h1>

        <p className="text-gray-500 mt-2">
          Track recorded activities and changes in the system.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-4 mb-6">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <p className="text-gray-500 text-sm">
            Total Audit Records
          </p>

          <h2 className="text-3xl font-bold text-[#0d9488] mt-3">
            {logs.length}
          </h2>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <p className="text-gray-500 text-sm">
            Recorded Activities
          </p>

          <h2 className="text-3xl font-bold text-[#0d9488] mt-3">
            {logs.filter((log) => log.action).length}
          </h2>
        </div>
      </div>

      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-xl font-bold text-[#545454] mb-5">
          Activity Records
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading audit logs...</p>
        ) : logs.length === 0 ? (
          <p className="text-gray-500">No audit records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                            <thead className="bg-[#e6f3f1] text-[#545454]">
                <tr>
                  <th className="p-3">Log ID</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Target</th>
                  <th className="p-3">Old Status</th>
                  <th className="p-3">New Status</th>
                  <th className="p-3">Details</th>
                  <th className="p-3">Date &amp; Time</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log, index) => (
                  <tr
                    key={log.id || index}
                    className="border-b border-gray-100"
                  >
                    <td className="p-3">{log.id || 'N/A'}</td>
                    <td className="p-3">
                      {log.user_name || log.user || log.user_id || 'N/A'}
                    </td>
                    <td className="p-3 font-medium">
                      {log.action || 'N/A'}
                    </td>
                    <td className="p-3">
                      {log.target
                        ? `${log.target}${log.target_id ? ` #${log.target_id}` : ''}`
                        : log.target_id || 'N/A'}
                    </td>
                    <td className="p-3">{log.old_status || 'N/A'}</td>
                    <td className="p-3">{log.new_status || 'N/A'}</td>
                    <td className="p-3">{log.details || 'N/A'}</td>
                    <td className="p-3 whitespace-nowrap">
                      {formatDate(log.created_at || log.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AuditLogs;
