import crypto from 'node:crypto';
import { fetchWithTimeout, isValidEmail, readStringField } from './httpSecurity';

export const DEFAULT_SPONSOR_SHEET_ID =
  '1F3VTNEOrumFhme7SliXa1ZMaPHA4iddhtnMVE0Ud8Rs';
export const DEFAULT_SPONSOR_SHEET_GID = '595416783';

export interface VerifySponsorParams {
  organizationName?: string;
  email?: string;
  eventDate?: string;
}

export interface VerifiedSponsorCertificateData {
  organizationName: string;
  preferredCertificateName: string;
  email: string;
  eventName: string;
  eventDate: string;
  formattedEventDate: string;
  sponsorshipCategory: string;
  sponsorshipCategoryShort: string;
  validationStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface VerifySponsorResult {
  success: boolean;
  message: string;
  data?: VerifiedSponsorCertificateData;
}

interface ParsedSponsorRow {
  organizationName: string;
  email: string;
  rawDate: string;
  gvizDateValue: string;
  preferredCertificateName: string;
  sponsorshipCategory: string;
  columnGStatus: string;
  eventName: string;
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

function extractIsoDateCandidates(rawValue: string, gvizValue?: string): string[] {
  const candidates = new Set<string>();

  const tryAddYmd = (year: number, month: number, day: number) => {
    if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      candidates.add(`${year}-${pad2(month)}-${pad2(day)}`);
    }
  };

  if (gvizValue) {
    const gvizMatch = gvizValue.match(/^Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})/);
    if (gvizMatch) {
      tryAddYmd(
        Number(gvizMatch[1]),
        Number(gvizMatch[2]) + 1,
        Number(gvizMatch[3])
      );
    }
  }

  const trimmed = rawValue.trim();
  if (!trimmed) return Array.from(candidates);

  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    tryAddYmd(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const slashMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    tryAddYmd(year, first, second);
    tryAddYmd(year, second, first);
  }

  const parsedMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedMs)) {
    const d = new Date(parsedMs);
    tryAddYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    tryAddYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  return Array.from(candidates);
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

function findSponsorEventNameIdx(headers: string[]): number {
  const norm = headers.map((h) => h.trim().toLowerCase().replace(/[*?:]/g, ''));
  const idx = norm.findIndex(
    (h) =>
      !h.includes('date') &&
      (h.includes('event name') || h === 'event' || h.includes('program') || h.includes('initiative'))
  );
  return idx !== -1 ? idx : 7; // Default fallback to Column H if present
}

function parseCsvRows(csvText: string): ParsedSponsorRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('The Sponsor spreadsheet tab has no data rows.');
  }

  const headers = parseCsvLine(lines[0]);
  const eventNameIdx = findSponsorEventNameIdx(headers);

  // Col A(0)=Timestamp, B(1)=Organization Name, C(2)=Email, D(3)=Event Date, E(4)=Preferred Name, F(5)=Category, G(6)=Validation, H(7)=Event Name
  const rows: ParsedSponsorRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    rows.push({
      organizationName: (cols[1] || '').trim(),
      email: (cols[2] || '').trim(),
      rawDate: (cols[3] || '').trim(),
      gvizDateValue: '',
      preferredCertificateName: (cols[4] || '').trim(),
      sponsorshipCategory: (cols[5] || '').trim(),
      columnGStatus: (cols[6] || '').trim(),
      eventName: (cols[eventNameIdx] || '').trim(),
    });
  }
  return rows;
}

function parseGvizResponse(rawText: string): ParsedSponsorRow[] {
  const startIdx = rawText.indexOf('{');
  const endIdx = rawText.lastIndexOf('}');
  if (startIdx === -1 || endIdx === -1) {
    throw new Error('Invalid response format from Google Sheets GViz endpoint.');
  }

  const json = JSON.parse(rawText.slice(startIdx, endIdx + 1));
  if (json.status === 'error') {
    throw new Error(
      json.errors?.[0]?.detailed_message ||
        json.errors?.[0]?.message ||
        'Google Sheet query failed.'
    );
  }

  const table = json.table;
  if (!table || !Array.isArray(table.cols) || !Array.isArray(table.rows)) {
    throw new Error('Unexpected Google Sheet table structure.');
  }

  let headers: string[] = table.cols.map((c: any) => String(c?.label || '').trim());
  let dataRows = table.rows;
  if (headers.every((h) => !h) && dataRows.length > 0) {
    headers = (dataRows[0]?.c || []).map((cell: any) => String(cell?.f ?? cell?.v ?? '').trim());
    dataRows = dataRows.slice(1);
  }
  const eventNameIdx = findSponsorEventNameIdx(headers);

  const getCellText = (row: any, idx: number): { text: string; rawV: string } => {
    const cell = row?.c?.[idx];
    if (!cell) return { text: '', rawV: '' };
    const rawV = cell.v !== null && cell.v !== undefined ? String(cell.v) : '';
    const text = cell.f !== null && cell.f !== undefined ? String(cell.f) : rawV;
    return { text: text.trim(), rawV: rawV.trim() };
  };

  return dataRows.map((row: any) => {
    const dateCell = getCellText(row, 3);
    return {
      organizationName: getCellText(row, 1).text,
      email: getCellText(row, 2).text,
      rawDate: dateCell.text,
      gvizDateValue: dateCell.rawV,
      preferredCertificateName: getCellText(row, 4).text,
      sponsorshipCategory: getCellText(row, 5).text,
      columnGStatus: getCellText(row, 6).text,
      eventName: getCellText(row, eventNameIdx).text,
    };
  });
}

async function fetchSponsorSheetRows(sheetId: string, gid: string): Promise<ParsedSponsorRow[]> {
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
          'The Sponsor Google Sheet is private. Please update your Apps Script Web App to support Sponsor verification (gid=595416783) or share the sheet as "Anyone with the link can view".'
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
        `Unable to read the Sponsor Google Sheet (HTTP ${csvRes.status}). Please update your Apps Script Web App or share the sheet as "Anyone with the link can view".`
    );
  }

  const csvText = await csvRes.text();
  if (csvText.includes('accounts.google.com') || csvText.trimStart().startsWith('<!DOCTYPE html')) {
    throw new Error(
      'The Sponsor Google Sheet is private. Please update your Apps Script Web App to support Sponsor verification (gid=595416783) or share the sheet as "Anyone with the link can view".'
    );
  }

  return parseCsvRows(csvText);
}

async function querySponsorAppsScript(
  appsScriptUrl: string,
  params: { organizationName: string; email: string; eventDate: string }
): Promise<{
  success: boolean;
  message: string;
  data?: {
    organizationName?: string;
    preferredCertificateName?: string;
    email?: string;
    eventName?: string;
    eventDate?: string;
    sponsorshipCategory?: string;
    validationStatus?: string;
  };
}> {
  const sharedSecret = process.env.APPS_SCRIPT_SHARED_SECRET?.trim();
  const res = await fetchWithTimeout(appsScriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      type: 'SPONSOR',
      gid: DEFAULT_SPONSOR_SHEET_GID,
      ...params,
      ...(sharedSecret ? { secret: sharedSecret } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(`Apps Script endpoint returned HTTP ${res.status}.`);
  }

  return (await res.json()) as any;
}

function formatCategoryShort(category: string): string {
  const clean = category.trim();
  if (!clean) return 'Event Sponsor & Partner';
  const dashSplit = clean.split(/\s*-\s*/)[0].trim();
  return dashSplit || clean;
}

export async function processSponsorVerification(
  params: VerifySponsorParams
): Promise<VerifySponsorResult> {
  const raw = (params || {}) as Record<string, unknown>;
  const cleanOrg = readStringField(raw, 'organizationName', 200);
  const cleanEmail = readStringField(raw, 'email', 254);
  const cleanDate = readStringField(raw, 'eventDate', 40);

  if (!cleanOrg || !cleanEmail || !cleanDate) {
    return {
      success: false,
      message: 'Please enter Organization Name, Recipient Email Address, and Event Date.',
    };
  }

  if (!isValidEmail(cleanEmail)) {
    return {
      success: false,
      message: 'Please provide a valid email address format (e.g. name@example.com).',
    };
  }

  const inputDateCandidates = extractIsoDateCandidates(cleanDate);
  const inputIsoDate = inputDateCandidates[0] || cleanDate;

  const appsScriptUrl =
    process.env.SPONSOR_APPS_SCRIPT_URL?.trim() ||
    process.env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL?.trim();

  let verifiedOrgName = cleanOrg;
  let verifiedPreferredName = cleanOrg;
  let verifiedEmail = cleanEmail;
  let verifiedEventName = 'GDG Cloud Toronto Event';
  let verifiedDateIso = inputIsoDate;
  let verifiedCategory = 'Event Sponsor & Partner';

  if (appsScriptUrl) {
    try {
      const scriptRes = await querySponsorAppsScript(appsScriptUrl, {
        organizationName: cleanOrg,
        email: cleanEmail,
        eventDate: cleanDate,
      });

      if (!scriptRes?.success || !scriptRes?.data) {
        const msg = scriptRes?.message || '';
        if (msg.toLowerCase().includes('eventbrite order number')) {
          return {
            success: false,
            message:
              'Your Google Apps Script Web App needs the Sponsor verification handler for tab gid=595416783 (Column G = "Green"). Please update and redeploy your Apps Script.',
          };
        }
        const contactSuffix = ' Please contact gdgcloudtoronto@gmail.com for assistance.';
        const formattedMessage = msg
          ? msg.includes('gdgcloudtoronto@gmail.com')
            ? msg
            : `${msg}${contactSuffix}`
          : 'Unable to verify your sponsor record. Please contact gdgcloudtoronto@gmail.com for assistance.';
        return {
          success: false,
          message: formattedMessage,
        };
      }

      verifiedOrgName = scriptRes.data.organizationName || cleanOrg;
      verifiedPreferredName =
        scriptRes.data.preferredCertificateName?.trim() || verifiedOrgName;
      verifiedEmail = scriptRes.data.email || cleanEmail;
      verifiedEventName =
        scriptRes.data.eventName?.trim() || 'GDG Cloud Toronto Event';
      verifiedCategory =
        scriptRes.data.sponsorshipCategory?.trim() || 'Event Sponsor & Partner';
      if (scriptRes.data.eventDate) {
        verifiedDateIso =
          extractIsoDateCandidates(scriptRes.data.eventDate)[0] || inputIsoDate;
      }
    } catch (err: any) {
      console.error('Sponsor Apps Script verification error:', err);
      return {
        success: false,
        message:
          'Unable to connect to the Sponsor verification service right now. Please try again or contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }
  } else {
    const sheetId =
      process.env.SPONSOR_SHEET_ID?.trim() || DEFAULT_SPONSOR_SHEET_ID;
    const sheetGid =
      process.env.SPONSOR_SHEET_GID?.trim() || DEFAULT_SPONSOR_SHEET_GID;

    let rows: ParsedSponsorRow[];
    try {
      rows = await fetchSponsorSheetRows(sheetId, sheetGid);
    } catch (err: any) {
      return {
        success: false,
        message:
          err?.message || 'Unable to connect to the Sponsor Google Sheet.',
      };
    }

    const normOrg = normalizeText(cleanOrg);
    const normEmail = normalizeText(cleanEmail);

    const matchingRows = rows.filter((row) => {
      if (!row.organizationName && !row.email) return false;
      const orgMatches =
        normalizeText(row.organizationName) === normOrg ||
        (row.preferredCertificateName &&
          normalizeText(row.preferredCertificateName) === normOrg);
      const emailMatches = normalizeText(row.email) === normEmail;
      if (!orgMatches || !emailMatches) return false;

      const rowDateCandidates = extractIsoDateCandidates(row.rawDate, row.gvizDateValue);
      return (
        rowDateCandidates.some((c) => inputDateCandidates.includes(c)) ||
        normalizeText(row.rawDate) === normalizeText(cleanDate)
      );
    });

    if (matchingRows.length === 0) {
      return {
        success: false,
        message:
          'No matching sponsor record found. Please verify your Organization Name, Recipient Email Address, and Event Date, or contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }

    const greenRow = matchingRows.find(
      (r) => normalizeText(r.columnGStatus) === 'green'
    );

    if (!greenRow) {
      const currentStatus = matchingRows[0]?.columnGStatus || 'Pending';
      return {
        success: false,
        message: `Your sponsor submission was found, but its verification status is currently "${currentStatus}" (not yet approved). Please contact gdgcloudtoronto@gmail.com for assistance.`,
      };
    }

    verifiedOrgName = greenRow.organizationName || cleanOrg;
    verifiedPreferredName =
      greenRow.preferredCertificateName?.trim() || verifiedOrgName;
    verifiedEmail = greenRow.email || cleanEmail;
    verifiedEventName =
      greenRow.eventName?.trim() || 'GDG Cloud Toronto Event';
    verifiedCategory =
      greenRow.sponsorshipCategory?.trim() || 'Event Sponsor & Partner';
    verifiedDateIso =
      extractIsoDateCandidates(greenRow.rawDate, greenRow.gvizDateValue)[0] ||
      inputIsoDate;
  }

  const dateParts = verifiedDateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const issueYear = dateParts ? dateParts[1] : String(new Date().getFullYear());
  const issueMonth = dateParts
    ? String(Number(dateParts[2]))
    : String(new Date().getMonth() + 1);
  const formattedEventDate = dateParts
    ? formatReadableDate(verifiedDateIso)
    : cleanDate;

  const shortCategory = formatCategoryShort(verifiedCategory);

  const idHash = crypto
    .createHash('sha256')
    .update(
      `${normalizeText(verifiedEmail)}|${verifiedDateIso}|${normalizeText(verifiedPreferredName)}`
    )
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();

  return {
    success: true,
    message: 'Sponsor appreciation credentials verified successfully!',
    data: {
      organizationName: verifiedOrgName,
      preferredCertificateName: verifiedPreferredName,
      email: verifiedEmail,
      eventName: verifiedEventName,
      eventDate: verifiedDateIso,
      formattedEventDate,
      sponsorshipCategory: verifiedCategory,
      sponsorshipCategoryShort: shortCategory,
      validationStatus: 'Green (Verified)',
      credentialId: `GDG-TOR-SPN-${idHash}`,
      issueYear,
      issueMonth,
    },
  };
}
