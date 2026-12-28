import { GAME_CONFIG, type BossDef, type DivisionDef, type RewardRates } from '../config/gameConfig';
import { getDayInfo, getPlan } from '../data/program';
import { add, diff, today } from './date';
import type { AppState, DayRecord, GamingLogEntry } from '../types/state';

/** Parse numeric text safely (supports Swedish decimal commas & trailing units like "90 kg"). */
export function parseStatNumber(raw: unknown): number | null {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim().replace(',', '.');
  if (!s) return null;
  const match = s.match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

/**
 * Convert the 1–10 pain-free scale (used in weekly log & test log, 10 = pain-free)
 * to the 0–10 pain scale (used on daily screens, 0 = no pain, 10 = worst).
 */
export function painFreeToPain(score1to10: number): number {
  const clamped = Math.max(1, Math.min(10, score1to10));
  return 10 - clamped;
}

/**
 * True if the user logged a check-in action EXCLUDING body weight.
 * Rule: Body weight never earns or costs points!
 */
export function hasCheckInPoints(r?: DayRecord): boolean {
  if (!r) return false;
  return Boolean(
    (r.ankle !== undefined && r.ankle !== '') ||
      (r.knee !== undefined && r.knee !== '') ||
      (r.sleep !== undefined && r.sleep !== '') ||
      (r.energy !== undefined && r.energy !== '') ||
      (r.note !== undefined && r.note.trim() !== ''),
  );
}

/** True if all 6 planned meals are marked done. Never rewards eating less! */
export function hasMealsAsPlanned(r?: DayRecord): boolean {
  if (!r?.meals) return false;
  return Object.values(r.meals).filter((m) => m?.done).length >= 6;
}

/** True if a day had at least one minimum action (keeps streak alive). */
export function isMinimumDay(r?: DayRecord): boolean {
  if (!r) return false;
  if (r.status === 'done') return true;
  if (hasCheckInPoints(r)) return true;
  if (r.meals && Object.values(r.meals).some((m) => m?.done)) return true;
  return false;
}

export interface BossProgress {
  def: BossDef;
  damage: number;
  hpRemaining: number;
  beaten: boolean;
  pct: number;
}

export interface StatItem {
  id: 'bounce' | 'strength' | 'conditioning' | 'durability' | 'focus' | 'career';
  labelSv: string;
  labelEn: string;
  value: number;
  bonus: number;
  detailSv: string;
  detailEn: string;
}

export interface GameSummary {
  rp: number;
  divisionIndex: number;
  division: DivisionDef;
  nextDivision: DivisionDef | null;
  rpIntoDivision: number;
  xp: number;
  xpBreakdown: {
    sessions: number;
    meals: number;
    checkIns: number;
    comeback: number;
    careerApps: number;
    chores: number;
    focus: number;
  };
  level: number;
  xpIntoLevel: number;
  streak: number;
  hasComebackBonusToday: boolean;
  bosses: BossProgress[];
  stats: StatItem[];
}

export function computeGameSummary(state: AppState, refDate = today()): GameSummary {
  let rp = 0;
  let sessionCount = 0;
  let mealsCount = 0;
  let checkInCount = 0;
  let comebackCount = 0;

  // Deterministic sorted day scan
  const dayKeys = Object.keys(state.days).sort();
  const activeDates: string[] = [];

  for (const d of dayKeys) {
    const r = state.days[d];
    if (!r) continue;
    const plan = getPlan(state, d);
    const isSessionDone = r.status === 'done';
    const isCheckIn = hasCheckInPoints(r);
    const isMeals = hasMealsAsPlanned(r);

    // Every completed session counts (including scaled, activeRest, rehab, custom)
    if (isSessionDone && (!plan || !plan.rest || plan.id === 'activeRest')) {
      rp += GAME_CONFIG.rp.sessionDone;
      sessionCount++;
    } else if (isSessionDone) {
      // Even fullRest marked done counts as showing up for consistency
      rp += GAME_CONFIG.rp.sessionDone;
      sessionCount++;
    }

    if (isCheckIn) {
      rp += GAME_CONFIG.rp.checkInDone;
      checkInCount++;
    }
    if (isMeals) {
      rp += GAME_CONFIG.rp.mealsAsPlanned;
      mealsCount++;
    }
    if (isMinimumDay(r)) activeDates.push(d);
  }

  // Comeback bonus: returning after a break of >= comebackGapDays (without counting planned rest)
  let hasComebackBonusToday = false;
  for (let idx = 1; idx < activeDates.length; idx++) {
    const prev = activeDates[idx - 1];
    const curr = activeDates[idx];
    const gap = diff(curr, prev);
    if (gap > GAME_CONFIG.xp.comebackGapDays) {
      comebackCount++;
      if (curr === refDate) hasComebackBonusToday = true;
    }
  }

  // Division (100 RP per division, RP never goes down)
  const rawDivIdx = Math.floor(rp / GAME_CONFIG.rp.rpPerDivision);
  const divisionIndex = Math.min(GAME_CONFIG.divisions.length - 1, rawDivIdx);
  const division = GAME_CONFIG.divisions[divisionIndex];
  const nextDivision =
    divisionIndex < GAME_CONFIG.divisions.length - 1
      ? GAME_CONFIG.divisions[divisionIndex + 1]
      : null;
  const rpIntoDivision = nextDivision
    ? rp - division.minRp
    : rp - division.minRp;

  // XP & Level (placeholders wired for Stages 6 & 7)
  const careerApps = 0;
  const chores = 0;
  const focus = 0;
  const xpBreakdown = {
    sessions: sessionCount * GAME_CONFIG.xp.sessionDone,
    meals: mealsCount * GAME_CONFIG.xp.mealsAsPlanned,
    checkIns: checkInCount * GAME_CONFIG.xp.checkInDone,
    comeback: comebackCount * GAME_CONFIG.xp.comebackBonus,
    careerApps: careerApps * GAME_CONFIG.xp.jobApplication,
    chores: chores * GAME_CONFIG.xp.choreDone,
    focus: focus * GAME_CONFIG.xp.focusSession,
  };
  const xp =
    xpBreakdown.sessions +
    xpBreakdown.meals +
    xpBreakdown.checkIns +
    xpBreakdown.comeback +
    xpBreakdown.careerApps +
    xpBreakdown.chores +
    xpBreakdown.focus;

  const level = Math.floor(xp / GAME_CONFIG.xp.xpPerLevel) + 1;
  const xpIntoLevel = xp % GAME_CONFIG.xp.xpPerLevel;

  // Streak: planned rest days keep the streak alive; missed days cost no RP/XP!
  let streak = 0;
  let cursor = refDate;
  const todayHasAction = isMinimumDay(state.days[refDate]);
  // If today hasn't started yet, count streak ending yesterday
  if (!todayHasAction) cursor = add(refDate, -1);

  for (let guard = 0; guard < 180; guard++) {
    const r = state.days[cursor];
    const p = getPlan(state, cursor);
    if (isMinimumDay(r)) {
      streak++;
      cursor = add(cursor, -1);
    } else if (p?.rest) {
      // Planned rest day keeps the streak intact without forcing a fake log
      cursor = add(cursor, -1);
    } else {
      break;
    }
  }

  // Bosses: damaged by completed sessions in each 4-week block (scaled/rehab count!)
  const bosses: BossProgress[] = GAME_CONFIG.bosses.map((def) => {
    const damage = Object.entries(state.days).filter(([d, r]) => {
      if (r?.status !== 'done') return false;
      const info = getDayInfo(state, d);
      return info.active && info.block === def.block;
    }).length;
    const hpRemaining = Math.max(0, def.targetSessions - damage);
    const beaten = damage >= def.targetSessions;
    const pct = Math.min(100, Math.round((damage / def.targetSessions) * 100));
    return { def, damage, hpRemaining, beaten, pct };
  });

  // Stats: all start at 10, measured strictly against own baseline
  const baseJump = parseStatNumber(state.tests['0']?.['1']);
  const latestJump =
    parseStatNumber(state.tests['12']?.['1']) ??
    parseStatNumber(state.tests['6']?.['1']) ??
    baseJump;
  const jumpDelta =
    baseJump !== null && latestJump !== null ? Math.max(0, latestJump - baseJump) : 0;
  const bounceBonus = Math.floor(jumpDelta / GAME_CONFIG.stats.jumpCmPerPoint);

  const baseStrength = parseStatNumber(state.tests['0']?.['4']);
  const latestStrength =
    parseStatNumber(state.tests['12']?.['4']) ??
    parseStatNumber(state.tests['6']?.['4']) ??
    baseStrength;
  const strengthDelta =
    baseStrength !== null && latestStrength !== null
      ? Math.max(0, latestStrength - baseStrength)
      : 0;
  const strengthBonus = Math.floor(strengthDelta / GAME_CONFIG.stats.strengthKgPerPoint);

  const baseSuicide = parseStatNumber(state.tests['0']?.['5']);
  const latestSuicide =
    parseStatNumber(state.tests['12']?.['5']) ??
    parseStatNumber(state.tests['6']?.['5']) ??
    baseSuicide;
  const suicideFaster =
    baseSuicide !== null && latestSuicide !== null
      ? Math.max(0, baseSuicide - latestSuicide)
      : 0;
  const conditioningBonus = Math.floor(suicideFaster / GAME_CONFIG.stats.suicideSecPerPoint);

  // Durability: +1 per 2 consecutive weeks with pain <= 3/10 (converts 1–10 pain-free weekly log!)
  let bestRun = 0;
  let curRun = 0;
  for (let w = 1; w <= 12; w++) {
    const startMon = add(state.start, (w - 1) * 7);
    const painSamples: number[] = [];

    for (let offset = 0; offset < 7; offset++) {
      const dr = state.days[add(startMon, offset)];
      if (!dr) continue;
      const a = parseStatNumber(dr.ankle);
      const k = parseStatNumber(dr.knee);
      if (a !== null) painSamples.push(a);
      if (k !== null) painSamples.push(k);
    }

    const weeklyJoint = parseStatNumber(state.weeks[String(w)]?.joint);
    if (weeklyJoint !== null) {
      // Explicit conversion from 1–10 (10 = pain-free) to 0–10 pain
      painSamples.push(painFreeToPain(weeklyJoint));
    }

    if (painSamples.length > 0 && Math.max(...painSamples) <= GAME_CONFIG.stats.lowPainMax) {
      curRun++;
      if (curRun > bestRun) bestRun = curRun;
    } else if (painSamples.length > 0) {
      curRun = 0;
    }
  }
  const durabilityBonus = Math.floor(bestRun / GAME_CONFIG.stats.lowPainWeeksPerPoint);

  const stats: StatItem[] = [
    {
      id: 'bounce',
      labelSv: 'Spänst',
      labelEn: 'Bounce',
      value: GAME_CONFIG.stats.base + bounceBonus,
      bonus: bounceBonus,
      detailSv:
        baseJump !== null && latestJump !== null
          ? `+${jumpDelta.toFixed(1).replace(/\.0$/, '')} cm mot baslinje (${baseJump} cm)`
          : 'Logga baslinje vertikalhopp (cm)',
      detailEn:
        baseJump !== null && latestJump !== null
          ? `+${jumpDelta.toFixed(1).replace(/\.0$/, '')} cm vs baseline (${baseJump} cm)`
          : 'Log baseline vertical jump (cm)',
    },
    {
      id: 'strength',
      labelSv: 'Styrka',
      labelEn: 'Strength',
      value: GAME_CONFIG.stats.base + strengthBonus,
      bonus: strengthBonus,
      detailSv:
        baseStrength !== null && latestStrength !== null
          ? `+${strengthDelta.toFixed(1).replace(/\.0$/, '')} kg mot baslinje (${baseStrength} kg)`
          : 'Logga baslinje Trap Bar / böj (kg)',
      detailEn:
        baseStrength !== null && latestStrength !== null
          ? `+${strengthDelta.toFixed(1).replace(/\.0$/, '')} kg vs baseline (${baseStrength} kg)`
          : 'Log baseline trap bar / squat (kg)',
    },
    {
      id: 'conditioning',
      labelSv: 'Flås',
      labelEn: 'Engine',
      value: GAME_CONFIG.stats.base + conditioningBonus,
      bonus: conditioningBonus,
      detailSv:
        baseSuicide !== null && latestSuicide !== null
          ? `${suicideFaster.toFixed(1).replace(/\.0$/, '')} sek snabbare mot baslinje (${baseSuicide} sek)`
          : 'Logga baslinje suicides (sek)',
      detailEn:
        baseSuicide !== null && latestSuicide !== null
          ? `${suicideFaster.toFixed(1).replace(/\.0$/, '')}s faster vs baseline (${baseSuicide}s)`
          : 'Log baseline suicides (sec)',
    },
    {
      id: 'durability',
      labelSv: 'Hållbarhet',
      labelEn: 'Durability',
      value: GAME_CONFIG.stats.base + durabilityBonus,
      bonus: durabilityBonus,
      detailSv:
        bestRun > 0
          ? `${bestRun} veckor i rad med smärta ≤ 3/10`
          : 'Logga smärta ≤ 3/10 i 2 veckor i rad',
      detailEn:
        bestRun > 0
          ? `${bestRun} consecutive weeks at pain ≤ 3/10`
          : 'Log pain ≤ 3/10 for 2 weeks in a row',
    },
    {
      id: 'focus',
      labelSv: 'Fokus',
      labelEn: 'Focus',
      value: GAME_CONFIG.stats.base,
      bonus: 0,
      detailSv: 'Aktiveras med Planner & fokustimer (Steg 7)',
      detailEn: 'Unlocks with Planner & focus timer (Stage 7)',
    },
    {
      id: 'career',
      labelSv: 'Karriär',
      labelEn: 'Career',
      value: GAME_CONFIG.stats.base,
      bonus: 0,
      detailSv: 'Aktiveras med Karriär-modulen (Steg 6)',
      detailEn: 'Unlocks with Career module (Stage 6)',
    },
  ];

  return {
    rp,
    divisionIndex,
    division,
    nextDivision,
    rpIntoDivision,
    xp,
    xpBreakdown,
    level,
    xpIntoLevel,
    streak,
    hasComebackBonusToday,
    bosses,
    stats,
  };
}

export function getEffectiveRewardRates(state: AppState): RewardRates {
  return {
    ...GAME_CONFIG.rewardDefaults,
    ...(state.game?.reward?.rates ?? {}),
  };
}

export interface RewardBankSnapshot {
  rates: RewardRates;
  freeTodayTotal: number;
  freeTodayRemaining: number;
  earnedTotal: number;
  earnedCapped: number;
  spentToday: number;
  spentTotal: number;
  earnedRemaining: number; // NEVER negative (no debt!)
  spendLog: GamingLogEntry[];
  earnEvents: Array<{ date: string; minutes: number; kind: 'session' | 'mobility' }>;
}

/**
 * Compute Reward Bank balance cleanly:
 * - Free 60 min/day used FIRST, never saved.
 * - Earned bank capped at 15 hours (900 min).
 * - No debt: playing past zero logs accurately in spendLog, earnedRemaining floors at 0.
 */
export function computeRewardBank(state: AppState, refDate = today()): RewardBankSnapshot {
  const rates = getEffectiveRewardRates(state);
  const earnEvents: Array<{ date: string; minutes: number; kind: 'session' | 'mobility' }> = [];

  let earnedTotal = 0;
  for (const [d, r] of Object.entries(state.days).sort(([a], [b]) => b.localeCompare(a))) {
    if (r?.status !== 'done') continue;
    const plan = getPlan(state, d);
    if (!plan) continue;
    if (plan.id === 'activeRest') {
      earnedTotal += rates.mobilityRehabMinutes;
      earnEvents.push({ date: d, minutes: rates.mobilityRehabMinutes, kind: 'mobility' });
    } else if (!plan.rest) {
      earnedTotal += rates.trainingSessionMinutes;
      earnEvents.push({ date: d, minutes: rates.trainingSessionMinutes, kind: 'session' });
    }
  }

  const earnedCapped = Math.min(rates.maxEarnedMinutes, earnedTotal);
  const spendLog = [...(state.game?.reward?.spendLog ?? [])].sort((a, b) =>
    b.loggedAt.localeCompare(a.loggedAt),
  );

  // Spend per day so daily free minutes are consumed first and NOT carried over
  const spentByDay = new Map<string, number>();
  let spentTotal = 0;
  for (const entry of spendLog) {
    const mins = Math.max(0, entry.minutes);
    spentTotal += mins;
    spentByDay.set(entry.date, (spentByDay.get(entry.date) ?? 0) + mins);
  }

  let spentFromEarned = 0;
  for (const mins of spentByDay.values()) {
    spentFromEarned += Math.max(0, mins - rates.dailyFreeMinutes);
  }

  const spentToday = spentByDay.get(refDate) ?? 0;
  const freeTodayRemaining = Math.max(0, rates.dailyFreeMinutes - spentToday);
  // NO DEBT: earned remaining floors at 0
  const earnedRemaining = Math.max(0, Math.min(rates.maxEarnedMinutes, earnedCapped - spentFromEarned));

  return {
    rates,
    freeTodayTotal: rates.dailyFreeMinutes,
    freeTodayRemaining,
    earnedTotal,
    earnedCapped,
    spentToday,
    spentTotal,
    earnedRemaining,
    spendLog,
    earnEvents,
  };
}

export function formatMinutes(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} m`;
}
