
import { useEffect, useState } from 'react';
import axios from 'axios';

function CostOverview() {
  const [costs, setCosts] = useState({
    totalMaintenanceCost: 0,
    totalRepairCost: 0,
    combinedExpenses: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchCosts = async () => {
      try {
        const response = await axios.get(
          'http://localhost:5000/api/costs',
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setCosts(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load cost information.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCosts();

    return () => controller.abort();
  }, []);

  const costCards = [
    {
      title: 'Total Maintenance Cost',
      amount: costs.totalMaintenanceCost
    },
    {
      title: 'Total Repair Cost',
      amount: costs.totalRepairCost
    },
    {
      title: 'Combined Expenses',
      amount: costs.combinedExpenses
    }
  ];

  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-5">
        Maintenance Cost Summary
      </h2>

      {loading ? (
        <p className="text-gray-600">Loading costs...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {costCards.map((card) => (
            <div
              key={card.title}
              className="bg-white border border-teal-200 rounded-xl p-6 shadow-sm"
            >
              <h3 className="text-gray-600 font-medium mb-3">
                {card.title}
              </h3>

              <p className="text-2xl font-bold text-teal-700">
                PKR {Number(card.amount).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CostOverview;
