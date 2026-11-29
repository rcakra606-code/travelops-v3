/**
 * Unified backend AI parser dispatcher for all TravelOps V4 CRUD modules
 * (Hotel, Cruise, Telecom, Sales Targets, Productivity & P&L, Overtime, Corporate Sales).
 * Shared by production Express (server.js) and Vite local dev middleware (vite.config.js).
 */

import { validateCrudMultimodalPayload } from '../src/utils/aiParserShared.js';
import {
  buildHotelVoucherPrompt,
  buildCruiseConfirmationPrompt,
  buildTelecomOrderPrompt,
  buildSalesReportPrompt,
  buildProductivityLedgerPrompt,
  buildOvertimeSchedulePrompt,
  buildCorporateSalesPrompt
} from '../src/utils/crudAiPrompts.js';
import { cleanJsonOutput, buildGeminiJsonConfig } from '../src/utils/aiJsonHelpers.js';

export const CRUD_AI_ROUTES = [
  {
    path: '/api/hotels/parse-voucher',
    key: 'hotel',
    defaultFileName: 'Hotel_Voucher',
    buildPrompt: buildHotelVoucherPrompt,
    temperature: 0.1
  },
  {
    path: '/api/cruises/parse-confirmation',
    key: 'cruise',
    defaultFileName: 'Cruise_Confirmation',
    buildPrompt: buildCruiseConfirmationPrompt,
    temperature: 0.1
  },
  {
    path: '/api/telecoms/parse-order',
    key: 'telecom',
    defaultFileName: 'Telecom_Order',
    buildPrompt: buildTelecomOrderPrompt,
    temperature: 0.15
  },
  {
    path: '/api/sales/parse-report',
    key: 'sales',
    defaultFileName: 'Sales_Target_Report',
    buildPrompt: buildSalesReportPrompt,
    temperature: 0.1
  },
  {
    path: '/api/productivity/parse-ledger',
    key: 'productivity',
    defaultFileName: 'Productivity_Ledger',
    buildPrompt: buildProductivityLedgerPrompt,
    temperature: 0.1
  },
  {
    path: '/api/overtimes/parse-schedule',
    key: 'overtime',
    defaultFileName: 'Overtime_Schedule',
    buildPrompt: buildOvertimeSchedulePrompt,
    temperature: 0.15
  },
  {
    path: '/api/corporate/parse-sales',
    key: 'corporate_sales',
    defaultFileName: 'Corporate_Sales_Ledger',
    buildPrompt: buildCorporateSalesPrompt,
    temperature: 0.1
  }
];

const ROUTE_BY_PATH = new Map(CRUD_AI_ROUTES.map((r) => [r.path, r]));

export function findCrudAiRoute(pathname) {
  return ROUTE_BY_PATH.get(pathname) || null;
}

/**
 * Executes multimodal/text/spreadsheet parsing through Gemini fallback models
 * and returns normalized `{ status, payload }`.
 */
export async function executeCrudAiParse(routeSpec, body = {}, { client, runGeminiFallback } = {}) {
  if (!routeSpec) {
    return { status: 404, payload: { success: false, error: 'AI parser route not found.' } };
  }

  if (!client) {
    return {
      status: 500,
      payload: {
        success: false,
        error: 'GEMINI_API_KEY belum terkonfigurasi di server (.env).'
      }
    };
  }

  const validation = validateCrudMultimodalPayload(body);
  if (!validation.valid) {
    return {
      status: 400,
      payload: { success: false, error: validation.error }
    };
  }

  const prompt = routeSpec.buildPrompt({
    staffList: validation.staffList,
    rawText: validation.rawText,
    previewRows: validation.previewRows,
    sheetName: validation.sheetName,
    fileName: validation.fileName
  });

  const parts = [];
  if (validation.hasFile && validation.fileData) {
    parts.push({
      inlineData: {
        mimeType: validation.fileData.mimeType,
        data: validation.fileData.cleanBase64
      }
    });
  }
  parts.push({ text: prompt });

  const parsedData = await runGeminiFallback(client, async (model) => {
    const response = await client.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: buildGeminiJsonConfig(model, {
        temperature: routeSpec.temperature ?? 0.1,
        maxOutputTokens: 8192,
        thinkingBudget: 512
      })
    });
    return cleanJsonOutput(response.text);
  });

  return {
    status: 200,
    payload: {
      success: true,
      module: routeSpec.key,
      fileName: validation.fileName || routeSpec.defaultFileName,
      data: parsedData
    }
  };
}
