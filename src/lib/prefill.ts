import type { AppState, SetRecord } from '../types/state';

export interface LastCheckinValues {
  weight?: string;
  sleep?: string;
  energy?: string;
  date?: string;
}

export function getLastCheckin(state: AppState, beforeDate: string): LastCheckinValues {
  const dates = Object.keys(state.days)
    .filter((d) => d < beforeDate)
    .sort((a, b) => b.localeCompare(a));

  const out: LastCheckinValues = {};
  for (const d of dates) {
    const r = state.days[d];
    if (!r) continue;
    if (!out.weight && r.weight) out.weight = r.weight;
    if (!out.sleep && r.sleep) out.sleep = r.sleep;
    if (!out.energy && r.energy) out.energy = r.energy;
    if (!out.date && (r.weight || r.sleep || r.energy)) out.date = d;
    if (out.weight && out.sleep && out.energy) break;
  }
  return out;
}

export interface LastSessionMeta {
  duration?: string;
  rpe?: string;
  mode?: string;
  date?: string;
}

export function getLastSessionMeta(state: AppState, beforeDate: string): LastSessionMeta {
  const dates = Object.keys(state.days)
    .filter((d) => d < beforeDate)
    .sort((a, b) => b.localeCompare(a));

  for (const d of dates) {
    const r = state.days[d];
    if (r && (r.duration || r.rpe || r.mode)) {
      return { duration: r.duration, rpe: r.rpe, mode: r.mode, date: d };
    }
  }
  return {};
}

export function getLastExerciseSets(
  state: AppState,
  beforeDate: string,
  exId: string,
): { date: string; sets: SetRecord[] } | null {
  const dates = Object.keys(state.days)
    .filter((d) => d < beforeDate)
    .sort((a, b) => b.localeCompare(a));

  for (const d of dates) {
    const ex = state.days[d]?.ex?.[exId];
    if (ex?.sets && ex.sets.some((s) => s && (s.weight || s.reps))) {
      return { date: d, sets: ex.sets };
    }
  }
  return null;
}
