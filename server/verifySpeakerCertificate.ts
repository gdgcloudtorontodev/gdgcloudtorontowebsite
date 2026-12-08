import crypto from 'node:crypto';
import { fetchWithTimeout, isValidEmail, readStringField } from './httpSecurity';

export const DEFAULT_SPEAKER_SHEET_ID =
  '1F3VTNEOrumFhme7SliXa1ZMaPHA4iddhtnMVE0Ud8Rs';
export const DEFAULT_SPEAKER_SHEET_GID = '234267963';

export interface VerifySpeakerParams {
  fullName?: string;
  email?: string;
  eventDate?: string;
  topic?: string;
}

export interface VerifiedSpeakerCertificateData {
  speakerName: string;
  email: string;
  eventDate: string;
  formattedEventDate: string;
  topic: string;
  validationStatus: string;
  credentialId: string;
  issueYear: string;
  issueMonth: string;
}

export interface VerifySpeakerResult {
  success: boolean;
  message: string;
  data?: VerifiedSpeakerCertificateData;
}

interface ParsedSpeakerRow {
  fullName: string;
  email: string;
  rawDate: string;
  gvizDateValue: string;
  topic: string;
  columnFStatus: string;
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

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[*?:]/g, '')
    .replace(/\s+/g, ' ');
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

function findSpeakerColumns(headers: string[]) {
  const norm = headers.map(normalizeHeader);

  const findIdx = (exact: string[], partial: string[], exclude: string[] = []): number => {
    const e = norm.findIndex((h) => exact.includes(h));
    if (e !== -1) return e;
    return norm.findIndex(
      (h) => !exclude.some((ex) => h.includes(ex)) && partial.some((p) => h.includes(p))
    );
  };

  const hasTimestampColA = norm[0]?.includes('timestamp');

  const fullName = findIdx(
    ['full name', 'fullname', 'speaker name', 'name'],
    ['full name', 'fullname', 'speaker name', 'your name', 'name'],
    ['topic', 'event']
  );
  const email = findIdx(
    ['email', 'email address', 'e-mail', 'speaker email'],
    ['email', 'e-mail']
  );
  const eventDate = findIdx(
    ['event date', 'date', 'session date', 'talk date'],
    ['event date', 'session date', 'talk date', 'date'],
    ['timestamp', 'submitted']
  );
  const topic = findIdx(
    ['topic', 'talk topic', 'session topic', 'title', 'talk title', 'session title'],
    ['topic', 'talk', 'session', 'title']
  );

  return {
    fullName: fullName !== -1 ? fullName : hasTimestampColA ? 1 : 0,
    email: email !== -1 ? email : hasTimestampColA ? 2 : 1,
    eventDate: eventDate !== -1 ? eventDate : hasTimestampColA ? 3 : 2,
    topic: topic !== -1 ? topic : hasTimestampColA ? 4 : 3,
    // Column F (0-based index 5)
    columnF: 5,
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

function parseCsvRows(csvText: string): ParsedSpeakerRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('The Speaker spreadsheet tab has no data rows.');
  }

  const headers = parseCsvLine(lines[0]);
  const colsIdx = findSpeakerColumns(headers);

  const rows: ParsedSpeakerRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    rows.push({
      fullName: (cols[colsIdx.fullName] || '').trim(),
      email: (cols[colsIdx.email] || '').trim(),
      rawDate: (cols[colsIdx.eventDate] || '').trim(),
      gvizDateValue: '',
      topic: (cols[colsIdx.topic] || '').trim(),
      columnFStatus: (cols[colsIdx.columnF] || '').trim(),
    });
  }
  return rows;
}

function parseGvizResponse(rawText: string): ParsedSpeakerRow[] {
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

  const colsIdx = findSpeakerColumns(headers);
  const getCellText = (row: any, idx: number): { text: string; rawV: string } => {
    const cell = row?.c?.[idx];
    if (!cell) return { text: '', rawV: '' };
    const rawV = cell.v !== null && cell.v !== undefined ? String(cell.v) : '';
    const text = cell.f !== null && cell.f !== undefined ? String(cell.f) : rawV;
    return { text: text.trim(), rawV: rawV.trim() };
  };

  return dataRows.map((row: any) => {
    const dateCell = getCellText(row, colsIdx.eventDate);
    return {
      fullName: getCellText(row, colsIdx.fullName).text,
      email: getCellText(row, colsIdx.email).text,
      rawDate: dateCell.text,
      gvizDateValue: dateCell.rawV,
      topic: getCellText(row, colsIdx.topic).text,
      columnFStatus: getCellText(row, colsIdx.columnF).text,
    };
  });
}

async function fetchSpeakerSheetRows(sheetId: string, gid: string): Promise<ParsedSpeakerRow[]> {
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
          'The Speaker Google Sheet is private. Please update your Apps Script Web App to support Speaker verification (gid=234267963) or share the sheet as "Anyone with the link can view".'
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
        `Unable to read the Speaker Google Sheet (HTTP ${csvRes.status}). Please update your Apps Script Web App or share the sheet as "Anyone with the link can view".`
    );
  }

  const csvText = await csvRes.text();
  if (csvText.includes('accounts.google.com') || csvText.trimStart().startsWith('<!DOCTYPE html')) {
    throw new Error(
      'The Speaker Google Sheet is private. Please update your Apps Script Web App to support Speaker verification (gid=234267963) or share the sheet as "Anyone with the link can view".'
    );
  }

  return parseCsvRows(csvText);
}

async function querySpeakerAppsScript(
  appsScriptUrl: string,
  params: { fullName: string; email: string; eventDate: string; topic: string }
): Promise<{
  success: boolean;
  message: string;
  data?: {
    speakerName?: string;
    email?: string;
    eventDate?: string;
    topic?: string;
    validationStatus?: string;
  };
}> {
  const sharedSecret = process.env.APPS_SCRIPT_SHARED_SECRET?.trim();
  const res = await fetchWithTimeout(appsScriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      type: 'SPEAKER',
      gid: DEFAULT_SPEAKER_SHEET_GID,
      ...params,
      ...(sharedSecret ? { secret: sharedSecret } : {}),
    }),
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

export async function processSpeakerVerification(
  params: VerifySpeakerParams
): Promise<VerifySpeakerResult> {
  const raw = (params || {}) as Record<string, unknown>;
  const cleanName = readStringField(raw, 'fullName', 160);
  const cleanEmail = readStringField(raw, 'email', 254);
  const cleanDate = readStringField(raw, 'eventDate', 40);
  const cleanTopic = readStringField(raw, 'topic', 240);

  if (!cleanName || !cleanEmail || !cleanDate || !cleanTopic) {
    return {
      success: false,
      message: 'Please enter your Full Name, Email, Event Date, and Topic.',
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
    process.env.SPEAKER_APPS_SCRIPT_URL?.trim() ||
    process.env.WORKSHOP_COMPLETION_APPS_SCRIPT_URL?.trim();

  let verifiedSpeakerName = cleanName;
  let verifiedEmail = cleanEmail;
  let verifiedDateIso = inputIsoDate;
  let verifiedTopic = cleanTopic;

  if (appsScriptUrl) {
    try {
      const scriptRes = await querySpeakerAppsScript(appsScriptUrl, {
        fullName: cleanName,
        email: cleanEmail,
        eventDate: cleanDate,
        topic: cleanTopic,
      });

      if (!scriptRes?.success || !scriptRes?.data) {
        const msg = scriptRes?.message || '';
        // Detect if the deployed Apps Script hasn't been updated with the SPEAKER branch yet
        if (msg.toLowerCase().includes('eventbrite order number')) {
          return {
            success: false,
            message:
              'Your Google Apps Script Web App needs the Speaker verification handler for tab gid=234267963 (Column F = "Green"). Please update and redeploy your Apps Script.',
          };
        }
        const contactSuffix = ' Please contact gdgcloudtoronto@gmail.com for assistance.';
        const formattedMessage = msg
          ? msg.includes('gdgcloudtoronto@gmail.com')
            ? msg
            : `${msg}${contactSuffix}`
          : 'Unable to verify your speaker record. Please contact gdgcloudtoronto@gmail.com for assistance.';
        return {
          success: false,
          message: formattedMessage,
        };
      }

      verifiedSpeakerName = scriptRes.data.speakerName || cleanName;
      verifiedEmail = scriptRes.data.email || cleanEmail;
      verifiedTopic = scriptRes.data.topic || cleanTopic;
      if (scriptRes.data.eventDate) {
        verifiedDateIso =
          extractIsoDateCandidates(scriptRes.data.eventDate)[0] || inputIsoDate;
      }
    } catch (err: any) {
      console.error('Speaker Apps Script verification error:', err);
      return {
        success: false,
        message:
          'Unable to connect to the Speaker verification service right now. Please try again or contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }
  } else {
    const sheetId =
      process.env.SPEAKER_SHEET_ID?.trim() || DEFAULT_SPEAKER_SHEET_ID;
    const sheetGid =
      process.env.SPEAKER_SHEET_GID?.trim() || DEFAULT_SPEAKER_SHEET_GID;

    let rows: ParsedSpeakerRow[];
    try {
      rows = await fetchSpeakerSheetRows(sheetId, sheetGid);
    } catch (err: any) {
      return {
        success: false,
        message:
          err?.message || 'Unable to connect to the Speaker Google Sheet.',
      };
    }

    const normName = normalizeText(cleanName);
    const normEmail = normalizeText(cleanEmail);
    const normTopic = normalizeText(cleanTopic);

    const matchingRows = rows.filter((row) => {
      if (!row.fullName && !row.email) return false;
      const nameMatches = normalizeText(row.fullName) === normName;
      const emailMatches = normalizeText(row.email) === normEmail;
      const topicMatches = normalizeText(row.topic) === normTopic;
      if (!nameMatches || !emailMatches || !topicMatches) return false;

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
          'No matching speaker record found. Please verify your Full Name, Email, Event Date, and Topic, or contact gdgcloudtoronto@gmail.com for assistance.',
      };
    }

    const greenRow = matchingRows.find(
      (r) => normalizeText(r.columnFStatus) === 'green'
    );

    if (!greenRow) {
      const currentStatus = matchingRows[0]?.columnFStatus || 'Pending';
      return {
        success: false,
        message: `Your speaker submission was found, but its verification status is currently "${currentStatus}" (not yet approved). Please contact gdgcloudtoronto@gmail.com for assistance.`,
      };
    }

    verifiedSpeakerName = greenRow.fullName || cleanName;
    verifiedEmail = greenRow.email || cleanEmail;
    verifiedTopic = greenRow.topic || cleanTopic;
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

  const idHash = crypto
    .createHash('sha256')
    .update(
      `${normalizeText(verifiedEmail)}|${verifiedDateIso}|${normalizeText(verifiedTopic)}`
    )
    .digest('hex')
    .slice(0, 8)
    .toUpperCase();

  return {
    success: true,
    message: 'Speaker credentials verified successfully!',
    data: {
      speakerName: toTitleCaseName(verifiedSpeakerName),
      email: verifiedEmail,
      eventDate: verifiedDateIso,
      formattedEventDate,
      topic: verifiedTopic,
      validationStatus: 'Green (Verified)',
      credentialId: `GDG-TOR-SPK-${idHash}`,
      issueYear,
      issueMonth,
    },
  };
}
