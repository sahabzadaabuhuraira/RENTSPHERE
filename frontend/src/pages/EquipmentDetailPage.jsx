import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { ASSET_BASE_URL } from '../api/client';

const STATUS_STYLES = {
  available: 'bg-teal-50 text-[#0d9488] border border-teal-200',
  reserved: 'bg-amber-100 text-amber-800',
  rented: 'bg-sky-100 text-sky-800',
  maintenance: 'bg-purple-100 text-purple-800',
  damaged: 'bg-red-100 text-red-800',
  retired: 'bg-slate-200 text-black',
};

export default function EquipmentDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/equipment/${id}`);
        if (!active) return;
        setData(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load equipment.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="w-full px-6 lg:px-10 py-8 text-sm text-slate-600">Loading...</div>;
  }
  if (error) {
    return <div className="w-full px-6 lg:px-10 py-8 text-sm text-red-600">{error}</div>;
  }
  if (!data?.equipment) return null;

  const { equipment, photos = [], units = [] } = data;

  return (
    <div className="w-full px-6 lg:px-10 py-8 space-y-8">
      <Link to="/catalog" className="text-sm font-semibold text-black hover:text-[#0d9488]">
        ← Back to Catalog
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="h-64 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
            {photos[0] ? (
              <img
                src={`${ASSET_BASE_URL}${photos[0].image_url}`}
                alt={equipment.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm text-slate-400">No Photo Available</span>
            )}
          </div>
          {photos.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {photos.map((p) => (
                <img
                  key={p.id}
                  src={`${ASSET_BASE_URL}${p.image_url}`}
                  alt={p.caption || equipment.name}
                  className="h-16 w-full object-cover rounded-lg border border-slate-200"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200">
            {equipment.category_name}
          </span>
          <h1 className="text-2xl font-extrabold text-black">{equipment.name}</h1>
          <p className="text-sm text-slate-600">
            Brand: <strong className="text-black">{equipment.brand || 'N/A'}</strong> • Model:{' '}
            <strong className="text-black">{equipment.model || 'N/A'}</strong>
          </p>
          <p className="text-sm text-slate-700">{equipment.specifications || 'No specifications listed.'}</p>

          <div className="pt-2 border-t border-slate-100 flex items-center gap-6">
            <div>
              <p className="text-xs text-slate-500">Base Daily Rate</p>
              <p className="text-xl font-extrabold text-[#0d9488]">
                PKR {Number(equipment.base_daily_rate).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Security Deposit</p>
              <p className="text-xl font-extrabold text-black">
                PKR {Number(equipment.security_deposit_amount).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Individual Serial-Numbered Units */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-extrabold text-black mb-4">
          Individual Serial-Numbered Units ({units.length})
        </h2>

        {units.length === 0 ? (
          <p className="text-sm text-slate-500">No units registered under this item yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4">Serial Number</th>
                  <th className="py-2 pr-4">QR Code</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Condition Notes</th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-semibold text-black">{u.serial_number}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{u.qr_code_value}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          STATUS_STYLES[u.status] || 'bg-slate-100 text-black'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{u.condition_notes || '—'}</td>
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
