import React, { useEffect, useState } from 'react';
import { History, Search, RefreshCw, AlertCircle, FileSpreadsheet, Scan } from 'lucide-react';
import { api } from '../services/api';
import { formatDate } from '../utils/utils';
import toast from 'react-hot-toast';

export default function HistoryPage() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const data = await api.getHistory();
            if (Array.isArray(data)) {
                setHistory(data);
            } else {
                setHistory([]);
            }
        } catch (error) {
            toast.error("Failed to fetch history");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const filteredHistory = history.filter(item =>
        (item.Barcode?.toString().toLowerCase().includes(search.toLowerCase())) ||
        (item['Product Name']?.toString().toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <History className="w-8 h-8 text-primary-600" />
                    <h1 className="text-2xl font-bold">Scan History</h1>
                </div>

                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by barcode or product..."
                        className="input-field pl-10"
                    />
                </div>

                <button onClick={fetchHistory} className="btn-secondary md:w-auto w-full">
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            <div className="glass-card rounded-3xl overflow-hidden border-none shadow-2xl">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/50 backdrop-blur-sm border-b border-slate-100">
                            <th className="px-6 py-5 font-bold text-slate-500 text-xs uppercase tracking-wider">Barcode</th>
                            <th className="px-6 py-5 font-bold text-slate-500 text-xs uppercase tracking-wider">Product Info</th>
                            <th className="px-6 py-5 font-bold text-slate-500 text-xs uppercase tracking-wider">Location</th>
                            <th className="px-6 py-5 font-bold text-slate-500 text-xs uppercase tracking-wider">Scan Time</th>
                            <th className="px-6 py-5 font-bold text-slate-500 text-xs uppercase tracking-wider">Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            [...Array(5)].map((_, i) => (
                                <tr key={i} className="border-b border-slate-50">
                                    <td colSpan="5" className="px-6 py-4">
                                        <div className="h-4 bg-slate-100 rounded animate-pulse w-full"></div>
                                    </td>
                                </tr>
                            ))
                        ) : filteredHistory.length > 0 ? (
                            filteredHistory.map((item, idx) => (
                                <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4 font-mono text-xs">{item.Barcode}</td>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-900">{item['Product Name'] || 'N/A'}</div>
                                        <div className="text-xs text-slate-500">{item.Brand} • {item.Category}</div>
                                    </td>
                                    <td className="px-6 py-4 text-sm">{item['Warehouse Location'] || '-'}</td>
                                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                        {formatDate(item['Date & Time'])}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">
                                        {item.Notes || '-'}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5" className="px-6 py-20 text-center">
                                    <div className="flex flex-col items-center gap-4">
                                        <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mb-2">
                                            <FileSpreadsheet className="w-10 h-10 text-primary-300" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900">No scans found</h3>
                                            <p className="text-slate-500 max-w-xs mx-auto text-sm mt-1">Your transaction history will appear here once you start scanning items.</p>
                                        </div>
                                        <button
                                            onClick={() => window.location.href = '/'}
                                            className="btn-primary !py-2 !px-6 text-sm mt-2"
                                        >
                                            <Scan className="w-4 h-4" />
                                            Start Scanning
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
