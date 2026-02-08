import React, { useState, useEffect } from 'react';
import { Save, Link as LinkIcon, AlertTriangle, CheckCircle, Trash2, Settings } from 'lucide-react';
import { getSettings, saveSettings } from '../utils/utils';
import { api } from '../services/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
    const [settings, setLocalSettings] = useState({ appsScriptUrl: '', webhookUrl: '' });
    const [isTesting, setIsTesting] = useState(false);
    const [showFormWarning, setShowFormWarning] = useState(false);

    useEffect(() => {
        setLocalSettings(getSettings());
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setLocalSettings(prev => ({ ...prev, [name]: value }));

        if (name === 'webhookUrl' && value.includes('docs.google.com/forms')) {
            setShowFormWarning(true);
        } else if (name === 'webhookUrl') {
            setShowFormWarning(false);
        }
    };

    const handleSave = () => {
        if (!settings.appsScriptUrl) {
            toast.error("Apps Script URL is required");
            return;
        }
        saveSettings(settings);
        toast.success("Settings saved successfully");
    };

    const handleTest = async () => {
        if (!settings.appsScriptUrl) {
            toast.error("Please enter a URL first");
            return;
        }

        setIsTesting(true);
        const success = await api.testConnection(settings.appsScriptUrl);
        setIsTesting(false);

        if (success) {
            toast.success("Connection successful!");
        } else {
            toast.error("Connection failed. Check URL and CORS settings.");
        }
    };

    const handleClearHistory = () => {
        if (window.confirm("Are you sure you want to clear scan history? (This only clears local display cache if any)")) {
            toast.success("History cache cleared");
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-3 mb-2">
                <Settings className="w-8 h-8 text-primary-600" />
                <h1 className="text-2xl font-bold">Settings</h1>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-6">
                <div>
                    <label className="label">Google Apps Script Web App URL</label>
                    <div className="relative">
                        <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="url"
                            name="appsScriptUrl"
                            value={settings.appsScriptUrl}
                            onChange={handleChange}
                            placeholder="https://script.google.com/macros/s/.../exec"
                            className="input-field pl-10"
                        />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                        The URL from "Deploy as Web App" in your Apps Script project.
                    </p>
                </div>

                <div>
                    <label className="label">Optional Webhook URL</label>
                    <div className="relative">
                        <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="url"
                            name="webhookUrl"
                            value={settings.webhookUrl}
                            onChange={handleChange}
                            placeholder="https://hooks.example.com/..."
                            className="input-field pl-10"
                        />
                    </div>
                    {showFormWarning && (
                        <div className="flex items-start gap-2 mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                            <AlertTriangle className="w-5 h-5 shrink-0" />
                            <p>Google Form direct link cannot accept automatic POST. Please use Apps Script Web App URL.</p>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                    <button onClick={handleSave} className="btn-primary">
                        <CheckCircle className="w-4 h-4" />
                        Save Settings
                    </button>
                    <button
                        onClick={handleTest}
                        disabled={isTesting}
                        className="btn-secondary"
                    >
                        {isTesting ? "Testing..." : "Test Connection"}
                    </button>
                </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border-red-100">
                <h2 className="text-lg font-semibold text-red-600 mb-4 flex items-center gap-2">
                    <Trash2 className="w-5 h-5" />
                    Danger Zone
                </h2>
                <button onClick={handleClearHistory} className="px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-all font-medium">
                    Clear Local Scan History
                </button>
            </div>
        </div>
    );
}
