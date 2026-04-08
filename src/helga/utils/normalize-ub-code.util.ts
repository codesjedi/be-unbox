export function normalizeUbCode(value: string): string | null {
  const raw = String(value || '').toUpperCase().trim();
  if (!raw) return null;

  const direct = raw.replace(/\s+/g, '');
  if (/^UB\d+$/.test(direct)) return direct;

  const embedded = raw.match(/UB\s*-?\s*(\d+)/i);
  if (embedded?.[1]) return `UB${embedded[1]}`;

  return null;
}
