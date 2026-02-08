import { getSettings } from "../utils/utils";

/**
 * Generic fetch wrapper for Google Apps Script Web App
 */
async function callBackend(params = {}, method = 'GET', body = null) {
    const { appsScriptUrl } = getSettings();

    if (!appsScriptUrl) {
        throw new Error("Apps Script URL not configured. Please go to Settings.");
    }

    const url = new URL(appsScriptUrl);
    Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

    const options = {
        method,
        mode: 'cors',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8', // Apps Script handles text/plain best for POST
        },
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(url.toString(), options);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error("API Call Error:", error);
        throw error;
    }
}

export const api = {
    async lookupBarcode(barcode) {
        return callBackend({ action: 'lookup', barcode });
    },

    async saveScan(scanData) {
        const result = await callBackend({ action: 'save' }, 'POST', scanData);

        if (result.status === 'error') {
            throw new Error(result.message || "Failed to save to sheet");
        }

        // Optional Webhook handling
        const { webhookUrl } = getSettings();
        if (webhookUrl && !webhookUrl.includes("docs.google.com/forms")) {
            try {
                await fetch(webhookUrl, {
                    method: 'POST',
                    body: JSON.stringify(scanData),
                });
            } catch (e) {
                console.warn("Optional webhook failed:", e);
            }
        }

        return result;
    },

    async getHistory() {
        return callBackend({ action: 'history' });
    },

    async testConnection(url) {
        try {
            const response = await fetch(url + "?action=test", { mode: 'cors' });
            return response.ok;
        } catch (e) {
            return false;
        }
    }
};
