import type { AppState, LocalMeta, SafetySnapshot, SyncMeta } from '../types/state';
import { add, dow, today } from './date';
import { summarizeBackup, validBackup, validateBackup } from './validation';

export const KEY = 'comeback-olle-v1';
export const SAFETY_KEY = 'comeback-olle-v1-safety-backup';
export const SAFETY_META_KEY = 'comeback-olle-v1-safety-meta';
export const META_KEY = 'comeback-olle-v1-meta';
export const SYNC_KEY = 'comeback-olle-v1-sync';

export function freshState(): AppState {
  const t = today();
  return {
    version: 1,
    start: add(t, -dow(t)),
    tryout: '',
    diet: 0,
    days: {},
    weeks: {},
    tests: {},
    workWeeks: [],
  };
}

export interface InitialLoadResult {
  state: AppState;
  storageOK: boolean;
  loadBlocked: boolean;
  rawUnreadable: string;
  loadError: string;
}

export function loadInitialState(): InitialLoadResult {
  const base = freshState();
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === null) {
      return {
        state: base,
        storageOK: true,
        loadBlocked: false,
        rawUnreadable: '',
        loadError: '',
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(saved);
    } catch {
      return {
        state: base,
        storageOK: true,
        loadBlocked: true,
        rawUnreadable: saved,
        loadError: 'Sparad data kunde inte läsas som JSON. Originalet är orört i webbläsaren.',
      };
    }

    const check = validateBackup(parsed);
    if (!check.ok) {
      return {
        state: base,
        storageOK: true,
        loadBlocked: true,
        rawUnreadable: saved,
        loadError: `Sparad data matchar inte formatet (${check.error}). Originalet är orört i webbläsaren.`,
      };
    }

    return {
      state: { ...base, ...(parsed as AppState) },
      storageOK: true,
      loadBlocked: false,
      rawUnreadable: '',
      loadError: '',
    };
  } catch {
    return {
      state: base,
      storageOK: false,
      loadBlocked: false,
      rawUnreadable: '',
      loadError: '',
    };
  }
}

export function saveState(state: AppState, loadBlocked: boolean): boolean {
  if (loadBlocked) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function readRawState(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function readMeta(): LocalMeta {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? (JSON.parse(raw) as LocalMeta) : {};
  } catch {
    return {};
  }
}

export function writeMeta(patch: Partial<LocalMeta>): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ ...readMeta(), ...patch }));
  } catch {
    // ignore storage quota errors on optional metadata
  }
}

export function readSafety(): SafetySnapshot | null {
  try {
    const raw = localStorage.getItem(SAFETY_KEY);
    if (raw === null) return null;
    let meta: SafetySnapshot['meta'] = {};
    try {
      const mr = localStorage.getItem(SAFETY_META_KEY);
      if (mr) meta = JSON.parse(mr) as SafetySnapshot['meta'];
    } catch {
      meta = {};
    }
    let summary: SafetySnapshot['summary'] = null;
    let valid = false;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (validBackup(parsed)) {
        valid = true;
        summary = summarizeBackup(parsed);
      }
    } catch {
      valid = false;
    }
    return { raw, meta, summary, valid };
  } catch {
    return null;
  }
}

export function writeSafety(reason: string, rawOverride?: string | null): boolean {
  try {
    const raw = rawOverride !== undefined ? rawOverride : localStorage.getItem(KEY);
    if (raw === null || raw === undefined) return false;
    localStorage.setItem(SAFETY_KEY, raw);
    localStorage.setItem(
      SAFETY_META_KEY,
      JSON.stringify({ reason, savedAt: new Date().toISOString() }),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearSafety(): boolean {
  try {
    localStorage.removeItem(SAFETY_KEY);
    localStorage.removeItem(SAFETY_META_KEY);
    return true;
  } catch {
    return false;
  }
}

function generateDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function readSyncMeta(): SyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SyncMeta>;
      return {
        pendingSync: Boolean(parsed.pendingSync),
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        lastCloudUpdatedAt: parsed.lastCloudUpdatedAt ?? null,
        deviceId: parsed.deviceId || generateDeviceId(),
        migratedUserIds: Array.isArray(parsed.migratedUserIds) ? parsed.migratedUserIds : [],
      };
    }
  } catch {
    // fall through to fresh meta
  }
  const initial: SyncMeta = {
    pendingSync: false,
    lastSyncedAt: null,
    lastCloudUpdatedAt: null,
    deviceId: generateDeviceId(),
    migratedUserIds: [],
  };
  writeSyncMeta(initial);
  return initial;
}

export function writeSyncMeta(meta: SyncMeta): void {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors on metadata
  }
}

export function downloadText(text: string, filename: string, mime = 'application/json'): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to legacy execCommand
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
