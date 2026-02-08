import React, { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Scan, Save, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { playBeep, formatDate } from '../utils/utils';
import { api } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export default function ScannerPage() {
    const [scanResult, setScanResult] = useState('');
    const [isScanning, setIsScanning] = useState(true);
    const [formData, setFormData] = useState({
        Barcode: '',
        'Product Name': '',
        Category: '',
        Brand: '',
        Quantity: '1',
        Price: '',
        'Warehouse Location': '',
        'Date & Time': '',
        Notes: ''
    });
    const [status, setStatus] = useState('Scanning'); // 'Scanning', 'Detected', 'Saving', 'Saved'
    const [isLookupLoading, setIsLookupLoading] = useState(false);
    const [showFlash, setShowFlash] = useState(false);
    const lastScanTime = useRef(0);
    const scannerRef = useRef(null);
    const scannerStarted = useRef(false);

    useEffect(() => {
        const initScanner = () => {
            const readerElement = document.getElementById("reader");
            if (!readerElement || scannerStarted.current) return;

            const scanner = new Html5QrcodeScanner("reader", {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                showTorchButtonIfSupported: true
            });

            scanner.render(onScanSuccess, onScanFailure);
            scannerRef.current = scanner;
            scannerStarted.current = true;
        };

        // Small delay to ensure DOM is ready and stable
        const timer = setTimeout(initScanner, 150);

        return () => {
            clearTimeout(timer);
            if (scannerRef.current) {
                scannerRef.current.clear()
                    .then(() => {
                        scannerStarted.current = false;
                        scannerRef.current = null;
                    })
                    .catch(error => {
                        console.warn("Scanner clear failed:", error);
                        scannerStarted.current = false;
                        scannerRef.current = null;
                        const reader = document.getElementById("reader");
                        if (reader) reader.innerHTML = "";
                    });
            }
        };
    }, []);

    const resetScanner = async () => {
        if (scannerRef.current) {
            try {
                await scannerRef.current.clear();
            } catch (e) {
                console.warn(e);
            }
        }
        scannerStarted.current = false;
        scannerRef.current = null;
        const reader = document.getElementById("reader");
        if (reader) reader.innerHTML = "";

        // Re-initialize after a short skip
        setTimeout(() => {
            const scanner = new Html5QrcodeScanner("reader", {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0
            });
            scanner.render(onScanSuccess, onScanFailure);
            scannerRef.current = scanner;
            scannerStarted.current = true;
            toast.success("Scanner reset");
        }, 300);
    };

    async function onScanSuccess(decodedText) {
        const now = Date.now();

        // Duplicate prevention (3 seconds)
        if (decodedText === scanResult && now - lastScanTime.current < 3000) {
            return;
        }

        // Cooldown (1 second)
        if (now - lastScanTime.current < 1000) {
            return;
        }

        lastScanTime.current = now;
        setScanResult(decodedText);
        playBeep();

        // Trigger Flash
        setShowFlash(true);
        setTimeout(() => setShowFlash(false), 200);

        setStatus('Detected');

        setFormData(prev => ({
            ...prev,
            Barcode: decodedText,
            'Date & Time': new Date().toISOString()
        }));

        handleLookup(decodedText);

        // Stop scanning for 1 second logic is implicitly handled by the UI/State 
        // and the manual "Resume" or just the 1s cooldown check above.
    }

    function onScanFailure(error) {
        // Quietly ignore typical scanning failures
    }

    const handleLookup = async (barcode) => {
        setIsLookupLoading(true);
        try {
            const result = await api.lookupBarcode(barcode);
            if (result.found) {
                setFormData(prev => ({
                    ...prev,
                    'Product Name': result['Product Name'] || '',
                    Category: result['Category'] || '',
                    Brand: result['Brand'] || '',
                    Price: result['Price'] || '',
                    'Warehouse Location': result['Warehouse Location'] || '',
                }));
                toast.success("Product found!");
            } else {
                // Show specific error from backend if available
                toast.error(result.error || "Barcode not found");
            }
        } catch (error) {
            toast.error("Lookup failed");
        } finally {
            setIsLookupLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!formData.Barcode) {
            toast.error("Please scan a barcode first");
            return;
        }

        setStatus('Saving');
        try {
            await api.saveScan(formData);
            setStatus('Saved');
            toast.success("Saved Successfully");

            // Reset form after saving
            setTimeout(() => {
                setFormData({
                    Barcode: '',
                    'Product Name': '',
                    Category: '',
                    Brand: '',
                    Quantity: '1',
                    Price: '',
                    'Warehouse Location': '',
                    'Date & Time': '',
                    Notes: ''
                });
                setScanResult('');
                setStatus('Scanning');
            }, 2000);
        } catch (error) {
            setStatus('Detected');
            toast.error("Error saving to sheet");
        }
    };

    const handleManualInput = (e) => {
        const barcode = e.target.value;
        setFormData(prev => ({ ...prev, Barcode: barcode }));
        if (barcode.length >= 8) { // Auto lookup for manual input too
            handleLookup(barcode);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-10">
            {/* Scanner Section */}
            <div className="space-y-6">
                <div className="glass-card rounded-3xl overflow-hidden">
                    <div className="p-5 bg-slate-900/90 backdrop-blur-md flex items-center justify-between text-white">
                        <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${status === 'Scanning' ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`} />
                            <div>
                                <h3 className="font-bold text-lg leading-tight">Barcode Scanner</h3>
                                <p className="text-xs text-slate-400">{status === 'Scanning' ? 'Ready to scan...' : 'Code detected'}</p>
                            </div>
                        </div>
                        {status !== 'Scanning' ? (
                            <motion.button
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setStatus('Scanning')}
                                className="btn-secondary !py-1.5 !px-3 !text-xs !rounded-lg !bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
                            >
                                <RefreshCw className="w-3 h-3" />
                                Resume
                            </motion.button>
                        ) : (
                            <button
                                onClick={resetScanner}
                                className="text-white/40 hover:text-white transition-colors p-1"
                                title="Reset Camera"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    <div className="relative">
                        <div id="reader" className="w-full aspect-square md:aspect-video object-cover bg-black"></div>
                        <AnimatePresence>
                            {showFlash && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 bg-white z-10 pointer-events-none"
                                />
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                <div className="glass-card rounded-3xl p-6">
                    <label className="block text-sm font-bold text-slate-700 mb-2 font-display">Manual Entry</label>
                    <div className="flex gap-3">
                        <input
                            type="text"
                            value={formData.Barcode}
                            onChange={handleManualInput}
                            placeholder="Type barcode..."
                            className="input-field"
                        />
                        <button
                            onClick={() => handleLookup(formData.Barcode)}
                            disabled={isLookupLoading}
                            className="btn-secondary whitespace-nowrap px-6"
                        >
                            {isLookupLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Lookup"}
                        </button>
                    </div>
                </div>
            </div>
            {/* Form Section */}
            <div className="glass-card rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-6">
                    <Scan className="w-6 h-6 text-primary-600" />
                    <h2 className="text-xl font-bold">Product Details</h2>
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                            <label className="label">Barcode</label>
                            <input readOnly value={formData.Barcode} className="input-field bg-slate-50 cursor-not-allowed" />
                        </div>

                        <div className="md:col-span-2">
                            <label className="label">Product Name</label>
                            <input
                                type="text"
                                value={formData['Product Name']}
                                onChange={(e) => setFormData(p => ({ ...p, 'Product Name': e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label className="label">Category</label>
                            <input
                                type="text"
                                value={formData.Category}
                                onChange={(e) => setFormData(p => ({ ...p, Category: e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label className="label">Brand</label>
                            <input
                                type="text"
                                value={formData.Brand}
                                onChange={(e) => setFormData(p => ({ ...p, Brand: e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label className="label">Quantity</label>
                            <input
                                type="number"
                                value={formData.Quantity}
                                onChange={(e) => setFormData(p => ({ ...p, Quantity: e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label className="label">Price</label>
                            <input
                                type="text"
                                value={formData.Price}
                                onChange={(e) => setFormData(p => ({ ...p, Price: e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="label">Warehouse Location</label>
                            <input
                                type="text"
                                value={formData['Warehouse Location']}
                                onChange={(e) => setFormData(p => ({ ...p, 'Warehouse Location': e.target.value }))}
                                className="input-field"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="label">Notes</label>
                            <textarea
                                rows="3"
                                value={formData.Notes}
                                onChange={(e) => setFormData(p => ({ ...p, Notes: e.target.value }))}
                                className="input-field"
                            />
                        </div>
                    </div>

                    <div className="pt-4">
                        <button
                            type="submit"
                            disabled={status === 'Saving' || !formData.Barcode}
                            className={`btn-primary w-full h-12 text-lg ${status === 'Saving' ? 'opacity-70' : ''}`}
                        >
                            {status === 'Saving' ? (
                                <>
                                    <RefreshCw className="w-5 h-5 animate-spin" />
                                    Saving to Sheets...
                                </>
                            ) : status === 'Saved' ? (
                                <>
                                    <CheckCircle className="w-5 h-5" />
                                    Saved Successfully!
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Save Scan
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
