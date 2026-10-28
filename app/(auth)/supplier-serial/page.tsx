'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';

export default function SupplierSerialPage() {
  const [serialz, setSerialz] = useState('');
  const [result, setResult] = useState<{
    serialz: string;
    item_name: string;
    fh_dd: string;
    product_name: string;
    cal_day: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!serialz.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/supplier-serial?serialz=${encodeURIComponent(serialz)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to fetch data');
      } else {
        setResult(data);
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const rows = result
    ? [
        { label: 'Serial', value: result.serialz },
        { label: 'Item Name', value: result.item_name },
        { label: 'FH DD', value: result.fh_dd },
        { label: 'Product Name', value: result.product_name },
        { label: 'Cal Day', value: result.cal_day },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-12">
      <div className="max-w-lg mx-auto">

        <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight text-center mb-1">
          Supplier Serial
        </h1>
        <p className="text-[14px] text-gray-500 text-center mb-8">
          Look up supplier serial information
        </p>

        {/* Search */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-6 mb-5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={serialz}
              onChange={(e) => setSerialz(e.target.value)}
              placeholder="Enter serial number"
              className="flex-1 px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60"
            >
              <Search size={15} />
              {loading ? 'Searching…' : 'Search'}
            </button>
          </form>

          {error && (
            <p className="mt-3 text-[13px] text-red-500">{error}</p>
          )}
        </div>

        {/* Result */}
        {result && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-[15px] font-semibold text-gray-800">Result</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {rows.map(({ label, value }) => (
                <div key={label} className="flex items-baseline px-6 py-3.5">
                  <span className="text-[13px] text-gray-400 w-36 flex-shrink-0">{label}</span>
                  <span className="text-[14px] text-gray-900 font-medium">{value || '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
