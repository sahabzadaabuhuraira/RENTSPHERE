import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

export default function ManageEquipmentPage() {
  const [categories, setCategories] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [newEquip, setNewEquip] = useState({
    category_id: '',
    name: '',
    brand: '',
    model: '',
    specifications: '',
    base_daily_rate: '',
    security_deposit_amount: '',
  });
  const [photoForm, setPhotoForm] = useState({
    equipment_id: '',
    caption: '',
    is_primary: true,
    file: null,
  });
  const [unitForm, setUnitForm] = useState({
    equipment_id: '',
    serial_number: '',
    condition_notes: '',
  });

  const loadData = useCallback(async () => {
    const [catRes, eqRes] = await Promise.all([
      api.get('/categories'),
      api.get('/equipment', { params: { limit: 50 } }),
    ]);
    const cats = catRes.data.categories || [];
    const eqs = eqRes.data.equipment || [];
    setCategories(cats);
    setEquipmentList(eqs);

    if (cats[0]) {
      setNewEquip((p) => (p.category_id ? p : { ...p, category_id: String(cats[0].id) }));
    }
    if (eqs[0]) {
      setPhotoForm((p) => ({ ...p, equipment_id: p.equipment_id || String(eqs[0].id) }));
      setUnitForm((p) => ({ ...p, equipment_id: p.equipment_id || String(eqs[0].id) }));
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInitialData() {
      try {
        const [catRes, eqRes] = await Promise.all([
          api.get('/categories'),
          api.get('/equipment', { params: { limit: 50 } }),
        ]);
        if (!active) return;

        const cats = catRes.data.categories || [];
        const eqs = eqRes.data.equipment || [];
        setCategories(cats);
        setEquipmentList(eqs);

        if (cats[0]) {
          setNewEquip((p) => (p.category_id ? p : { ...p, category_id: String(cats[0].id) }));
        }
        if (eqs[0]) {
          setPhotoForm((p) => ({ ...p, equipment_id: p.equipment_id || String(eqs[0].id) }));
          setUnitForm((p) => ({ ...p, equipment_id: p.equipment_id || String(eqs[0].id) }));
        }
      } catch {
        // handled on user actions
      }
    }

    fetchInitialData();
    return () => {
      active = false;
    };
  }, []);

  const notify = (msg) => {
    setError('');
    setMessage(msg);
  };

  const handleError = (err, fallback) => {
    setMessage('');
    setError(err.response?.data?.message || fallback);
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', newCategory);
      setNewCategory({ name: '', description: '' });
      await loadData();
      notify('Category added.');
    } catch (err) {
      handleError(err, 'Failed to add category.');
    }
  };

  const handleCreateEquipment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/equipment', newEquip);
      setNewEquip((p) => ({
        ...p,
        name: '',
        brand: '',
        model: '',
        specifications: '',
        base_daily_rate: '',
        security_deposit_amount: '',
      }));
      await loadData();
      notify('Equipment item created.');
    } catch (err) {
      handleError(err, 'Failed to create equipment.');
    }
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    if (!photoForm.file) return handleError({}, 'Please choose an image file.');
    try {
      const fd = new FormData();
      fd.append('photo', photoForm.file);
      fd.append('caption', photoForm.caption);
      fd.append('is_primary', String(photoForm.is_primary));

      await api.post(`/equipment/${photoForm.equipment_id}/photos`, fd);
      setPhotoForm((p) => ({ ...p, caption: '', file: null }));
      await loadData();
      notify('Photo uploaded.');
    } catch (err) {
      handleError(err, 'Photo upload failed.');
    }
  };

  const handleAddUnit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/equipment/${unitForm.equipment_id}/units`, {
        serial_number: unitForm.serial_number,
        condition_notes: unitForm.condition_notes,
      });
      setUnitForm((p) => ({ ...p, serial_number: '', condition_notes: '' }));
      await loadData();
      notify('Serial-numbered unit added.');
    } catch (err) {
      handleError(err, 'Failed to add unit.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-black">Inventory &amp; Unit Management</h1>
        <p className="text-sm text-slate-500">
          Add categories, create catalog items, upload photos, and register serial-numbered units.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-sm text-brand-teal font-medium">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create Category */}
        <form onSubmit={handleCreateCategory} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-black">1. Add Category</h2>
          <input
            type="text"
            required
            placeholder="Category name (e.g., Surveying Gear)"
            value={newCategory.name}
            onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <input
            type="text"
            placeholder="Description"
            value={newCategory.description}
            onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <button className="px-4 py-2 rounded-lg bg-brand-charcoal hover:bg-neutral-700 text-white text-sm font-semibold transition">
            Save Category
          </button>
        </form>

        {/* Add Serial Unit */}
        <form onSubmit={handleAddUnit} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-black">2. Add Serial-Numbered Unit</h2>
          <select
            value={unitForm.equipment_id}
            onChange={(e) => setUnitForm((p) => ({ ...p, equipment_id: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            {equipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name} ({eq.brand || 'No Brand'})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Serial Number (e.g., BSH-RHD-003)"
            value={unitForm.serial_number}
            onChange={(e) => setUnitForm((p) => ({ ...p, serial_number: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <input
            type="text"
            placeholder="Condition notes"
            value={unitForm.condition_notes}
            onChange={(e) => setUnitForm((p) => ({ ...p, condition_notes: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <button className="px-4 py-2 rounded-lg bg-brand-teal hover:bg-teal-700 text-white text-sm font-semibold transition">
            Add Unit
          </button>
        </form>

        {/* Create Equipment */}
        <form onSubmit={handleCreateEquipment} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-black">3. Create Equipment Item</h2>
          <select
            value={newEquip.category_id}
            onChange={(e) => setNewEquip((p) => ({ ...p, category_id: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Equipment Name"
            value={newEquip.name}
            onChange={(e) => setNewEquip((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Brand"
              value={newEquip.brand}
              onChange={(e) => setNewEquip((p) => ({ ...p, brand: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
            <input
              type="text"
              placeholder="Model"
              value={newEquip.model}
              onChange={(e) => setNewEquip((p) => ({ ...p, model: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="Base Daily Rate"
              value={newEquip.base_daily_rate}
              onChange={(e) => setNewEquip((p) => ({ ...p, base_daily_rate: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Security Deposit"
              value={newEquip.security_deposit_amount}
              onChange={(e) => setNewEquip((p) => ({ ...p, security_deposit_amount: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Specifications"
            value={newEquip.specifications}
            onChange={(e) => setNewEquip((p) => ({ ...p, specifications: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <button className="px-4 py-2 rounded-lg bg-brand-charcoal hover:bg-neutral-700 text-white text-sm font-semibold transition">
            Create Equipment
          </button>
        </form>

        {/* Upload Equipment Photo */}
        <form onSubmit={handleUploadPhoto} className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="font-bold text-black">4. Upload Equipment Photo</h2>
          <select
            value={photoForm.equipment_id}
            onChange={(e) => setPhotoForm((p) => ({ ...p, equipment_id: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            {equipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.name}
              </option>
            ))}
          </select>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setPhotoForm((p) => ({ ...p, file: e.target.files?.[0] || null }))}
            className="w-full text-sm text-slate-600"
          />
          <input
            type="text"
            placeholder="Caption (optional)"
            value={photoForm.caption}
            onChange={(e) => setPhotoForm((p) => ({ ...p, caption: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <label className="flex items-center gap-2 text-sm text-black">
            <input
              type="checkbox"
              checked={photoForm.is_primary}
              onChange={(e) => setPhotoForm((p) => ({ ...p, is_primary: e.target.checked }))}
              className="accent-brand-teal"
            />
            Set as primary catalog image
          </label>
          <button className="px-4 py-2 rounded-lg bg-brand-teal hover:bg-teal-700 text-white text-sm font-semibold transition">
            Upload Photo
          </button>
        </form>
      </div>
    </div>
  );
}
