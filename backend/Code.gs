/**
 * Google Apps Script Backend for Barcode Scanner
 * 
 * Deployment Instructions:
 * 1. Open a Google Sheet.
 * 2. Rename first sheet to "Scans", second to "Products" (optional).
 * 3. Extensions -> Apps Script.
 * 4. Paste this code.
 * 5. Click "Deploy" -> "New Deployment" -> "Web App".
 * 6. Execute as: "Me", Who has access: "Anyone".
 * 7. Copy the Web App URL and paste it into the app's Settings page.
 */

function doGet(e) {
  const action = e.parameter.action;
  const sheet = SpreadsheetApp.getActiveSpreadsheet();
  
  if (action === 'test') {
    return createResponse({ status: 'success', message: 'Connected' });
  }
  
  if (action === 'history') {
    const scanSheet = sheet.getSheetByName("Scans");
    if (!scanSheet) return createResponse([]);
    
    const rows = scanSheet.getDataRange().getValues();
    if (rows.length <= 1) return createResponse([]);
    
    const headers = rows[0];
    const data = rows.slice(1).reverse().slice(0, 50).map(row => {
      let obj = {};
      headers.forEach((header, i) => obj[header] = row[i]);
      return obj;
    });
    
    return createResponse(data);
  }
  
  if (action === 'lookup') {
    const barcode = (e.parameter.barcode || "").toString().trim();
    if (!barcode) return createResponse({ found: false, error: "No barcode provided" });

    const allSheets = sheet.getSheets();
    const productSheet = sheet.getSheetByName("Products") || 
                         allSheets.find(s => {
                           const name = s.getName().toLowerCase().trim();
                           return name === "products" || name === "products:";
                         });
    
    if (!productSheet) {
      const sheetNames = allSheets.map(s => `"${s.getName()}"`).join(", ");
      return createResponse({ 
        found: false, 
        error: `Error: Connected to wrong file! (ID: ...${sheet.getId().slice(-5)}). It has these tabs: ${sheetNames}. Please ensure you are using the script from the "Products" sheet.` 
      });
    }
    
    const data = productSheet.getDataRange().getValues();
    if (data.length <= 1) return createResponse({ found: false, error: "Products sheet is empty" });

    const headers = data[0];
    const barcodeIdx = headers.findIndex(h => h.toString().toLowerCase() === "barcode");
    
    if (barcodeIdx === -1) return createResponse({ found: false, error: 'Column "Barcode" not found (check if header exists)' });
    
    // Search for a match, trimming spaces from the sheet data as well
    const row = data.find(r => r[barcodeIdx] && r[barcodeIdx].toString().trim() === barcode);
    if (!row) return createResponse({ found: false, error: `Barcode "${barcode}" not found in your Products sheet. Check for accidental spaces in your sheet!` });
    
    let product = { found: true };
    headers.forEach((header, i) => {
      // Map common field names to ensure compatibility with frontend keys
      let cleanHeader = header.toString().trim();
      product[cleanHeader] = row[i];
    });
    return createResponse(product);
  }

  return createResponse({ error: "Invalid action" });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return createResponse({ status: 'error', message: "No data received in request body" });
    }

    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return createResponse({ status: 'error', message: "Could not access the active spreadsheet. Ensure the script is bound to the sheet." });
    }

    let scanSheet = ss.getSheetByName("Scans");
    
    // Auto-create Scans sheet if missing
    if (!scanSheet) {
      scanSheet = ss.insertSheet("Scans");
      scanSheet.appendRow(["Barcode", "Product Name", "Category", "Brand", "Quantity", "Price", "Warehouse Location", "Date & Time", "Notes"]);
    }
    
    const headers = scanSheet.getDataRange().getValues()[0];
    const newRow = headers.map(header => {
      // Direct match or case-insensitive match for flexibility
      const key = Object.keys(data).find(k => k.toLowerCase().trim() === header.toLowerCase().trim());
      return key ? data[key] : "";
    });
    
    scanSheet.appendRow(newRow);
    
    return createResponse({ 
      status: 'success', 
      message: 'Data added to row ' + scanSheet.getLastRow(),
      debug: {
        sheetName: ss.getName(),
        sheetId: ss.getId(),
        tabName: scanSheet.getName()
      }
    });
  } catch (err) {
    return createResponse({ status: 'error', message: err.toString() });
  }
}

function createResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
