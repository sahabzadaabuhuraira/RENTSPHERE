import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { ASSET_BASE_URL } from '../api/client';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});

    api.get('/equipment', { params: { limit: 3, sort: 'newest' } })
      .then((res) => setFeatured(res.data.equipment || []))
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/catalog?search=${encodeURIComponent(searchQuery.trim())}` : '/catalog');
  };

  return (
    <div className="w-full bg-white text-black">
      {/* Hero Section */}
      <section className="w-full bg-slate-950 text-white py-20 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="inline-block px-3 py-1 rounded-full bg-[#0d9488]/20 text-teal-300 text-xs font-bold uppercase tracking-wider border border-[#0d9488]/40">
              RentSphere Equipment Marketplace
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight text-white">
              Rent Professional Equipment Without the Ownership Cost
            </h1>
            <p className="text-slate-300 text-base lg:text-lg max-w-xl">
              Browse verified, serial-numbered power tools, generators, cinema cameras, lifting gear & more. Transparent daily rates and instant availability.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-lg">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search drills, generators, cameras..."
                className="flex-1 px-4 py-3 rounded-xl bg-white text-black placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#0d9488] hover:bg-teal-700 text-white font-bold text-sm transition shrink-0"
              >
                Search Gear
              </button>
            </form>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/catalog"
                className="px-6 py-3 rounded-xl bg-white text-black font-bold text-sm hover:bg-slate-100 transition"
              >
                Browse Full Catalog
              </Link>
              <Link
                to="/register"
                className="px-6 py-3 rounded-xl border border-slate-600 text-white font-semibold text-sm hover:border-[#0d9488] transition"
              >
                Create Account
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <p className="text-3xl font-extrabold text-[#0d9488]">100%</p>
              <p className="text-sm font-semibold text-white mt-1">Serial-Tracked Units</p>
              <p className="text-xs text-slate-400 mt-1">Every physical item is inspected and QR-tagged.</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <p className="text-3xl font-extrabold text-[#0d9488]">4+</p>
              <p className="text-sm font-semibold text-white mt-1">Equipment Categories</p>
              <p className="text-xs text-slate-400 mt-1">Tools, power, production, construction gear & more   .</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 col-span-2">
              <p className="text-lg font-bold text-white">Flexible Daily Rentals</p>
              <p className="text-sm text-slate-400 mt-1">
                Book only the days you need with clear security deposits and upfront pricing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl lg:text-3xl font-extrabold text-black">Browse by Category</h2>
            <p className="text-sm text-slate-600 mt-1">Pick a category to explore available units.</p>
          </div>
          <Link to="/catalog" className="text-sm font-bold text-[#0d9488] hover:underline">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/catalog?category_id=${cat.id}`}
              className="group p-6 rounded-2xl border border-slate-200 bg-slate-50 hover:border-[#0d9488] hover:bg-white transition shadow-xs"
            >
              <h3 className="text-lg font-bold text-black group-hover:text-[#0d9488] transition">
                {cat.name}
              </h3>
              <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                {cat.description || 'Explore verified equipment in this category.'}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Equipment Section */}
      <section className="w-full bg-slate-50 border-y border-slate-200 py-16 px-6 lg:px-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-2xl lg:text-3xl font-extrabold text-black">Featured Equipment</h2>
              <p className="text-sm text-slate-600 mt-1">Popular items ready for immediate rental.</p>
            </div>
            <Link to="/catalog" className="text-sm font-bold text-[#0d9488] hover:underline">
              See Full Catalog →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featured.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="h-48 bg-slate-100 flex items-center justify-center overflow-hidden">
                    {item.primary_image ? (
                      <img
                        src={`${ASSET_BASE_URL}${item.primary_image}`}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">No Photo Uploaded</span>
                    )}
                  </div>
                  <div className="p-5">
                    <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0d9488] border border-teal-200">
                      {item.category_name}
                    </span>
                    <h3 className="text-lg font-extrabold text-black mt-2">{item.name}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {[item.brand, item.model].filter(Boolean).join(' • ') || 'Standard Model'}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-base font-extrabold text-black">
                      PKR {Number(item.base_daily_rate).toLocaleString()}
                      <span className="text-xs font-medium text-slate-600"> / day</span>
                    </p>
                    <p className="text-xs text-slate-600">
                      {item.available_units} available
                    </p>
                  </div>
                  <Link
                    to={`/equipment/${item.id}`}
                    className="px-4 py-2 rounded-lg bg-[#0d9488] hover:bg-teal-700 text-white text-xs font-bold transition"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-6xl mx-auto px-6 lg:px-10 py-16">
        <h2 className="text-2xl lg:text-3xl font-extrabold text-black text-center mb-10">
          How RentSphere Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 bg-white">
            <span className="text-2xl font-extrabold text-[#0d9488]">01</span>
            <h3 className="text-lg font-bold text-black mt-2">Browse &amp; Select</h3>
            <p className="text-sm text-slate-600 mt-1">
              Filter by category, compare daily rates, and check live unit availability.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 bg-white">
            <span className="text-2xl font-extrabold text-[#0d9488]">02</span>
            <h3 className="text-lg font-bold text-black mt-2">Reserve Your Unit</h3>
            <p className="text-sm text-slate-600 mt-1">
              Pick the specific equipment unit and schedule your rental dates with clear pricing.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 bg-white">
            <span className="text-2xl font-extrabold text-[#0d9488]">03</span>
            <h3 className="text-lg font-bold text-black mt-2">Pick Up &amp; Return</h3>
            <p className="text-sm text-slate-600 mt-1">
              Fast QR-tracked check-out and check-in with condition checklists.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full bg-slate-950 text-slate-400 py-8 px-6 lg:px-10 text-center text-sm">
        <p className="text-white font-bold">RentSphere - Created & Managed By Sahabzada AbuHuraira</p>
        <p className="mt-1 text-xs">Smart Equipment Rental &amp; Inventory Management Platform</p>
      </footer>
    </div>
  );
}
