
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function HistoryCosts() {
  const [history, setHistory] = useState([]);
  const [costs, setCosts] = useState({
    totalMaintenanceCost: 0,
    totalRepairCost: 0,
    combinedExpenses: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadHistoryAndCosts = async () => {
      try {
        const [historyResponse, costsResponse] = await Promise.all([
          axios.get(`${API}/maintenance/history`, {
            signal: controller.signal
          }),
          axios.get(`${API}/costs`, {
            signal: controller.signal
          })
        ]);

        if (!controller.signal.aborted) {
          setHistory(historyResponse.data);
          setCosts(costsResponse.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Unable to load history and costs. Please check your backend.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadHistoryAndCosts();

    return () => controller.abort();
  }, []);

  const formatCurrency = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString()}`;

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          History & Costs
        </h1>
        <p className="text-gray-500 mt-2">
          View maintenance history, repair records and expenses.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-4 mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-gray-500">Loading history and costs...</p>
      ) : !error && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <p className="text-gray-500 text-sm">Maintenance Cost</p>
              <h2 className="text-2xl font-bold text-[#0d9488] mt-3">
                {formatCurrency(costs.totalMaintenanceCost)}
              </h2>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <p className="text-gray-500 text-sm">Repair Cost</p>
              <h2 className="text-2xl font-bold text-[#0d9488] mt-3">
                {formatCurrency(costs.totalRepairCost)}
              </h2>
            </div>

            <div className="bg-[#0d9488] rounded-xl shadow-sm p-6">
              <p className="text-white text-sm">Combined Expenses</p>
              <h2 className="text-2xl font-bold text-white mt-3">
                {formatCurrency(costs.combinedExpenses)}
              </h2>
            </div>
          </div>

          <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#545454] mb-5">
              Maintenance & Repair History
            </h2>

            {history.length === 0 ? (
              <p className="text-gray-500">
                No maintenance history found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#e6f3f1] text-[#545454]">
                    <tr>
                      <th className="p-3">Equipment</th>
                      <th className="p-3">Record Type</th>
                      <th className="p-3">Source</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Description</th>
                      <th className="p-3">Technician</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Cost</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((item, index) => (
                      <tr
                        key={`${item.record_type}-${item.id || index}`}
                        className="border-b border-gray-100"
                      >
                        <td className="p-3">
                          <p className="font-medium">
                            {item.equipment_name || 'N/A'}
                          </p>
                          <p className="text-gray-500">
                            {item.equipment_id || ''}
                          </p>
                        </td>

                        <td className="p-3">
                          {item.record_type || 'N/A'}
                        </td>

                        <td className="p-3">
                          {item.record_source || 'N/A'}
                        </td>

                        <td className="p-3">
                          {formatDate(item.record_date)}
                        </td>

                        <td className="p-3">
                          {item.description || 'N/A'}
                        </td>

                        <td className="p-3">
                          {item.assigned_technician || 'N/A'}
                        </td>

                        <td className="p-3">
                          {item.status || 'N/A'}
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          {formatCurrency(item.cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default HistoryCosts;
