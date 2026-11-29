/**
 * Prompt builders for all remaining CRUD module AI parsers
 * (Hotel, Cruise, Telecom, Sales Targets, Productivity & P&L, Overtime, Corporate Sales).
 * Shared by both production Express server.js and Vite local dev middleware.
 */

const buildStaffHint = (staffNames = []) => {
  const safeStaffList = Array.isArray(staffNames)
    ? staffNames.filter((s) => typeof s === 'string' && s.trim()).slice(0, 80)
    : [];

  return safeStaffList.length > 0
    ? `Active TravelOps Consultant Directory (match PIC/consultant/agent names to closest full name when clearly referring to one of them): ${JSON.stringify(safeStaffList)}`
    : 'No staff directory supplied; extract visible staff/consultant names verbatim.';
};

const buildInputContextBlock = ({ rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) => {
  const parts = [];
  if (fileName) parts.push(`SOURCE FILE NAME: "${fileName}"`);
  if (rawText) {
    parts.push(`RAW TEXT / EMAIL / CHAT CONTENT:\n"""\n${rawText.slice(0, 28000)}\n"""`);
  }
  if (Array.isArray(previewRows) && previewRows.length > 0) {
    parts.push(
      `SPREADSHEET PREVIEW (${sheetName || 'Sheet1'}, ${previewRows.length} rows):\n${JSON.stringify(previewRows.slice(0, 60))}`
    );
  }
  return parts.length > 0 ? `\n${parts.join('\n\n')}\n` : '\nSee attached PDF/image document.\n';
};

function buildCrudPromptFrame({ domainRole, staffNames, inputContext, schemaJson, rules }) {
  return `
You are an expert Indonesian Travel Agency Operations AI Parser specializing in ${domainRole} for Dwidayatour / TravelOps V4.
${buildStaffHint(staffNames)}
${inputContext}
Analyze ALL provided content (attached PDF/image, pasted email/WhatsApp text, and/or spreadsheet rows) and extract structured records into STRICT, VALID JSON with this exact schema:
${schemaJson}

CRITICAL EXTRACTION RULES:
${rules}
- Format every date strictly as "YYYY-MM-DD" unless "YYYY-MM" is explicitly specified.
- Convert Indonesian/international monetary values into pure integer numbers (IDR) where numeric fields are required.
- Add concise Indonesian strings in "warnings" when any critical date/amount/staff ambiguity is noticed, and list key empty items in "missingFields".
- Return ONLY raw valid JSON without markdown fences or commentary.
`.trim();
}

export function buildHotelVoucherPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Hotel Vouchers, Supplier Confirmations (Agoda, Booking.com, Traveloka, MG Holiday, Direct Hotel)',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "bookings": [
    {
      "hotelName": "",
      "guestList": "Comma-separated or multi-line traveler names",
      "checkIn": "YYYY-MM-DD or empty string",
      "checkOut": "YYYY-MM-DD or empty string",
      "roomType": "",
      "region": "Country or city destination (e.g. Japan, Singapore, Bali)",
      "confirmationNumber": "",
      "supplierCode": "",
      "supplierName": "",
      "staff": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- If a voucher or email lists multiple separate hotel stays or different room bookings, emit separate entries in "bookings[]".
- Extract hotel confirmation/reference/PIN codes into "confirmationNumber" (uppercase, trimmed).
- Identify vendor/channel (e.g. "Agoda", "MG Holiday", "Booking.com", "Traveloka", "Direct") into "supplierName".
- Combine lead guest & room-mate names neatly in "guestList".`
  });
}

export function buildCruiseConfirmationPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Cruise Booking Confirmations & Invoices (Royal Caribbean, Resorts World/Genting Dream, Princess, Celebrity, Disney)',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "bookings": [
    {
      "cruiseBrand": "Royal Caribbean | Resorts World | Princess | Disney | Celebrity | Norwegian | Costa | Other",
      "shipName": "",
      "cruiseLine": "",
      "route": "e.g. Singapore - Penang - Phuket - Singapore",
      "sailingStart": "YYYY-MM-DD or empty string",
      "sailingEnd": "YYYY-MM-DD or empty string",
      "finalPaymentDate": "YYYY-MM-DD or empty string",
      "bookingRef": "",
      "picName": "Primary contact / cabin lead guest",
      "participants": ["Additional guest full name"],
      "paxCount": 1,
      "phoneNumber": "",
      "email": "",
      "staff": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Separate the lead passenger/PIC into "picName" and place co-travelers/additional cabin guests into "participants[]" (avoid duplicating "picName" inside "participants[]").
- Set "paxCount" to exact total passengers if stated; otherwise 1 + participants.length.
- Normalize cruise operator name into "cruiseBrand" and full ship name (e.g. "Ovation of the Seas", "Genting Dream") into "shipName".`
  });
}

export function buildTelecomOrderPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Travel Telecom Orders (eSIM, Physical SIM Card, Pocket WiFi / JavaMifi, Refundable Deposits & Bank Details)',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "orders": [
    {
      "typeProduct": "eSIM" | "SIM" | "WiFi",
      "nama": "Guest full name",
      "region": "Destination country/region (e.g. Japan, Europe, South Korea, China)",
      "noTelephone": "",
      "tanggalMulai": "YYYY-MM-DD or empty string",
      "tanggalSelesai": "YYYY-MM-DD or empty string",
      "estimasiPengambilan": "YYYY-MM-DD or empty string",
      "jumlahDeposit": 0,
      "depositStatus": "Sudah" | "Belum" | "None" | "Refunded",
      "bank": "",
      "noRekening": "",
      "namaRekening": "",
      "staff": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Classify "typeProduct" strictly as "eSIM", "SIM", or "WiFi" (pocket WiFi / modem / JavaMifi -> "WiFi").
- Extract customer bank refund account ("bank", "noRekening", "namaRekening") carefully if mentioned in WhatsApp chat/receipt.
- For eSIM/SIM with no refundable device deposit mentioned, default "jumlahDeposit": 0 and "depositStatus": "None".
- Emit one entry per guest/device order.`
  });
}

export function buildSalesReportPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Branch Sales Target & Achievement Reports (Monthly Omset & Profit KPI Tables)',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "defaultPeriod": "YYYY-MM or empty string",
  "entries": [
    {
      "staffName": "",
      "period": "YYYY-MM",
      "targetSales": 0,
      "targetProfit": 0,
      "achievementSales": 0,
      "achievementProfit": 0
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Skip summary/TOTAL/GRAND TOTAL footer rows; extract individual staff performance rows only.
- Match each row's consultant/staff name against the Active Consultant Directory whenever clearly referring to an existing staff member.
- Parse shorthand IDR figures (e.g. "250 jt" -> 250000000) into pure IDR integers.
- Format "period" strictly as "YYYY-MM"; infer from document title/sheet name if individual rows omit month.`
  });
}

export function buildProductivityLedgerPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Travel Operations Productivity & P&L Transaction Ledgers (Retail & Corporate Sales/Profit)',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "records": [
    {
      "date": "YYYY-MM-DD or YYYY-MM",
      "staff": "",
      "category": "Flight" | "Hotel" | "Tour" | "Package" | "Cruise" | "Admission" | "Passport" | "Visa" | "Insurance" | "Train" | "Other",
      "type": "Retail" | "Corporate",
      "salesAmount": 0,
      "profitAmount": 0,
      "remarks": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Classify every row into one of the exact 11 categories: Flight, Hotel, Tour, Package, Cruise, Admission, Passport, Visa, Insurance, Train, Other.
- Map Rail/JR/Whoosh/KAI -> "Train", Ticket/Air/PNR -> "Flight", Theme Park/Universal/Disneyland -> "Admission", Asuransi -> "Insurance".
- Classify "type" as "Corporate" if corporate/B2B/company account is mentioned; otherwise "Retail".
- Exclude aggregate total rows.`
  });
}

export function buildOvertimeSchedulePrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Staff Overtime, Travel Fair Duty, Exhibition Shift & Airport Escort Rosters',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "shifts": [
    {
      "staff": "",
      "eventName": "Event or duty title (e.g. Dwidayatour Carnival, Airport Handling)",
      "date": "YYYY-MM-DD or empty string",
      "hours": 0,
      "status": "Pending",
      "remarks": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Compute numeric decimal "hours" automatically when time ranges are written (e.g. "09.00 - 17.30" -> 8.5, "18:00-21:00" -> 3).
- When a shared shift schedule lists multiple staff names on the same line or under one date/event, expand into separate "shifts[]" items per staff member.
- Default "status" to "Pending".`
  });
}

export function buildCorporateSalesPrompt({ staffList = [], rawText = '', previewRows = [], sheetName = '', fileName = '' } = {}) {
  return buildCrudPromptFrame({
    domainRole: 'Corporate B2B Transaction Ledgers & Account Billing Statements',
    staffNames: staffList,
    inputContext: buildInputContextBlock({ rawText, previewRows, sheetName, fileName }),
    schemaJson: `{
  "transactions": [
    {
      "date": "YYYY-MM-DD or YYYY-MM",
      "accountCode": "",
      "companyHint": "",
      "category": "Flight" | "Hotel" | "Tour" | "Package" | "Cruise" | "Admission" | "Passport" | "Visa" | "Insurance" | "Train" | "Other",
      "salesAmount": 0,
      "profitAmount": 0,
      "remarks": ""
    }
  ],
  "confidence": "high" | "medium" | "low",
  "warnings": [],
  "missingFields": []
}`,
    rules: `- Extract corporate customer code ("accountCode", uppercase trimmed) and/or company name ("companyHint") per billing line.
- Classify product "category" into one of the exact allowed values (Flight, Hotel, Tour, Package, Cruise, Admission, Passport, Visa, Insurance, Train, Other).
- Exclude subtotal/grand-total summary rows.`
  });
}
