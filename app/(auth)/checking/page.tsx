'use client';

import { useState } from 'react';

export default function CheckingPage() {
  const [serial_no, setSerialNo] = useState('');
  const [message, setMessage] = useState('');
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCheck = async () => {
    if (!serial_no.trim()) {
      setMessage('Please enter a serial number.');
      setIsValid(false);
      return;
    }
    setLoading(true);
    setMessage('');
    setIsValid(null);
    try {
      const res = await fetch('/api/checking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ SerialNo: serial_no.trim() }),
      });
      const data = await res.json();
      setMessage(data.message);
      setIsValid(res.ok);
    } catch (error) {
      setMessage('Error checking serial number: ' + error);
      setIsValid(false);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleCheck();
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">

        <h1 className="text-[28px] font-semibold text-gray-900 text-center mb-1 tracking-tight">
          Serial Check
        </h1>
        <p className="text-[14px] text-gray-500 text-center mb-8">
          Verify a serial number in the system
        </p>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 px-6 py-8 space-y-4">
          <input
            type="text"
            placeholder="Enter serial number"
            value={serial_no}
            onChange={(e) => setSerialNo(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="w-full px-3.5 py-2.5 text-[14px] bg-[#f5f5f7] border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition placeholder-gray-400"
          />

          <button
            onClick={handleCheck}
            disabled={loading}
            className="w-full bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#006bda] text-white text-[15px] font-medium py-2.5 rounded-xl transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Checking…' : 'Check'}
          </button>

          {message && (
            <div
              className={`mt-1 text-[14px] text-center font-medium py-3 px-4 rounded-xl ${
                isValid
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-600 border border-red-200'
              }`}
            >
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
