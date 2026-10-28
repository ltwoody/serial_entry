'use client';

'use client';

import { useState, useCallback } from 'react';
import * as xlsx from 'xlsx';
import { Upload, FileText, CheckCircle, AlertCircle, X, Download } from 'lucide-react';

const ACCEPTED = '.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';

const EXPECTED_COLUMNS = [
  'serial_number', 'replace_serial', 'received_date', 'supplier', 'date_receipt',
  'brand_name', 'product_code', 'product_name', 'job_no', 'condition',
  'remark', 'count_round', 'replace_code', 'replace_product',
];

interface PreviewRow {
  [key: string]: string | number | null;
}

interface ImportResult {
  message: string;
  inserted: number;
  skipped: number;
  skippedSerials: string[];
}

export default function ImportJobsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [totalRows, setTotalRows] = useState(0);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');

  const parsePreview = useCallback(async (f: File) => {
    setResult(null);
    setError('');
    const arrayBuffer = await f.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let rows: PreviewRow[] = [];
    if (f.name.toLowerCase().endsWith('.csv')) {
      const text = new TextDecoder().decode(buffer);
      const lines = text.split('\n').filter((l) => l.trim());
      if (lines.length < 2) return;
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      setPreviewHeaders(headers);
      setTotalRows(lines.length - 1);
      rows = lines.slice(1, 6).map((line) => {
        const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        const obj: PreviewRow = {};
        headers.forEach((h, i) => { obj[h] = vals[i] ?? ''; });
        return obj;
      });
    } else {
      const workbook = xlsx.read(buffer, { type: 'buffer', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const allRows = xlsx.utils.sheet_to_json<PreviewRow>(sheet, { defval: null });
      setTotalRows(allRows.length);
      setPreviewHeaders(allRows.length > 0 ? Object.keys(allRows[0]) : []);
      rows = allRows.slice(0, 5);
    }
    setPreview(rows);
  }, []);

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) return;
      setFile(f);
      parsePreview(f);
    },
    [parsePreview]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  };

  const clearFile = () => {
    setFile(null);
    setPreview([]);
    setPreviewHeaders([]);
    setTotalRows(0);
    setResult(null);
    setError('');
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/import-jobs', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Import failed');
      } else {
        setResult(data);
        clearFile();
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const missingRequired = file && previewHeaders.length > 0
    && !previewHeaders.map((h) => h.toLowerCase()).includes('serial_number');

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-5">

        {/* Header */}
        <div className="text-center">
          <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight mb-1">Import Jobs</h1>
          <p className="text-[14px] text-gray-500 mb-4">Bulk upload serial job records from a CSV or Excel file</p>
          <a
            href="/api/template-import-jobs"
            download
            className="inline-flex items-center gap-1.5 text-[13px] text-[#0071e3] hover:underline font-medium"
          >
            <Download size={14} />
            Download template (.xlsx)
          </a>
        </div>

        {/* Column reference card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-5">
          <h2 className="text-[13px] font-medium text-gray-500 uppercase tracking-wide mb-3">
            Supported Columns
          </h2>
          <div className="flex flex-wrap gap-2">
            {EXPECTED_COLUMNS.map((col) => (
              <span
                key={col}
                className={`text-[12px] px-2.5 py-1 rounded-full font-mono ${
                  col === 'serial_number'
                    ? 'bg-blue-100 text-blue-700 font-semibold'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {col}
                {col === 'serial_number' && <span className="ml-1 text-blue-500">*</span>}
              </span>
            ))}
          </div>
          <p className="text-[12px] text-gray-400 mt-3">
            <span className="text-blue-600 font-medium">serial_number</span> is required. All other columns are optional.
            Rows with duplicate serial numbers already in the database will be skipped.
          </p>
        </div>

        {/* Drop zone */}
        {!file ? (
          <div
            className={`bg-white rounded-2xl shadow-sm border-2 border-dashed transition-colors ${
              dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <label className="flex flex-col items-center justify-center py-14 cursor-pointer">
              <Upload className="w-10 h-10 text-gray-300 mb-3" strokeWidth={1.5} />
              <p className="text-[15px] font-medium text-gray-700">Click to select or drag file here</p>
              <p className="text-[13px] text-gray-400 mt-1">Accepts .csv, .xlsx, .xls</p>
              <input
                type="file"
                accept={ACCEPTED}
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        ) : (
          /* File selected — show preview */
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden">

            {/* File info bar */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <FileText className="text-gray-400" size={18} />
                <div>
                  <p className="text-[14px] font-medium text-gray-800">{file.name}</p>
                  <p className="text-[12px] text-gray-400">{totalRows} rows · {(file.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button onClick={clearFile} className="text-gray-400 hover:text-gray-600 transition-colors p-1">
                <X size={16} />
              </button>
            </div>

            {/* Column match warning */}
            {missingRequired && (
              <div className="mx-5 mt-4 flex items-start gap-2 text-[13px] text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                Column <code className="font-mono mx-1">serial_number</code> not found in file. Import will fail.
              </div>
            )}

            {/* Preview table */}
            {preview.length > 0 && (
              <div className="overflow-x-auto">
                <p className="text-[12px] text-gray-400 px-5 pt-4 pb-2">
                  Preview — first {preview.length} of {totalRows} rows
                </p>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-gray-100">
                      {previewHeaders.map((h) => (
                        <th key={h} className="text-left px-4 py-2 text-[11px] font-medium text-gray-400 uppercase tracking-wide whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {preview.map((row, i) => (
                      <tr key={i} className="hover:bg-[#f5f5f7]">
                        {previewHeaders.map((h) => (
                          <td key={h} className="px-4 py-2.5 text-gray-600 whitespace-nowrap max-w-[160px] truncate">
                            {row[h] !== null && row[h] !== undefined ? String(row[h]) : ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Action buttons */}
            <div className="px-5 py-5 border-t border-gray-100 flex gap-3">
              <button
                onClick={handleImport}
                disabled={loading || !!missingRequired}
                className="flex-1 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium py-2.5 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? 'Importing…' : `Import ${totalRows} rows`}
              </button>
              <button
                onClick={clearFile}
                disabled={loading}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-[14px] text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="bg-white rounded-2xl shadow-sm border border-red-200 px-5 py-4 flex items-start gap-3">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={16} />
            <p className="text-[13px] text-red-600">{error}</p>
          </div>
        )}

        {/* Success result */}
        {result && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="text-green-500" size={18} />
              <h2 className="text-[15px] font-semibold text-gray-800">Import Complete</h2>
            </div>
            <div className="flex gap-6">
              <div className="text-center">
                <p className="text-[28px] font-semibold text-green-600">{result.inserted}</p>
                <p className="text-[12px] text-gray-400 mt-0.5">Inserted</p>
              </div>
              <div className="text-center">
                <p className="text-[28px] font-semibold text-amber-500">{result.skipped}</p>
                <p className="text-[12px] text-gray-400 mt-0.5">Skipped</p>
              </div>
            </div>
            {result.skippedSerials?.length > 0 && (
              <div className="mt-5">
                <p className="text-[12px] font-medium text-gray-500 mb-2">Skipped serial numbers (already exist):</p>
                <div className="bg-[#f5f5f7] rounded-xl px-4 py-3 max-h-40 overflow-y-auto">
                  {result.skippedSerials.map((s) => (
                    <p key={s} className="text-[12px] font-mono text-gray-500">{s}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
