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

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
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

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-8">Supplier Serial Search</h1>

                <form onSubmit={handleSearch} className="mb-8">
                    <div className="flex gap-4">
                        <input
                            type="text"
                            value={serialz}
                            onChange={(e) => setSerialz(e.target.value)}
                            placeholder="Enter serial number"
                            className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
                        >
                            <Search size={20} />
                            Search
                        </button>
                    </div>
                </form>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {error}
                    </div>
                )}

                {result && (
                    <div className="bg-white rounded-lg shadow-md p-6">
                        <h2 className="text-xl font-semibold mb-4">Result</h2>
                        <div className="space-y-3">
                            <div className="flex border-b pb-2">
                                <span className="font-medium w-40">Serial:</span>
                                <span>{result.serialz}</span>
                            </div>
                            <div className="flex border-b pb-2">
                                <span className="font-medium w-40">Item Name:</span>
                                <span>{result.item_name}</span>
                            </div>
                            <div className="flex border-b pb-2">
                                <span className="font-medium w-40">FH DD:</span>
                                <span>{result.fh_dd}</span>
                            </div>
                            <div className="flex border-b pb-2">
                                <span className="font-medium w-40">Product Name:</span>
                                <span>{result.product_name}</span>
                            </div>
                            <div className="flex border-b pb-2">
                                <span className="font-medium w-40">Cal Day:</span>
                                <span>{result.cal_day}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
