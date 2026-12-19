
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const emptyForm = {
  equipment_id: '',
  equipment_name: '',
  base_price: '',
  demand_level: 'Normal',
  utilization_rate: ''
};

const inputClass =
  'w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-[#0d9488]';

function DynamicPricing() {
  const [pricing, setPricing] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadPricing = async () => {
      try {
        const response = await axios.get(`${API}/pricing`, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setPricing(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load pricing rules. Check your backend.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadPricing();

    return () => controller.abort();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditId(null);
  };

  const calculateMultiplier = (demand, utilization) => {
    if (demand === 'High' || utilization >= 80) {
      return 1.25;
    }

    if (demand === 'Low' && utilization < 30) {
      return 0.9;
    }

    return 1;
  };

  const multiplier = calculateMultiplier(
    form.demand_level,
    Number(form.utilization_rate || 0)
  );

  const previewPrice =
    Number(form.base_price || 0) * multiplier;

  const handleSubmit = async (event) => {
    event.preventDefault();

    const basePrice = Number(form.base_price);
    const utilization = Number(form.utilization_rate);

    if (
      !form.equipment_id.trim() ||
      !form.equipment_name.trim() ||
      form.base_price === '' ||
      form.utilization_rate === ''
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    if (!Number.isFinite(basePrice) || basePrice < 0) {
      setError('Base price must be a valid non-negative number.');
      return;
    }

    if (
      !Number.isFinite(utilization) ||
      utilization < 0 ||
      utilization > 100
    ) {
      setError('Utilization rate must be between 0 and 100.');
      return;
    }

    const data = {
      ...form,
      base_price: basePrice,
      utilization_rate: utilization
    };

    try {
      if (editId) {
        await axios.put(`${API}/pricing/${editId}`, data);
        setMessage('Pricing rule updated successfully.');
      } else {
        await axios.post(`${API}/pricing`, data);
        setMessage('Pricing rule added successfully.');
      }

      const response = await axios.get(`${API}/pricing`);
      setPricing(response.data);
      setError('');
      resetForm();
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to save pricing rule. Please check your backend.'
      );
      setMessage('');
    }
  };

  const handleEdit = (item) => {
    setForm({
      equipment_id: item.equipment_id || '',
      equipment_name: item.equipment_name || '',
      base_price: item.base_price ?? '',
      demand_level: item.demand_level || 'Normal',
      utilization_rate: item.utilization_rate ?? ''
    });

    setEditId(item.id);
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this pricing rule?'
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/pricing/${id}`);

      setPricing((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setMessage('Pricing rule deleted successfully.');
      setError('');

      if (editId === id) {
        resetForm();
      }
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to delete pricing rule.'
      );
      setMessage('');
    }
  };

  const formatCurrency = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString()}`;

  const getFinalPrice = (item) => {
    const itemMultiplier = calculateMultiplier(
      item.demand_level,
      Number(item.utilization_rate || 0)
    );

    return Number(item.base_price || 0) * itemMultiplier;
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          Dynamic Pricing
        </h1>
        <p className="text-gray-500 mt-2">
          Manage rental prices based on demand and equipment utilization.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-4 mb-5">
          {error}
        </div>
      )}

      {message && (
        <div className="bg-teal-50 border border-teal-200 text-teal-700 rounded-lg p-4 mb-5">
          {message}
        </div>
      )}

      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-8">
        <h2 className="text-xl font-bold text-[#545454] mb-5">
          {editId ? 'Edit Pricing Rule' : 'Add Pricing Rule'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium mb-2">
                Equipment ID *
              </label>
              <input
                className={inputClass}
                name="equipment_id"
                value={form.equipment_id}
                onChange={handleChange}
                placeholder="e.g. EQ001"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Equipment Name *
              </label>
              <input
                className={inputClass}
                name="equipment_name"
                value={form.equipment_name}
                onChange={handleChange}
                placeholder="Equipment name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Base Rental Price (PKR) *
              </label>
              <input
                className={inputClass}
                type="number"
                min="0"
                name="base_price"
                value={form.base_price}
                onChange={handleChange}
                placeholder="Enter base price"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Demand Level *
              </label>
              <select
                className={inputClass}
                name="demand_level"
                value={form.demand_level}
                onChange={handleChange}
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Utilization Rate (%) *
              </label>
              <input
                className={inputClass}
                type="number"
                min="0"
                max="100"
                name="utilization_rate"
                value={form.utilization_rate}
                onChange={handleChange}
                placeholder="Enter 0 to 100"
                required
              />
            </div>
          </div>

          <div className="bg-[#e6f3f1] rounded-xl p-5 mt-6">
            <p className="text-sm text-gray-600">
              Calculated Rental Price
            </p>

            <h2 className="text-2xl font-bold text-[#0d9488] mt-2">
              {formatCurrency(previewPrice)}
            </h2>

            <p className="text-sm text-gray-600 mt-2">
              Pricing multiplier: {multiplier.toFixed(2)}x
            </p>
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <button
              type="submit"
              className="bg-[#0d9488] hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              {editId ? 'Update Pricing Rule' : 'Add Pricing Rule'}
            </button>

            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-xl font-bold text-[#545454] mb-5">
          Pricing Rules
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading pricing rules...</p>
        ) : pricing.length === 0 ? (
          <p className="text-gray-500">No pricing rules found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#e6f3f1] text-[#545454]">
                <tr>
                  <th className="p-3">Equipment</th>
                  <th className="p-3">Base Price</th>
                  <th className="p-3">Demand</th>
                  <th className="p-3">Utilization</th>
                  <th className="p-3">Final Price</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {pricing.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-100"
                  >
                    <td className="p-3">
                      <p className="font-medium">
                        {item.equipment_name}
                      </p>
                      <p className="text-gray-500">
                        {item.equipment_id}
                      </p>
                    </td>

                    <td className="p-3">
                      {formatCurrency(item.base_price)}
                    </td>

                    <td className="p-3">{item.demand_level}</td>

                    <td className="p-3">
                      {item.utilization_rate}%
                    </td>

                    <td className="p-3 font-semibold text-[#0d9488]">
                      {formatCurrency(getFinalPrice(item))}
                    </td>

                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="bg-[#0d9488] hover:bg-teal-700 text-white px-3 py-1 rounded"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
                        >
                          Delete
                        </button>
                      </div>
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

export default DynamicPricing;
