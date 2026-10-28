'use client';

import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

type Product = {
  product_code: string;
  brand_name: string;
  product_name: string;
};

const RECORDS_PER_PAGE = 10;

export default function ProductSearchPage() {
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredQuery, setFilteredQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a search term.');
      setProducts([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/product-search?query=${encodeURIComponent(query.trim())}`);
      if (!res.ok) throw new Error('Failed to fetch products');
      const data = await res.json();
      setProducts(data.products);
      setFilteredQuery('');
      setCurrentPage(1);
    } catch (err) {
      setError((err as Error).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const filteredProducts = useMemo(() => {
    if (!filteredQuery.trim()) return products;
    const lower = filteredQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.product_code.toLowerCase().includes(lower) ||
        p.brand_name.toLowerCase().includes(lower) ||
        p.product_name.toLowerCase().includes(lower)
    );
  }, [filteredQuery, products]);

  const totalPages = Math.ceil(filteredProducts.length / RECORDS_PER_PAGE);
  const currentData = useMemo(() => {
    const start = (currentPage - 1) * RECORDS_PER_PAGE;
    return filteredProducts.slice(start, start + RECORDS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-12">
      <div className="max-w-3xl mx-auto">

        <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight text-center mb-1">
          Product Search
        </h1>
        <p className="text-[14px] text-gray-500 text-center mb-8">
          Find products by code, name, or brand
        </p>

        {/* Search bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-5 py-5 mb-5">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search by product code, name or brand"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="flex items-center gap-2 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
            >
              <Search size={15} />
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>

          {error && (
            <p className="mt-3 text-[13px] text-red-500">{error}</p>
          )}
        </div>

        {/* Results */}
        {products.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden">

            {/* Quick filter */}
            <div className="px-5 pt-4 pb-3 border-b border-gray-100">
              <input
                type="text"
                placeholder="Filter results…"
                value={filteredQuery}
                onChange={(e) => { setFilteredQuery(e.target.value); setCurrentPage(1); }}
                className="w-full px-3.5 py-2 text-[13px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
              />
            </div>

            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-[12px] uppercase tracking-wide">Code</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-[12px] uppercase tracking-wide">Brand</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-[12px] uppercase tracking-wide">Product Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {currentData.map(({ product_code, brand_name, product_name }) => (
                  <tr key={product_code} className="hover:bg-[#f5f5f7] transition-colors">
                    <td className="px-5 py-3 text-gray-900 font-medium">{product_code}</td>
                    <td className="px-5 py-3 text-gray-600">{brand_name}</td>
                    <td className="px-5 py-3 text-gray-600">{product_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="text-[13px] text-[#0071e3] hover:underline disabled:text-gray-300 disabled:no-underline"
                >
                  Previous
                </button>
                <span className="text-[12px] text-gray-400">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="text-[13px] text-[#0071e3] hover:underline disabled:text-gray-300 disabled:no-underline"
                >
                  Next
                </button>
              </div>
            )}

            {currentData.length === 0 && (
              <p className="text-center py-8 text-[13px] text-gray-400">No products match the filter.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
