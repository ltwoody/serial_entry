'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const fields = [
  { name: 'serial_number', label: 'Serial Number', type: 'text' },
  { name: 'date_receipt', label: 'Date Receipt', type: 'date' },
  { name: 'supplier', label: 'Supplier Name', type: 'text' },
  { name: 'received_date', label: 'Received Date', type: 'date' },
  { name: 'product_code', label: 'Product Code', type: 'text' },
  { name: 'product_name', label: 'Product Name', type: 'text' },
  { name: 'brand_name', label: 'Brand', type: 'text' },
  { name: 'job_no', label: 'Job No', type: 'text' },
  { name: 'condition', label: 'Condition', type: 'text' },
  { name: 'remark', label: 'Remark', type: 'text' },
  { name: 'count_round', label: 'Round', type: 'number' },
];

const inputClass =
  'w-full px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400';
const labelClass = 'block text-[13px] font-medium text-gray-600 mb-1.5';

export default function CreateJob() {
  const router = useRouter();
  const [form, setForm] = useState(
    fields.reduce((acc, f) => ({ ...acc, [f.name]: '' }), {} as Record<string, string>)
  );
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [kolWarning, setKolWarning] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/create-job', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Something went wrong');
      } else {
        setSuccess('Job created successfully.');
        setForm(fields.reduce((acc, f) => ({ ...acc, [f.name]: '' }), {} as Record<string, string>));
        setTimeout(() => router.push('/job-report'), 1200);
      }
    } catch (err) {
      setError('Network or server error: ' + err);
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = async (name: string, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));

    if (name === 'product_code' && value.trim().length > 0) {
      try {
        const res = await fetch('/api/get-product', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_code: value }),
        });
        if (res.ok) {
          const data = await res.json();
          setForm((prev) => ({ ...prev, brand_name: data.brand_name, product_name: data.product_name }));
        } else {
          setForm((prev) => ({ ...prev, brand_name: '', product_name: '' }));
        }
      } catch {/* silent */}
    }

    if (name === 'serial_number' && value.trim().length > 0) {
      try {
        const res = await fetch('/api/checking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ SerialNo: value }),
        });
        const data = await res.json();
        if (data.isKol) { setKolWarning(true); return; }
      } catch {/* silent */}

      try {
        const res = await fetch('/api/get-product', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ serial_number: value }),
        });
        const data = await res.json();
        if (res.ok) {
          setForm((prev) => ({ ...prev, count_round: data.count_round ?? '' }));
        } else {
          if (data.message) setError(data.message);
          setForm((prev) => ({ ...prev, count_round: '' }));
        }
      } catch {/* silent */}
    }
  };

  return (
    <>
      <div className="min-h-screen bg-[#f5f5f7] px-4 py-12">
        <div className="max-w-3xl mx-auto">

          <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight text-center mb-1">
            Add Job
          </h1>
          <p className="text-[14px] text-gray-500 text-center mb-8">
            Create a new serial job record
          </p>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-8">
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {fields.map(({ name, label, type }) => (
                  <div key={name}>
                    <label htmlFor={name} className={labelClass}>{label}</label>
                    <input
                      id={name}
                      type={type}
                      value={form[name]}
                      onChange={(e) => handleFieldChange(name, e.target.value)}
                      className={inputClass}
                      placeholder={`Enter ${label.toLowerCase()}`}
                    />
                  </div>
                ))}
              </div>

              {error && (
                <div className="mt-5 py-3 px-4 rounded-xl bg-red-50 border border-red-200 text-[13px] text-red-600 text-center">
                  {error}
                </div>
              )}
              {success && (
                <div className="mt-5 py-3 px-4 rounded-xl bg-green-50 border border-green-200 text-[13px] text-green-700 text-center">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-[15px] font-medium py-3 rounded-xl transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving…' : 'Submit Job'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* KOL Modal */}
      {kolWarning && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl px-8 py-10 max-w-xs w-full text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-[17px] font-semibold text-gray-900 mb-2">KOL Serial Detected</h2>
            <p className="text-[13px] text-gray-500 mb-6">This is a KOL Serial and should not be claimed.</p>
            <button
              onClick={() => {
                setKolWarning(false);
                setForm((prev) => ({ ...prev, serial_number: '' }));
              }}
              className="bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium px-8 py-2.5 rounded-xl transition-colors"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
}
