import crypto from 'node:crypto';
import {
  normalizeOrderNumber,
  verifyOrderAcrossAllOrganizerEvents,
} from './eventbriteClient';
import { fetchWithTimeout, isValidEmail, readStringField } from './httpSecurity';

export const DEFAULT_WORKSHOP_COMPLETION_SHEET_ID =
  '1F3VTNEOrumFhme7SliXa1ZMaPHA4iddhtnMVE0Ud8Rs';
export const DEFAULT_WORKSHOP_COMPLETION_SHEET_GID = '1080012692';

export interface VerifyWorkshopCompletionParams {
  fullName?: string;
  email?: string;
  orderNumber?: string;
}

export interface VerifiedWorkshopCompletionData {
  participantName: string;
  email: string;
  orderNumber: string;
  workshopDate: string;
  formattedWorkshopDate: string;
  workshopName: string;
  completionStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface VerifyWorkshopCompletionResult {
  success: boolean;
  message: string;
  data?: VerifiedWorkshopCompletionData;
}

interface ParsedSheetRow {
  timestampText: string;
  timestampGviz: string;
  fullName: string;
  email: string;
  orderNumber: string;
  workshopName: string;
  validationRemarks: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

function formatReadableDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTH_NAMES[monthIdx] || match[2];
  return `${monthName} ${day}, ${year}`;
}

function resolveDateInfo(
  eventStartLocal?: string,
  timestampText?: string,
  timestampGviz?: string
): { isoDate: string; formattedDate: string; issueYear: string; issueMonth: string } {
  // 1. Prefer Eventbrite event start date (YYYY-MM-DDTHH:mm:ss)
  if (eventStartLocal) {
    const ebMatch = eventStartLocal.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (ebMatch) {
      const isoDate = `${ebMatch[1]}-${ebMatch[2]}-${ebMatch[3]}`;
      return {
        isoDate,
        formattedDate: formatReadableDate(isoDate),
        issueYear: ebMatch[1],
        issueMonth: String(Number(ebMatch[2])),
      };
    }
  }

  // 2. GViz Date(YYYY,M,D,...) where M is 0-indexed
  if (timestampGviz) {
    const gvizMatch = timestampGviz.match(/^Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})/);
    if (gvizMatch) {
      const year = gvizMatch[1];
      const month = Number(gvizMatch[2]) + 1;
      const day = Number(gvizMatch[3]);
      const isoDate = `${year}-${pad2(month)}-${pad2(day)}`;
      return {
        isoDate,
        formattedDate: formatReadableDate(isoDate),
        issueYear: year,
        issueMonth: String(month),
      };
    }
  }

  // 3. Sheet Timestamp string (e.g. DD/MM/YYYY HH:mm:ss or YYYY-MM-DD)
  const raw = (timestampText || '').trim();
  const isoMatch = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const isoDate = `${isoMatch[1]}-${pad2(Number(isoMatch[2]))}-${pad2(Number(isoMatch[3]))}`;
    return {
      isoDate,
      formattedDate: formatReadableDate(isoDate),
      issueYear: isoMatch[1],
      issueMonth: String(Number(isoMatch[2])),
    };
  }

  const dmyMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = dmyMatch[3];
    const isoDate = `${year}-${pad2(month)}-${pad2(day)}`;
    return {
      isoDate,
      formattedDate: formatReadableDate(isoDate),
      issueYear: year,
      issueMonth: String(month),
    };
  }

  const now = new Date();
  const fallbackIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  return {
    isoDate: fallbackIso,
    formattedDate: formatReadableDate(fallbackIso),
    issueYear: String(now.getFullYear()),
    issueMonth: String(now.getMonth() + 1),
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function parseCsvRows(csvText: string): ParsedSheetRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('The Workshop Form_Responses sheet has no data rows.');
  }

  // Columns: A(0)=Timestamp, B(1)=Full name, C(2)=Email, D(3)=Order #, I(8)=Workshop Name, J(9)=Validation Remarks
  const rows: ParsedSheetRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    rows.push({
      timestampText: (cols[0] || '').trim(),
      timestampGviz: '',
      fullName: (cols[1] || '').trim(),
      email: (cols[2] || '').trim(),
      orderNumber: (cols[3] || '').trim(),
      workshopName: (cols[8] || '').trim(),
      validationRemarks: (cols[9] || '').trim(),
    });
  }
  return rows;
}

function parseGvizResponse(rawText: string): ParsedSheetRow[] {
  const startIdx = rawText.indexOf('{');
  const endIdx = rawText.lastIndexOf('}');
  if (startIdx === -1 || endIdx === -1) {
    throw new Error('Invalid response format from Google Sheets GViz endpoint.');
  }

  const json = JSON.parse(rawText.slice(startIdx, endIdx + 1));
  if (json.status === 'error') {
    const msg =
      json.errors?.[0]?.detailed_message ||
      json.errors?.[0]?.message ||
      'Google Sheet query failed.';
    throw new Error(msg);
  }

  const table = json.table;
  if (!table || !Array.isArray(table.rows)) {
    throw new Error('Unexpected Google Sheet table structure.');
  }

  let dataRows = table.rows;
  const firstColLabel = String(table.cols?.[1]?.label || '').trim();
  if (!firstColLabel && dataRows.length > 0) {
    dataRows = dataRows.slice(1);
  }

  const getCellText = (row: any, idx: number): { text: string; rawV: string } => {
    const cell = row?.c?.[idx];
    if (!cell) return { text: '', rawV: '' };
    const rawV = cell.v !== null && cell.v !== undefined ? String(cell.v) : '';
    const text = cell.f !== null && cell.f !== undefined ? String(cell.f) : rawV;
    return { text: text.trim(), rawV: rawV.trim() };
  };

  return dataRows.map((row: any) => {
    const ts = getCellText(row, 0);
    return {
      timestampText: ts.text,
      timestampGviz: ts.rawV,
      fullName: getCellText(row, 1).text,
      email: getCellText(row, 2).text,
      orderNumber: getCellText(row, 3).text,
      workshopName: getCellText(row, 8).text,
      validationRemarks: getCellText(row, 9).text,
    };
  });
}

async function fetchSheetRows(sheetId: string, gid: string): Promise<ParsedSheetRow[]> {
  const gvizUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:json&gid=${encodeURIComponent(gid)}&headers=1`;
  const csvUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?format=csv&gid=${encodeURIComponent(gid)}`;

  let gvizError: Error | null = null;
  try {
    const gvizRes = await fetchWithTimeout(gvizUrl, {
      headers: { Accept: 'application/json, text/plain, */*' },
    });
    if (gvizRes.ok) {
      const text = await gvizRes.text();
      if (text.includes('accounts.google.com') || text.trimStart().startsWith('<!DOCTYPE html')) {
        throw new Error(
          'The Workshop Google Sheet is private. Please configure WORKSHOP_COMPLETION_APPS_SCRIPT_URL or share the sheet as "Anyone with the link can view".'
        );
      }
      return parseGvizResponse(text);
    }
    gvizError = new Error(`Google Sheets GViz responded with HTTP ${gvizRes.status}`);
  } catch (err: any) {
    gvizError = err;
  }

  const csvRes = await fetchWithTimeout(csvUrl, {
    headers: { Accept: 'text/csv, text/plain, */*' },
  });
  if (!csvRes.ok) {
    throw new Error(
      gvizError?.message ||
        `Unable to read the Google Sheet (HTTP ${csvRes.status}). Please configure WORKSHOP_COMPLETION_APPS_SCRIPT_URL or share the sheet as "Anyone with the link can view".`
    );
  }

  const csvText = await csvRes.text();
  if (csvText.includes('accounts.google.com') || csvText.trimStart().startsWith('<!DOCTYPE html')) {
    throw new Error(
      'The Workshop Google Sheet is private. Please configure WORKSHOP_COMPLETION_APPS_SCRIPT_URL or share the sheet as "Anyone with the link can view".'
    );
  }

  return parseCsvRows(csvText);
}

async function queryAppsScript(
  appsScriptUrl: string,
  params: { fullName: string; email: string; orderNumber: string }
): Promise<{
  success: boolean;
  message: string;
  data?: {
    participantName?: string;
    email?: string;
    orderNumber?: string;
    workshopName?: string;
    workshopDate?: string;
    validationStatus?: string;
  };
}> {
  const sharedSecret = process.env.APPS_SCRIPT_SHARED_SECRET?.trim();
  const payload = sharedSecret ? { ...params, secret: sharedSecret } : params;
  const res = await fetchWithTimeout(appsScriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Apps Script endpoint returned HTTP ${res.status}.`);
  }

  return (await res.json()) as any;
}

function toTitleCaseName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

export async function processWorkshopCompletionVerification(
  params: VerifyWorkshopCompletionParams
): Promise<VerifyWorkshopCompletionResult> {
  const raw = (params || {}) as Record<string, unknown>;
  const cleanName = readStringField(raw, 'fullName', 160);
  const cleanEmail = readStringField(raw, 'email', 254);
  const cleanOrderRaw = readStringField(raw, 'orderNumber', 64);
  const cleanOrder = normalizeOrderNumber(cleanOrderRaw);

  if (!cleanName || !cleanEmail || !cleanOrder) {
    return {
      success: false,
      message: 'Please enter your Full Name, Email Address, and Eventbrite Order Number.',
    };
  }

  if (!isValidEmail(cleanEmail)) {
    return {
      success: false,
      message: 'Please provide a valid email address format (e.g. name@example.com).',
    };
  }

  const appsScriptUrl = process.env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL?.trim();

  let matchedSheetRecord: {
    participantName: string;
    email: string;
    orderNumber: string;
    workshopName: string;
    timestampText?: string;
    timestampGviz?: string;
  } | null = null;

  // Step 1: Validate against Google Sheet (Column B, C, D, Column J = "Green", Column I = Workshop Name)
  if (appsScriptUrl) {
    try {
      const scriptRes = await queryAppsScript(appsScriptUrl, {
        fullName: cleanName,
        email: cleanEmail,
        orderNumber: cleanOrder,
      });

      if (!scriptRes?.success || !scriptRes?.data) {
        const msg = scriptRes?.message || '';
        const contactSuffix = ' Please contact gdgcloudtoronto@gmail.com for assistance.';
        const formattedMessage = msg
          ? msg.includes('gdgcloudtoronto@gmail.com')
            ? msg
            : `${msg}${contactSuffix}`
          : 'Unable to verify your workshop record. Please contact gdgcloudtoronto@gmail.com for assistance.';
        return {
          success: false,
          message: formattedMessage,
        };
      }

      matchedSheetRecord = {
        participantName: scriptRes.data.participantName || cleanName,
        email: scriptRes.data.email || cleanEmail,
        orderNumber: normalizeOrderNumber(scriptRes.data.orderNumber || cleanOrder),
        workshopName: (scriptRes.data.workshopName || '').trim(),
        timestampText: scriptRes.data.workshopDate,
      };
    } catch (err: any) {
      console.error('Workshop Apps Script verification error:', err);
      return {
        success: false,
        message:
          'Unable to connect to the Workshop verification service right now. Please try again or contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }
  } else {
    const sheetId =
      process.env.WORKSHOP_COMPLETION_SHEET_ID?.trim() ||
      DEFAULT_WORKSHOP_COMPLETION_SHEET_ID;
    const sheetGid =
      process.env.WORKSHOP_COMPLETION_SHEET_GID?.trim() ||
      DEFAULT_WORKSHOP_COMPLETION_SHEET_GID;

    let rows: ParsedSheetRow[];
    try {
      rows = await fetchSheetRows(sheetId, sheetGid);
    } catch (err: any) {
      return {
        success: false,
        message:
          err?.message ||
          'Unable to connect to the Workshop Google Sheet.',
      };
    }

    const normName = normalizeText(cleanName);
    const normEmail = normalizeText(cleanEmail);
    const normOrder = normalizeText(cleanOrder);

    const matchingRows = rows.filter((row) => {
      if (!row.fullName && !row.email) return false;
      const nameMatches = normalizeText(row.fullName) === normName;
      const emailMatches = normalizeText(row.email) === normEmail;
      const orderMatches = normalizeText(normalizeOrderNumber(row.orderNumber)) === normOrder;
      return nameMatches && emailMatches && orderMatches;
    });

    if (matchingRows.length === 0) {
      return {
        success: false,
        message:
          'No matching workshop submission found for that Full Name, Email Address, and Eventbrite Order Number. Please contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }

    const greenRow = matchingRows.find(
      (r) => normalizeText(r.validationRemarks) === 'green'
    );

    if (!greenRow) {
      const currentRemark = matchingRows[0]?.validationRemarks || 'Pending';
      return {
        success: false,
        message: `Your submission was found, but its verification status is currently "${currentRemark}" (not yet approved). Please contact gdgcloudtoronto@gmail.com for assistance.`,
      };
    }

    matchedSheetRecord = {
      participantName: greenRow.fullName || cleanName,
      email: greenRow.email || cleanEmail,
      orderNumber: normalizeOrderNumber(greenRow.orderNumber || cleanOrder),
      workshopName: greenRow.workshopName,
      timestampText: greenRow.timestampText,
      timestampGviz: greenRow.timestampGviz,
    };
  }

  // Step 2: One-time Eventbrite integration across all organizer events
  const eventbriteResult = await verifyOrderAcrossAllOrganizerEvents({
    fullName: matchedSheetRecord.participantName,
    email: matchedSheetRecord.email,
    orderNumber: matchedSheetRecord.orderNumber,
  });

  if (!eventbriteResult.matched) {
    const ebMsg = eventbriteResult.message || 'Eventbrite verification failed.';
    return {
      success: false,
      message: ebMsg.includes('gdgcloudtoronto@gmail.com')
        ? ebMsg
        : `${ebMsg} Please contact gdgcloudtoronto@gmail.com for assistance.`,
    };
  }

  // Step 3: Build verified certificate payload using Column I as the Workshop Name
  const workshopName =
    matchedSheetRecord.workshopName ||
    eventbriteResult.eventName ||
    'GDG Cloud Toronto Workshop';

  const dateInfo = resolveDateInfo(
    eventbriteResult.eventStartLocal,
    matchedSheetRecord.timestampText,
    matchedSheetRecord.timestampGviz
  );

  const idHash = crypto
    .createHash('sha256')
    .update(
      `${normalizeText(matchedSheetRecord.email)}|${matchedSheetRecord.orderNumber}|${workshopName}`
    )
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();

  return {
    success: true,
    message: 'Workshop completion and Eventbrite order verified successfully!',
    data: {
      participantName: toTitleCaseName(matchedSheetRecord.participantName),
      email: matchedSheetRecord.email,
      orderNumber: matchedSheetRecord.orderNumber.toUpperCase(),
      workshopDate: dateInfo.isoDate,
      formattedWorkshopDate: dateInfo.formattedDate,
      workshopName,
      completionStatus: 'Green (Verified)',
      credentialId: `GDG-TOR-WS-${idHash}`,
      issueYear: dateInfo.issueYear,
      issueMonth: dateInfo.issueMonth,
    },
  };
}
