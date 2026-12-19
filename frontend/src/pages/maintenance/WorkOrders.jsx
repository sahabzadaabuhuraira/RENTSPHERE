
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const emptyForm = {
  equipment_id: '',
  equipment_name: '',
  issue_title: '',
  description: '',
  priority: 'Medium',
  status: 'Open',
  assigned_technician: '',
  repair_cost: '',
  reported_date: '',
  completed_date: ''
};

const inputClass =
  'w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-[#0d9488]';

function WorkOrders() {
  const [workOrders, setWorkOrders] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const loadWorkOrders = async () => {
      try {
        const response = await axios.get(`${API}/work-orders`, {
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setWorkOrders(response.data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Unable to load work orders. Check your backend.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadWorkOrders();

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

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.equipment_id.trim() ||
      !form.equipment_name.trim() ||
      !form.issue_title.trim()
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    if (Number(form.repair_cost) < 0) {
      setError('Repair cost cannot be negative.');
      return;
    }

    if (
      form.completed_date &&
      form.reported_date &&
      form.completed_date < form.reported_date
    ) {
      setError('Completed date cannot be before reported date.');
      return;
    }

    const data = {
      ...form,
      repair_cost: Number(form.repair_cost || 0),
      completed_date:
        form.status === 'Completed'
          ? form.completed_date || new Date().toISOString().split('T')[0]
          : form.completed_date || null
    };

    try {
      if (editId) {
        await axios.put(`${API}/work-orders/${editId}`, data);
        setMessage('Work order updated successfully.');
      } else {
        await axios.post(`${API}/work-orders`, data);
        setMessage('Work order added successfully.');
      }

      const response = await axios.get(`${API}/work-orders`);
      setWorkOrders(response.data);
      setError('');
      resetForm();
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to save work order. Please check your backend.'
      );
      setMessage('');
    }
  };

  const handleEdit = (order) => {
    setForm({
      equipment_id: order.equipment_id || '',
      equipment_name: order.equipment_name || '',
      issue_title: order.issue_title || '',
      description: order.description || '',
      priority: order.priority || 'Medium',
      status: order.status || 'Open',
      assigned_technician: order.assigned_technician || '',
      repair_cost: order.repair_cost ?? '',
      reported_date: order.reported_date
        ? String(order.reported_date).slice(0, 10)
        : '',
      completed_date: order.completed_date
        ? String(order.completed_date).slice(0, 10)
        : ''
    });

    setEditId(order.id);
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this work order?'
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/work-orders/${id}`);

      setWorkOrders((previous) =>
        previous.filter((order) => order.id !== id)
      );

      setMessage('Work order deleted successfully.');
      setError('');

      if (editId === id) {
        resetForm();
      }
    } catch (error) {
      setError(
        error.response?.data?.error ||
        'Unable to delete work order.'
      );
      setMessage('');
    }
  };

  const totalOrders = workOrders.length;

  const openOrders = workOrders.filter(
    (order) => order.status === 'Open'
  ).length;

  const inProgressOrders = workOrders.filter(
    (order) => order.status === 'In Progress'
  ).length;

  const completedOrders = workOrders.filter(
    (order) => order.status === 'Completed'
  ).length;

  const formatCurrency = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString()}`;

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#545454]">
          Work Orders
        </h1>
        <p className="text-gray-500 mt-2">
          Manage equipment repair work and technician assignments.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {[
          { title: 'Total Work Orders', value: totalOrders },
          { title: 'Open Orders', value: openOrders },
          { title: 'In Progress', value: inProgressOrders },
          { title: 'Completed', value: completedOrders }
        ].map((card) => (
          <div
            key={card.title}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-5"
          >
            <p className="text-gray-500 text-sm">{card.title}</p>
            <h2 className="text-3xl font-bold text-[#0d9488] mt-2">
              {card.value}
            </h2>
          </div>
        ))}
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
          {editId ? 'Edit Work Order' : 'Add Work Order'}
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
                Issue Title *
              </label>
              <input
                className={inputClass}
                name="issue_title"
                value={form.issue_title}
                onChange={handleChange}
                placeholder="Enter issue title"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Assigned Technician
              </label>
              <input
                className={inputClass}
                name="assigned_technician"
                value={form.assigned_technician}
                onChange={handleChange}
                placeholder="Technician name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Priority
              </label>
              <select
                className={inputClass}
                name="priority"
                value={form.priority}
                onChange={handleChange}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Status
              </label>
              <select
                className={inputClass}
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Repair Cost (PKR)
              </label>
              <input
                className={inputClass}
                type="number"
                min="0"
                name="repair_cost"
                value={form.repair_cost}
                onChange={handleChange}
                placeholder="Enter repair cost"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Reported Date
              </label>
              <input
                className={inputClass}
                type="date"
                name="reported_date"
                value={form.reported_date}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Completed Date
              </label>
              <input
                className={inputClass}
                type="date"
                name="completed_date"
                value={form.completed_date}
                onChange={handleChange}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">
                Description
              </label>
              <textarea
                className={inputClass}
                rows="3"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the repair issue..."
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <button
              type="submit"
              className="bg-[#0d9488] hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              {editId ? 'Update Work Order' : 'Add Work Order'}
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
          Work Order Records
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading work orders...</p>
        ) : workOrders.length === 0 ? (
          <p className="text-gray-500">No work orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#e6f3f1] text-[#545454]">
                <tr>
                  <th className="p-3">Equipment</th>
                  <th className="p-3">Issue</th>
                  <th className="p-3">Priority</th>
                  <th className="p-3">Technician</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Repair Cost</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {workOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-gray-100"
                  >
                    <td className="p-3">
                      <p className="font-medium">{order.equipment_name}</p>
                      <p className="text-gray-500">{order.equipment_id}</p>
                    </td>

                    <td className="p-3">{order.issue_title}</td>
                    <td className="p-3">{order.priority}</td>
                    <td className="p-3">
                      {order.assigned_technician || 'Not assigned'}
                    </td>
                    <td className="p-3">{order.status}</td>
                    <td className="p-3">
                      {formatCurrency(order.repair_cost)}
                    </td>

                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(order)}
                          className="bg-[#0d9488] hover:bg-teal-700 text-white px-3 py-1 rounded"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(order.id)}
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

export default WorkOrders;
