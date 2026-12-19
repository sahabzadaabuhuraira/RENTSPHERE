
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-[#545454] outline-none transition focus:border-[#0d9488] focus:ring-2 focus:ring-teal-200';

const emptyForm = {
  equipment_id: '',
  equipment_name: '',
  maintenance_type: 'Preventive',
  description: '',
  scheduled_date: '',
  next_due_date: '',
  assigned_technician: '',
  estimated_cost: '',
  status: 'Pending'
};

function Maintenance() {
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchMaintenance = async () => {
    try {
      const response = await axios.get(`${API}/maintenance`);
      setMaintenance(response.data);
      setError('');
    } catch {
      setError('Unable to load maintenance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    const loadMaintenance = async () => {
      try {
        const response = await axios.get(`${API}/maintenance`, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setMaintenance(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load maintenance records.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadMaintenance();

    return () => controller.abort();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
    setError('');
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (
      !form.equipment_id.trim() ||
      !form.equipment_name.trim() ||
      !form.scheduled_date ||
      !form.assigned_technician.trim() ||
      form.estimated_cost === ''
    ) {
      setError('Please fill all required fields.');
      return;
    }

    const cost = Number(form.estimated_cost);

    if (!Number.isFinite(cost) || cost < 0) {
      setError('Estimated cost cannot be negative or invalid.');
      return;
    }

    if (
      form.next_due_date &&
      form.next_due_date < form.scheduled_date
    ) {
      setError('Next due date cannot be before scheduled date.');
      return;
    }

    try {
      const data = {
        ...form,
        equipment_id: form.equipment_id.trim(),
        equipment_name: form.equipment_name.trim(),
        assigned_technician: form.assigned_technician.trim(),
        estimated_cost: cost,
        next_due_date: form.next_due_date || null
      };

      if (editId !== null) {
        await axios.put(`${API}/maintenance/${editId}`, data);
        setMessage('Maintenance record updated successfully!');
      } else {
        await axios.post(`${API}/maintenance`, data);
        setMessage('Maintenance record added successfully!');
      }

      setForm(emptyForm);
      setEditId(null);
      await fetchMaintenance();
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to save maintenance record.'
      );
    }
  };

  const handleEdit = (item) => {
    const formatDate = (date) => {
      if (!date) return '';
      return String(date).slice(0, 10);
    };

    setForm({
      equipment_id: item.equipment_id,
      equipment_name: item.equipment_name,
      maintenance_type: item.maintenance_type,
      description: item.description || '',
      scheduled_date: formatDate(item.scheduled_date),
      next_due_date: formatDate(item.next_due_date),
      assigned_technician: item.assigned_technician || '',
      estimated_cost: item.estimated_cost,
      status: item.status
    });

    setEditId(item.id);
    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    setMessage('');
    setError('');

    try {
      await axios.delete(`${API}/maintenance/${id}`);
      setMessage('Maintenance record deleted successfully!');

      await fetchMaintenance();

      if (editId === id) {
        setEditId(null);
        setForm(emptyForm);
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to delete maintenance record.'
      );
    }
  };

  const handleCancel = () => {
    setForm(emptyForm);
    setEditId(null);
    setMessage('');
    setError('');
  };

  const getStatusClass = (status) => {
    if (status === 'Pending') {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (status === 'In Progress') {
      return 'bg-blue-100 text-blue-800';
    }
    if (status === 'Completed') {
      return 'bg-green-100 text-green-800';
    }
    return 'bg-gray-100 text-gray-700';
  };

  const overview = [
    {
      title: 'Total Records',
      value: maintenance.length
    },
    {
      title: 'Pending',
      value: maintenance.filter(item => item.status === 'Pending').length
    },
    {
      title: 'In Progress',
      value: maintenance.filter(item => item.status === 'In Progress').length
    },
    {
      title: 'Completed',
      value: maintenance.filter(item => item.status === 'Completed').length
    }
  ];

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          Maintenance Management
        </h1>
        <p className="text-gray-500 mt-2">
          Create and manage equipment maintenance schedules.
        </p>
      </div>

      {/* Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {overview.map((item) => (
          <div
            key={item.title}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-5"
          >
            <p className="text-gray-500 text-sm font-medium">
              {item.title}
            </p>
            <h2 className="text-3xl font-bold text-[#0d9488] mt-2">
              {item.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Maintenance Form */}
      <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-[#545454] px-6 py-5 border-b-4 border-[#0d9488]">
          <h2 className="text-xl font-bold text-white">
            {editId !== null
              ? 'Edit Maintenance Schedule'
              : 'Add Maintenance Schedule'}
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            Enter the maintenance details below.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Equipment ID *
            </label>
            <input
              name="equipment_id"
              value={form.equipment_id}
              onChange={handleChange}
              placeholder="Enter equipment ID"
              className={inputClass}
              required
              disabled={editId !== null}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Equipment Name *
            </label>
            <input
              name="equipment_name"
              value={form.equipment_name}
              onChange={handleChange}
              placeholder="Enter equipment name"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Maintenance Type
            </label>
            <select
              name="maintenance_type"
              value={form.maintenance_type}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="Preventive">Preventive</option>
              <option value="Corrective">Corrective</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Assigned Technician *
            </label>
            <input
              name="assigned_technician"
              value={form.assigned_technician}
              onChange={handleChange}
              placeholder="Enter technician name"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Scheduled Date *
            </label>
            <input
              type="date"
              name="scheduled_date"
              value={form.scheduled_date}
              onChange={handleChange}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Next Due Date
            </label>
            <input
              type="date"
              name="next_due_date"
              value={form.next_due_date}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Estimated Cost (PKR) *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              name="estimated_cost"
              value={form.estimated_cost}
              onChange={handleChange}
              placeholder="Enter estimated cost"
              className={inputClass}
              required
            />
          </div>

          {editId !== null && (
            <div>
              <label className="block text-sm font-semibold text-[#545454] mb-2">
                Maintenance Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          )}

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-[#545454] mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter maintenance description"
              className={inputClass}
              rows="3"
            />
          </div>

          <div className="md:col-span-2 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              className="flex-1 bg-[#0d9488] hover:bg-teal-700 text-white font-bold p-3 rounded-lg transition"
            >
              {editId !== null ? 'Update Maintenance' : 'Add Maintenance'}
            </button>

            {editId !== null && (
              <button
                type="button"
                onClick={handleCancel}
                className="bg-[#545454] hover:bg-gray-700 text-white font-semibold p-3 rounded-lg"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        {message && (
          <p className="mx-6 mb-5 rounded-lg bg-teal-50 border border-teal-200 p-3 text-[#0d9488]">
            {message}
          </p>
        )}

        {error && (
          <p className="mx-6 mb-5 rounded-lg bg-red-50 border border-red-200 p-3 text-red-600">
            {error}
          </p>
        )}
      </section>

      {/* Maintenance Records */}
      <section className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-[#545454] px-6 py-5 border-b-4 border-[#0d9488]">
          <h2 className="text-xl font-bold text-white">
            Maintenance Records
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            View and manage your maintenance schedules.
          </p>
        </div>

        <div className="p-6">
          {loading && (
            <p className="text-[#545454]">Loading records...</p>
          )}

          {!loading && maintenance.length === 0 && !error && (
            <div className="bg-[#e6f3f1] rounded-xl p-8 text-center">
              <p className="text-[#545454] font-medium">
                No maintenance records found.
              </p>
            </div>
          )}

          {!loading && maintenance.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0d9488] text-white">
                    <th className="p-4">Equipment</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Scheduled Date</th>
                    <th className="p-4">Technician</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Cost</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {maintenance.map(item => (
                    <tr
                      key={item.id}
                      className="border-b border-gray-200 hover:bg-[#e6f3f1] transition"
                    >
                      <td className="p-4 font-semibold text-[#545454]">
                        {item.equipment_name}
                        <p className="text-xs text-gray-500">
                          {item.equipment_id}
                        </p>
                      </td>

                      <td className="p-4 text-[#545454]">
                        {item.maintenance_type}
                      </td>

                      <td className="p-4 text-[#545454]">
                        {String(item.scheduled_date).slice(0, 10)}
                      </td>

                      <td className="p-4 text-[#545454]">
                        {item.assigned_technician}
                      </td>

                      <td className="p-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusClass(item.status)}`}>
                          {item.status}
                        </span>
                      </td>

                      <td className="p-4 text-[#545454] font-medium">
                        PKR {Number(item.estimated_cost || 0).toLocaleString()}
                      </td>

                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="bg-[#0d9488] hover:bg-teal-700 text-white px-3 py-2 rounded-lg text-sm font-semibold"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="bg-[#545454] hover:bg-gray-700 text-white px-3 py-2 rounded-lg text-sm font-semibold"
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
      </section>
    </div>
  );
}

export default Maintenance;
