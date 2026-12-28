export function today(): string {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day']
    .map((k) => parts.find((x) => x.type === k)?.value ?? '')
    .join('-');
}

export const stamp = (s: string): number => Date.parse(`${s}T00:00:00Z`);

export const dateStr = (n: number): string => new Date(n).toISOString().slice(0, 10);

export const add = (s: string, n: number): string => dateStr(stamp(s) + n * 86400000);

export const diff = (a: string, b: string): number => Math.round((stamp(a) - stamp(b)) / 86400000);

export const dow = (s: string): number => (new Date(stamp(s)).getUTCDay() + 6) % 7;

export const fmt = (s: string): string =>
  new Intl.DateTimeFormat('sv-SE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(stamp(s)));

export const validDate = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(stamp(s)) &&
  dateStr(stamp(s)) === s;

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return 'Okänt datum';
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Europe/Stockholm',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
