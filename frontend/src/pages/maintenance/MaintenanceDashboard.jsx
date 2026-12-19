
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

function Dashboard() {
  const [maintenance, setMaintenance] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);

  const [costs, setCosts] = useState({
    totalMaintenanceCost: 0,
    totalRepairCost: 0,
    combinedExpenses: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboard = async () => {
      try {
        const [maintenanceRes, workOrdersRes, costsRes] =
          await Promise.all([
            axios.get(`${API}/maintenance`, {
              signal: controller.signal
            }),
            axios.get(`${API}/work-orders`, {
              signal: controller.signal
            }),
            axios.get(`${API}/costs`, {
              signal: controller.signal
            })
          ]);

        if (!controller.signal.aborted) {
          setMaintenance(maintenanceRes.data);
          setWorkOrders(workOrdersRes.data);
          setCosts(costsRes.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Unable to load dashboard information. Check your backend.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => controller.abort();
  }, []);

  const cards = [
    {
      title: 'Maintenance Records',
      value: maintenance.length
    },
    {
      title: 'Pending Maintenance',
      value: maintenance.filter(
        (item) => item.status === 'Pending'
      ).length
    },
    {
      title: 'Open Work Orders',
      value: workOrders.filter(
        (item) => item.status === 'Open'
      ).length
    },
    {
      title: 'Completed Work Orders',
      value: workOrders.filter(
        (item) => item.status === 'Completed'
      ).length
    }
  ];

  const formatCurrency = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString()}`;

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          Dashboard
        </h1>

        <p className="text-gray-500 mt-2">
          Welcome to RentSphere Maintenance Management
        </p>
      </div>

      {loading && (
        <p className="text-[#545454]">
          Loading dashboard...
        </p>
      )}

      {error && (
        <p className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4 mb-6">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {cards.map((card) => (
              <div
                key={card.title}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
              >
                <p className="text-gray-500 text-sm font-medium">
                  {card.title}
                </p>

                <h2 className="text-3xl font-bold text-[#0d9488] mt-3">
                  {card.value}
                </h2>
              </div>
            ))}
          </div>

          <section className="mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-[#545454] mb-5">
              Maintenance & Repair Expenses
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-[#e6f3f1] rounded-xl p-5">
                <p className="text-gray-600 text-sm">
                  Maintenance Cost
                </p>

                <h3 className="text-xl font-bold text-[#0d9488] mt-2">
                  {formatCurrency(costs.totalMaintenanceCost)}
                </h3>
              </div>

              <div className="bg-[#e6f3f1] rounded-xl p-5">
                <p className="text-gray-600 text-sm">
                  Repair Cost
                </p>

                <h3 className="text-xl font-bold text-[#0d9488] mt-2">
                  {formatCurrency(costs.totalRepairCost)}
                </h3>
              </div>

              <div className="bg-[#0d9488] rounded-xl p-5">
                <p className="text-white text-sm">
                  Combined Expenses
                </p>

                <h3 className="text-xl font-bold text-white mt-2">
                  {formatCurrency(costs.combinedExpenses)}
                </h3>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
