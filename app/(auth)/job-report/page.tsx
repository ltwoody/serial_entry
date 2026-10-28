'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Pencil, Trash2, FileDown } from 'lucide-react';

const RECORDS_PER_PAGE = 10;

interface JobRecord {
  u_id: string;
  serial_number: string;
  received_date: Date;
  supplier: string;
  date_receipt: Date;
  product_code: string;
  brand_name: string;
  job_no: string;
  product_name: string;
  replace_serial: string;
  count_round: number;
  rowuid: string;
}

interface JobFilters {
  u_id: string; serial_number: string; received_date: string;
  received_date_from: string; received_date_to: string;
  supplier: string; date_receipt: string; product_code: string;
  brand_name: string; job_no: string; product_name: string;
  replace_serial: string; count_round: string; rowuid: string;
}

const EMPTY_FILTERS: JobFilters = {
  u_id: '', serial_number: '', received_date: '', received_date_from: '', received_date_to: '',
  supplier: '', date_receipt: '', product_code: '', brand_name: '', job_no: '',
  product_name: '', replace_serial: '', count_round: '', rowuid: '',
};

const inputClass =
  'w-full px-3.5 py-2 text-[13px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400';
const labelClass = 'block text-[12px] font-medium text-gray-500 mb-1';

export default function JobReport() {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<JobRecord[]>([]);
  const [filters, setFilters] = useState<JobFilters>(EMPTY_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasQueried, setHasQueried] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/me')
      .then((r) => r.json())
      .then((d) => setRole(d.role))
      .catch(() => setRole(null))
      .finally(() => setLoading(false));
  }, []);

  const buildQuery = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k.toLowerCase(), v); });
    return params.toString();
  };

  const fetchData = async () => {
    try {
      const query = buildQuery();
      const res = await fetch(`/api/jobs${query ? `?${query}` : ''}`);
      if (!res.ok) throw new Error(await res.text());
      const data: JobRecord[] = await res.json();
      setRecords(data.map((r) => ({
        ...r,
        received_date: r.received_date ? new Date(r.received_date) : r.received_date,
        date_receipt: r.date_receipt ? new Date(r.date_receipt) : r.date_receipt,
      })));
      setCurrentPage(1);
      setHasQueried(true);
      setSearchTerm('');
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (rowuid: string) => {
    if (!confirm('Delete this record?')) return;
    try {
      const res = await fetch(`/api/delete-job/${rowuid}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      fetchData();
    } catch (err) { alert('Failed to delete: ' + err); }
  };

  const handleExport = async () => {
    try {
      const query = buildQuery();
      const res = await fetch(`/api/export-jobs${query ? `?${query}` : ''}`);
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'job_report.xlsx';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (err) { alert('Export failed: ' + err); }
  };

  const filteredRecords = records.filter((rec) => {
    if (!searchTerm) return true;
    const t = searchTerm.toLowerCase();
    return (
      rec.u_id?.toLowerCase().includes(t) ||
      rec.serial_number?.toLowerCase().includes(t) ||
      rec.supplier?.toLowerCase().includes(t) ||
      rec.product_code?.toString().toLowerCase().includes(t) ||
      rec.brand_name?.toString().toLowerCase().includes(t) ||
      rec.job_no?.toLowerCase().includes(t) ||
      rec.product_name?.toLowerCase().includes(t) ||
      rec.replace_serial?.toLowerCase().includes(t) ||
      (rec.received_date instanceof Date ? rec.received_date.toLocaleDateString('en-CA').includes(t) : false) ||
      (rec.date_receipt instanceof Date ? rec.date_receipt.toLocaleDateString('en-CA').includes(t) : false)
    );
  });

  const totalPages = Math.ceil(filteredRecords.length / RECORDS_PER_PAGE);
  const currentRecords = filteredRecords.slice(
    (currentPage - 1) * RECORDS_PER_PAGE,
    currentPage * RECORDS_PER_PAGE
  );

  if (loading) return (
    <div className="min-h-screen bg-[#f5f5f7] flex items-center justify-center">
      <p className="text-[14px] text-gray-400">Loading…</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-10">
      <div className="max-w-[1100px] mx-auto space-y-5">

        {/* Header */}
        <div>
          <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight">Job Report</h1>
          <p className="text-[14px] text-gray-500 mt-0.5">Search and review serial job records</p>
        </div>

        {/* Filter bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={labelClass}>Job No</label>
              <input className={inputClass} name="job_no" placeholder="Job No." value={filters.job_no}
                onChange={(e) => setFilters((p) => ({ ...p, job_no: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass}>Serial Number</label>
              <input className={inputClass} name="serial_number" placeholder="Serial" value={filters.serial_number}
                onChange={(e) => setFilters((p) => ({ ...p, serial_number: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass}>Supplier</label>
              <input className={inputClass} name="supplier" placeholder="Supplier" value={filters.supplier}
                onChange={(e) => setFilters((p) => ({ ...p, supplier: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass}>Received From</label>
              <input className={inputClass} type="date" name="received_date_from" value={filters.received_date_from}
                onChange={(e) => setFilters((p) => ({ ...p, received_date_from: e.target.value }))} />
            </div>
            <div>
              <label className={labelClass}>Received To</label>
              <input className={inputClass} type="date" name="received_date_to" value={filters.received_date_to}
                onChange={(e) => setFilters((p) => ({ ...p, received_date_to: e.target.value }))} />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={fetchData}
              className="bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium px-5 py-2 rounded-xl transition-colors"
            >
              Search
            </button>
            <button
              onClick={() => { setFilters(EMPTY_FILTERS); setRecords([]); setHasQueried(false); setSearchTerm(''); }}
              className="text-[13px] font-medium px-5 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors"
            >
              Clear
            </button>
            {role === 'admin' && (
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 text-[13px] font-medium px-5 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors"
              >
                <FileDown size={14} />
                Export
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        {hasQueried && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden">

            {/* Search */}
            <div className="px-5 pt-4 pb-3 border-b border-gray-100">
              <input
                type="text"
                placeholder="Search within results…"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className={inputClass}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-gray-100">
                    {['Job No', 'Serial', 'Date Receipt', 'Received', 'Supplier', 'Brand', 'Code', 'Product', 'Replace', 'Round', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-[11px] font-medium text-gray-400 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {currentRecords.length > 0 ? currentRecords.map((rec, i) => (
                    <tr key={i} className="hover:bg-[#f5f5f7] transition-colors">
                      <td className="px-4 py-3 text-gray-900 font-medium">{rec.job_no}</td>
                      <td className="px-4 py-3 text-gray-700 max-w-[180px] truncate">{rec.serial_number}</td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {rec.date_receipt instanceof Date ? rec.date_receipt.toLocaleDateString('en-CA') : ''}
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {rec.received_date instanceof Date ? rec.received_date.toLocaleDateString('en-CA') : ''}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{rec.supplier}</td>
                      <td className="px-4 py-3 text-gray-600">{rec.brand_name}</td>
                      <td className="px-4 py-3 text-gray-600">{rec.product_code}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">{rec.product_name}</td>
                      <td className="px-4 py-3 text-gray-500">{rec.replace_serial}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{rec.count_round}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 text-gray-400">
                          <button onClick={() => router.push(`/detail_data/${rec.rowuid}`)}
                            className="hover:text-[#0071e3] transition-colors" title="View">
                            <Eye size={15} />
                          </button>
                          <button onClick={() => router.push(`/edit-job/${rec.rowuid}`)}
                            className="hover:text-amber-500 transition-colors" title="Edit">
                            <Pencil size={15} />
                          </button>
                          {role === 'admin' && (
                            <button onClick={() => handleDelete(rec.rowuid)}
                              className="hover:text-red-500 transition-colors" title="Delete">
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={11} className="text-center py-10 text-[13px] text-gray-400">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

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
                <span className="text-[12px] text-gray-400">Page {currentPage} of {totalPages} · {filteredRecords.length} records</span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="text-[13px] text-[#0071e3] hover:underline disabled:text-gray-300 disabled:no-underline"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {!hasQueried && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 py-16 text-center">
            <p className="text-[14px] text-gray-400">Use the filters above and press Search to load records.</p>
          </div>
        )}
      </div>
    </div>
  );
}
