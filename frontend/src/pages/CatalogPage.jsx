import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import BookEquipmentModal from '../components/BookEquipmentModal';
import { resolvePhotoUrl } from '../utils/resolvePhotoUrl';

export default function CatalogPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [bookingItem, setBookingItem] = useState(null);
  const [bookingBanner, setBookingBanner] = useState('');

  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    const fetchCatalog = async () => {
      setLoading(true);
      try {
        const res = await api.get('/equipment', {
          params: {
            search,
            category_id: categoryId || undefined,
            sort,
            page,
            limit: 6,
          },
        });
        if (!active) return;
        setItems(res.data.equipment || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchCatalog();
    return () => {
      active = false;
    };
  }, [search, categoryId, sort, page]);

  const handleBookClick = (item) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingItem(item);
  };

  return (
    <div className="w-full px-6 lg:px-10 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-black">Equipment Catalog</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Browse available equipment, check unit counts, and view specifications.
          </p>
        </div>
      </div>

      {bookingBanner && (
        <div className="mb-6 p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-semibold">{bookingBanner}</span>
          <Link
            to="/reservations"
            className="px-3.5 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-semibold"
          >
            My Bookings
          </Link>
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name, brand, or model..."
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#0d9488]"
        />

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-[#0d9488]"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-[#0d9488]"
        >
          <option value="newest">Newest First</option>
          <option value="price_asc">Daily Rate: Low to High</option>
          <option value="price_desc">Daily Rate: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      {loading ? (
        <p className="text-neutral-600 text-sm">Loading equipment...</p>
      ) : items.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-neutral-600">
          No matching equipment found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
                  {item.primary_image ? (
                    <img
                      src={resolvePhotoUrl(item.primary_image)}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-medium text-neutral-500">No Photo Uploaded</span>
                  )}
                </div>

                <div className="p-5">
                  <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200">
                    {item.category_name}
                  </span>
                  <h2 className="text-lg font-bold text-black mt-2">{item.name}</h2>
                  <p className="text-xs text-neutral-500">
                    {[item.brand, item.model].filter(Boolean).join(' • ') || 'Standard Model'}
                  </p>
                  {item.specifications && (
                    <p className="text-sm text-neutral-600 mt-2 line-clamp-2">{item.specifications}</p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-black">
                    PKR {Number(item.base_daily_rate).toLocaleString()}
                    <span className="text-xs font-normal text-neutral-500"> / day</span>
                  </p>
                  <p className="text-xs text-neutral-500">
                    {item.available_units} / {item.total_units} units available
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={Number(item.available_units) <= 0}
                    onClick={() => handleBookClick(item)}
                    className="px-3 py-1.5 rounded-lg bg-[#0d9488] hover:bg-teal-700 text-white text-xs font-semibold transition disabled:opacity-40"
                  >
                    Book Now
                  </button>
                  <Link
                    to={`/equipment/${item.id}`}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-black text-xs font-semibold transition"
                  >
                    View Units
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {bookingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setBookingItem(null)}
                className="px-3 py-1 rounded-lg bg-white text-slate-800 text-xs font-semibold"
              >
                Close
              </button>
            </div>
            <BookEquipmentModal
              equipment={{
                ...bookingItem,
                security_deposit: bookingItem.security_deposit_amount,
              }}
              onBooked={(created) => {
                setBookingItem(null);
                setBookingBanner(`Booking request #${created.id} created for ${bookingItem.name}.`);
              }}
            />
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-black disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-neutral-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-black disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
