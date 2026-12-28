export interface SetRecord {
  weight?: string;
  reps?: string;
  done?: boolean;
  [key: string]: unknown;
}

export interface ExerciseRecord {
  sets?: SetRecord[];
  done?: boolean;
  note?: string;
  [key: string]: unknown;
}

export interface MealRecord {
  done?: boolean;
  choice?: string | number;
  note?: string;
  [key: string]: unknown;
}

export interface DayRecord {
  ex?: Record<string, ExerciseRecord>;
  meals?: Record<string, MealRecord>;
  status?: '' | 'done' | 'skipped' | string;
  workoutChoice?: string;
  weight?: string;
  sleep?: string;
  energy?: string;
  ankle?: string;
  knee?: string;
  note?: string;
  duration?: string;
  rpe?: string;
  mode?: string;
  sessionNote?: string;
  diet?: string | number;
  creatine?: boolean;
  collagen?: boolean;
  water?: string;
  [key: string]: unknown;
}

export interface WeekRecord {
  weight?: string;
  trap?: string;
  bench?: string;
  jump?: string;
  joint?: string;
  energy?: string;
  note?: string;
  [key: string]: unknown;
}

export interface TestRecord {
  [key: string]: string | undefined;
}

export interface AppState {
  version: number;
  start: string;
  tryout: string;
  diet: 0 | 1;
  days: Record<string, DayRecord>;
  weeks: Record<string, WeekRecord>;
  tests: Record<string, TestRecord>;
  workWeeks: string[];
  [key: string]: unknown;
}

export interface BackupSummary {
  dayCount: number;
  loggedDays: number;
  completed: number;
  mealsDone: number;
  weekCount: number;
  testStages: string[];
  firstDate: string;
  lastDate: string;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export interface LocalMeta {
  lastExportAt?: string;
  localUpdatedAt?: string;
}

export interface SafetySnapshot {
  raw: string;
  meta: {
    reason?: string;
    savedAt?: string;
  };
  summary: BackupSummary | null;
  valid: boolean;
}

export interface SyncMeta {
  pendingSync: boolean;
  lastSyncedAt: string | null;
  lastCloudUpdatedAt: string | null;
  deviceId: string;
  migratedUserIds: string[];
}

export type SyncStatus =
  | 'unconfigured'
  | 'signed_out'
  | 'offline'
  | 'idle'
  | 'checking'
  | 'syncing'
  | 'pending'
  | 'needs_migration'
  | 'conflict'
  | 'error';

export interface CloudRow {
  user_id: string;
  schema_version: number;
  payload: AppState;
  device_id: string | null;
  client_updated_at: string;
  updated_at: string;
}

export type TabId = 'today' | 'training' | 'food' | 'progress' | 'more';
