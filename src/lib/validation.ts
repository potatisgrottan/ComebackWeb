import type { AppState, BackupSummary, ValidationResult } from '../types/state';
import { dow, validDate } from './date';

export const isPlainObj = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x);

export function validateBackup(v: unknown): ValidationResult {
  if (!isPlainObj(v)) return { ok: false, error: 'Backupen måste vara ett JSON-objekt.' };
  if (v.version !== 1) {
    return {
      ok: false,
      error: `Okänd backupversion (${String(v.version)}). Förväntade version 1.`,
    };
  }
  if (!validDate(v.start)) {
    return { ok: false, error: 'Startdatum (start) saknas eller är ogiltigt.' };
  }
  if (dow(v.start) !== 0) {
    return { ok: false, error: `Startdatum (${v.start}) måste vara en måndag.` };
  }
  if (v.diet !== 0 && v.diet !== 1) {
    return { ok: false, error: 'Standardkost (diet) måste vara 0 eller 1.' };
  }
  if (v.tryout && !validDate(v.tryout)) {
    return { ok: false, error: 'Provträningsdatum (tryout) är ogiltigt.' };
  }
  if (!isPlainObj(v.days)) return { ok: false, error: 'Fältet days saknas eller är ogiltigt.' };
  if (!isPlainObj(v.weeks)) return { ok: false, error: 'Fältet weeks saknas eller är ogiltigt.' };
  if (!isPlainObj(v.tests)) return { ok: false, error: 'Fältet tests saknas eller är ogiltigt.' };
  if (!Array.isArray(v.workWeeks) || !v.workWeeks.every(validDate)) {
    return { ok: false, error: 'Fältet workWeeks måste vara en lista med giltiga datum.' };
  }

  for (const [d, r] of Object.entries(v.days)) {
    if (!validDate(d) || !isPlainObj(r)) {
      return { ok: false, error: `Ogiltig dagpost i days (${d}).` };
    }
    if (r.ex !== undefined) {
      if (
        !isPlainObj(r.ex) ||
        !Object.values(r.ex).every(
          (x) => isPlainObj(x) && (!x.sets || Array.isArray(x.sets)),
        )
      ) {
        return { ok: false, error: `Ogiltig övningslogg för ${d}.` };
      }
    }
    if (r.meals !== undefined) {
      if (!isPlainObj(r.meals) || !Object.values(r.meals).every(isPlainObj)) {
        return { ok: false, error: `Ogiltig måltidslogg för ${d}.` };
      }
    }
  }

  if (!Object.values(v.weeks).every(isPlainObj)) {
    return { ok: false, error: 'En eller flera veckologgar är ogiltiga.' };
  }
  if (!Object.values(v.tests).every(isPlainObj)) {
    return { ok: false, error: 'En eller flera testloggar är ogiltiga.' };
  }

  return { ok: true };
}

export const validBackup = (v: unknown): v is AppState => validateBackup(v).ok;

export function summarizeBackup(v: AppState): BackupSummary {
  const dayKeys = Object.keys(v.days || {}).sort();
  let completed = 0;
  let mealsDone = 0;
  let loggedDays = 0;

  for (const d of dayKeys) {
    const r = v.days[d] || {};
    if (r.status === 'done') completed++;
    const md = Object.values(r.meals || {}).filter((m) => m && m.done).length;
    mealsDone += md;
    if (
      r.status ||
      r.workoutChoice ||
      Object.keys(r.ex || {}).length ||
      r.weight ||
      r.note ||
      r.sessionNote ||
      md ||
      Object.values(r.meals || {}).some((m) => m && m.note)
    ) {
      loggedDays++;
    }
  }

  const weekCount = Object.values(v.weeks || {}).filter((w) =>
    Object.values(w || {}).some((x) => x !== '' && x !== undefined && x !== null),
  ).length;

  const testStages = Object.entries(v.tests || {})
    .filter(([, t]) =>
      Object.values(t || {}).some((x) => x !== '' && x !== undefined && x !== null),
    )
    .map(([k]) => k);

  return {
    dayCount: dayKeys.length,
    loggedDays,
    completed,
    mealsDone,
    weekCount,
    testStages,
    firstDate: dayKeys[0] || '',
    lastDate: dayKeys[dayKeys.length - 1] || '',
  };
}

export function hasMeaningfulData(v: AppState): boolean {
  const s = summarizeBackup(v);
  return (
    s.loggedDays > 0 ||
    s.weekCount > 0 ||
    s.testStages.length > 0 ||
    v.workWeeks.length > 0 ||
    Boolean(v.tryout)
  );
}

/** Deterministic deep-sorted JSON serialization for reliable equality checks. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalJson).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJson(obj[k])).join(',') + '}';
}
