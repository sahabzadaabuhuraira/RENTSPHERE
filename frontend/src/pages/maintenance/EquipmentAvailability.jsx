import { useEffect, useState } from 'react';
import api from '../../api/client';

const ENDPOINT = '/equipment-availability';

function EquipmentAvailability() {
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    equipment_id: '',
    equipment_name: '',
    availability_status: 'Available',
    maintenance_reason: ''
  });

  const fetchEquipment = async () => {
    try {
      const response = await api.get(ENDPOINT);
      setEquipment(response.data);
      setError('');
    } catch {
      setError('Failed to load equipment records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    const loadEquipment = async () => {
      try {
        const response = await api.get(ENDPOINT, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setEquipment(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Failed to load equipment records.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadEquipment();

    return () => controller.abort();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.equipment_id.trim() || !form.equipment_name.trim()) {
      setError('Equipment ID and name are required.');
      return;
    }

    try {
      await api.post(ENDPOINT, form);

      setMessage('Equipment added successfully!');
      setError('');

      setForm({
        equipment_id: '',
        equipment_name: '',
        availability_status: 'Available',
        maintenance_reason: ''
      });

      await fetchEquipment();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to add equipment.');
      setMessage('');
    }
  };

  const updateStatus = async (item, status) => {
    try {
      await api.put(`${ENDPOINT}/${item.id}`, {
        availability_status: status,
        maintenance_reason:
          status === 'Available' ? null : item.maintenance_reason
      });

      setMessage('Equipment status updated successfully!');
      setError('');

      await fetchEquipment();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to update status.');
      setMessage('');
    }
  };

  const deleteEquipment = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this equipment record?'
    );

    if (!confirmed) return;

    try {
      await api.delete(`${ENDPOINT}/${id}`);

      setMessage('Equipment deleted successfully!');
      setError('');

      await fetchEquipment();
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to delete equipment.');
      setMessage('');
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#333333]">
          Equipment Availability
        </h1>
        <p className="text-[#777777] mt-2">
          Manage equipment availability and maintenance status.
        </p>
      </div>

      {message && (
        <div className="mb-5 rounded-lg bg-teal-100 p-3 text-teal-800">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-lg bg-red-100 p-3 text-red-700">
          {error}
        </div>
      )}

      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold text-[#333333]">
          Add Equipment
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <input
              type="text"
              name="equipment_id"
              placeholder="Equipment ID"
              value={form.equipment_id}
              onChange={handleChange}
              className="rounded-lg border border-gray-300 p-3 outline-none focus:border-teal-600"
            />

            <input
              type="text"
              name="equipment_name"
              placeholder="Equipment Name"
              value={form.equipment_name}
              onChange={handleChange}
              className="rounded-lg border border-gray-300 p-3 outline-none focus:border-teal-600"
            />

            <select
              name="availability_status"
              value={form.availability_status}
              onChange={handleChange}
              className="rounded-lg border border-gray-300 p-3 outline-none focus:border-teal-600"
            >
              <option value="Available">Available</option>
              <option value="Under Maintenance">Under Maintenance</option>
            </select>

            <input
              type="text"
              name="maintenance_reason"
              placeholder="Maintenance Reason (optional)"
              value={form.maintenance_reason}
              onChange={handleChange}
              className="rounded-lg border border-gray-300 p-3 outline-none focus:border-teal-600"
            />
          </div>

          <button
            type="submit"
            className="mt-5 rounded-lg bg-[#0d9488] px-6 py-3 font-semibold text-white hover:bg-teal-700"
          >
            Add Equipment
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold text-[#333333]">
          Equipment Records
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading equipment...</p>
        ) : equipment.length === 0 ? (
          <p className="text-gray-500">No equipment records found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-100 text-gray-700">
                  <th className="p-3">Equipment ID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {equipment.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3">{item.equipment_id}</td>
                    <td className="p-3">{item.equipment_name}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.availability_status === 'Available'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {item.availability_status}
                      </span>
                    </td>
                    <td className="p-3">
                      {item.maintenance_reason || '-'}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            updateStatus(
                              item,
                              item.availability_status === 'Available'
                                ? 'Under Maintenance'
                                : 'Available'
                            )
                          }
                          className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                        >
                          {item.availability_status === 'Available'
                            ? 'Mark Maintenance'
                            : 'Mark Available'}
                        </button>

                        <button
                          onClick={() => deleteEquipment(item.id)}
                          className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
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
      </div>
    </div>
  );
}

export default EquipmentAvailability;
