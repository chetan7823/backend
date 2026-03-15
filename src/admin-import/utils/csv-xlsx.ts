import * as XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';

/**
 * Parse an uploaded file (CSV or XLSX/XLS) into an array of row objects
 * with normalised lowercase snake_case headers.
 */
export function parseFileToRows(
  buffer: Buffer,
  originalName: string,
  options: { delimiter?: string; encoding?: BufferEncoding } = {},
): Record<string, string>[] {
  const ext = (originalName.split('.').pop() || '').toLowerCase();

  if (ext === 'csv') {
    return parseCsv(buffer, options);
  }
  if (ext === 'xlsx' || ext === 'xls') {
    return parseXlsx(buffer);
  }

  throw new Error(`Unsupported file extension ".${ext}". Use .csv, .xlsx or .xls`);
}

/* ── CSV ── */

function parseCsv(
  buffer: Buffer,
  opts: { delimiter?: string; encoding?: BufferEncoding },
): Record<string, string>[] {
  const content = buffer.toString(opts.encoding || 'utf-8');

  const records: string[][] = parse(content, {
    delimiter: opts.delimiter || ',',
    skip_empty_lines: true,
    relax_column_count: true,
  });

  if (records.length === 0) return [];

  const headers = records[0].map(normalizeHeader);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < records.length; i++) {
    const row: Record<string, string> = {};
    let allEmpty = true;

    for (let j = 0; j < headers.length; j++) {
      const val = (records[i][j] ?? '').trim();
      row[headers[j]] = val;
      if (val !== '') allEmpty = false;
    }

    if (!allEmpty) rows.push(row);
  }

  return rows;
}

/* ── XLSX / XLS ── */

function parseXlsx(buffer: Buffer): Record<string, string>[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];

  const sheet = workbook.Sheets[sheetName];
  const raw: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  if (raw.length === 0) return [];

  const headers = (raw[0] as string[]).map((h) => normalizeHeader(String(h)));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < raw.length; i++) {
    const row: Record<string, string> = {};
    let allEmpty = true;

    for (let j = 0; j < headers.length; j++) {
      const val = String(raw[i][j] ?? '').trim();
      row[headers[j]] = val;
      if (val !== '') allEmpty = false;
    }

    if (!allEmpty) rows.push(row);
  }

  return rows;
}

/* ── Header normalisation ── */

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_') // non‑alphanumeric → underscore
    .replace(/^_|_$/g, '');       // strip leading/trailing underscores
}
