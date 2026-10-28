'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';

export default function UploadProductPage() {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const handleFileChange = (f: File | null) => {
    setFile(f);
    setMessage('');
    setError('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFileChange(dropped);
  };

  const handleUpload = async () => {
    if (!file) { setError('Please select a file first.'); return; }
    setLoading(true);
    setMessage('');
    setError('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload-product', { method: 'POST', body: formData });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || 'Upload failed');
      } else {
        setMessage(`${result.message} (${result.count} rows imported)`);
        setFile(null);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-12">
      <div className="max-w-md mx-auto">

        <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight text-center mb-1">
          Product Master
        </h1>
        <p className="text-[14px] text-gray-500 text-center mb-3">
          Upload a CSV or Excel file to replace the product master table
        </p>
        <div className="text-center mb-5">
          <a
            href="/api/template-product-master"
            download
            className="inline-flex items-center gap-1.5 text-[13px] text-[#0071e3] hover:underline font-medium"
          >
            <Download size={14} />
            Download template (.xlsx)
          </a>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-8 space-y-5">

          {/* Drop zone */}
          <label
            htmlFor="file-upload"
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed cursor-pointer py-12 transition-colors ${
              dragging
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-200 bg-[#f5f5f7] hover:border-gray-300'
            }`}
          >
            {file ? (
              <div className="text-center">
                <div className="text-[32px] mb-2">📄</div>
                <p className="text-[14px] font-medium text-gray-800">{file.name}</p>
                <p className="text-[12px] text-gray-400 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div className="text-center">
                <svg className="w-10 h-10 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
                <p className="text-[14px] font-medium text-gray-600">Click to select or drag file here</p>
                <p className="text-[12px] text-gray-400 mt-1">Accepts .csv, .xlsx, .xls</p>
              </div>
            )}
            <input
              id="file-upload"
              type="file"
              accept=".csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          {/* Required columns hint */}
          <p className="text-[12px] text-gray-400 text-center">
            Required columns: <code className="font-mono text-gray-600">oid, product_code, brand_name, product_name</code>
          </p>

          {message && (
            <div className="py-3 px-4 rounded-xl bg-green-50 border border-green-200 text-[13px] text-green-700 text-center">
              {message}
            </div>
          )}
          {error && (
            <div className="py-3 px-4 rounded-xl bg-red-50 border border-red-200 text-[13px] text-red-600 text-center">
              {error}
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={loading || !file}
            className="w-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-[15px] font-medium py-2.5 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {loading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </div>
    </div>
  );
}
