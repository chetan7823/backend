import { createHash } from 'crypto';

/* ── String helpers ── */

/** Trim and collapse internal whitespace. */
export function normalizeName(s: string | undefined | null): string {
  return (s ?? '').trim().replace(/\s+/g, ' ');
}

/* ── Numeric helpers ── */

export function toInt(s: string | undefined | null): number | null {
  if (s === undefined || s === null || s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function toFloat(s: string | undefined | null): number | null {
  if (s === undefined || s === null || s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/* ── JSON helpers ── */

/**
 * Safely parse a JSON string. Returns the parsed value or null on failure.
 * Also accepts already-parsed objects when xlsx converts numbers/strings.
 */
export function toJson(s: string | undefined | null): any | null {
  if (s === undefined || s === null || s === '') return null;
  // Already an object (xlsx may auto-parse)
  if (typeof s === 'object') return s;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/**
 * Like toJson but returns { value, error } for error reporting.
 */
export function safeParseJson(
  s: string | undefined | null,
  fieldName: string,
): { value: any; error?: string } {
  if (s === undefined || s === null || s === '') return { value: null };
  if (typeof s === 'object') return { value: s };
  try {
    return { value: JSON.parse(s) };
  } catch (e: any) {
    return { value: null, error: `Invalid JSON in ${fieldName}: ${e.message}` };
  }
}

/* ── Tags ── */

/** Split a pipe- or comma-separated string into a trimmed string array. */
export function splitTags(s: string | undefined | null): string[] {
  if (!s || !s.trim()) return [];
  return s
    .split(/[|,]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/* ── Enum helpers ── */

const VALID_QTYPES = ['MCQ', 'NUMERIC', 'PASSAGE'] as const;
export type ValidQType = (typeof VALID_QTYPES)[number];

export function qTypeFrom(s: string | undefined | null): ValidQType | null {
  if (!s) return null;
  const upper = s.trim().toUpperCase();
  return VALID_QTYPES.includes(upper as any) ? (upper as ValidQType) : null;
}

const VALID_TEST_MODES = ['MOCK', 'TOPIC', 'SECTION'] as const;
export function testModeFrom(s: string | undefined | null): string | null {
  if (!s) return null;
  const upper = s.trim().toUpperCase();
  return VALID_TEST_MODES.includes(upper as any) ? upper : null;
}

const VALID_VISIBILITY = ['PUBLIC', 'PRIVATE'] as const;
export function visibilityFrom(s: string | undefined | null): string | null {
  if (!s) return null;
  const upper = s.trim().toUpperCase();
  return VALID_VISIBILITY.includes(upper as any) ? upper : null;
}

/* ── Hashing ── */

/** MD5 hash of a normalised stem string for dedup purposes. */
export function stemHash(stem: string): string {
  const normalised = stem.toLowerCase().trim().replace(/\s+/g, ' ');
  return createHash('md5').update(normalised).digest('hex');
}
