/**
 * COMEBACK — Single editable game-system config file.
 * All Rank Points, XP, Division, Boss, Stat, and Reward Bank defaults live here.
 * Reward Bank numbers can also be overridden by the user under Mer.
 */

export interface RewardRates {
  dailyFreeMinutes: number;
  maxEarnedMinutes: number;
  trainingSessionMinutes: number;
  mobilityRehabMinutes: number;
  tailoredApplicationMinutes: number;
  focusSessionMinutes: number;
  choreMinutes: number;
}

export interface DivisionDef {
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
  sub: 'III' | 'II' | 'I';
  minRp: number;
  label: string;
  color: string;
}

export interface BossDef {
  block: 1 | 2 | 3;
  nameSv: string;
  nameEn: string;
  weeksLabel: string;
  targetSessions: number;
  subtitleSv: string;
  subtitleEn: string;
}

export type CharacterClass = 'Slasher' | 'Lockdown' | 'Sharpshooter';

export const GAME_CONFIG = {
  // Rank points (Idag — sports season)
  rp: {
    sessionDone: 25,
    checkInDone: 5,
    mealsAsPlanned: 10,
    rpPerDivision: 100,
  },

  // XP and Level (showing up)
  xp: {
    sessionDone: 100,
    mealsAsPlanned: 40,
    checkInDone: 20,
    jobApplication: 60,
    choreDone: 15,
    focusSession: 25,
    comebackBonus: 50,
    comebackGapDays: 2,
    xpPerLevel: 500,
  },

  // Divisions (100 RP per division, RP never goes down)
  divisions: [
    { tier: 'Bronze', sub: 'III', minRp: 0, label: 'Bronze III', color: '#cd8f52' },
    { tier: 'Bronze', sub: 'II', minRp: 100, label: 'Bronze II', color: '#cd8f52' },
    { tier: 'Bronze', sub: 'I', minRp: 200, label: 'Bronze I', color: '#d89b60' },
    { tier: 'Silver', sub: 'III', minRp: 300, label: 'Silver III', color: '#b7c7d1' },
    { tier: 'Silver', sub: 'II', minRp: 400, label: 'Silver II', color: '#c4d4de' },
    { tier: 'Silver', sub: 'I', minRp: 500, label: 'Silver I', color: '#d4e2eb' },
    { tier: 'Gold', sub: 'III', minRp: 600, label: 'Gold III', color: '#e5bd5e' },
    { tier: 'Gold', sub: 'II', minRp: 700, label: 'Gold II', color: '#eec96c' },
    { tier: 'Gold', sub: 'I', minRp: 800, label: 'Gold I', color: '#f6d680' },
    { tier: 'Platinum', sub: 'III', minRp: 900, label: 'Platinum III', color: '#78e3df' },
    { tier: 'Platinum', sub: 'II', minRp: 1000, label: 'Platinum II', color: '#8ef0ec' },
    { tier: 'Platinum', sub: 'I', minRp: 1100, label: 'Platinum I', color: '#a8f8f5' },
    { tier: 'Diamond', sub: 'III', minRp: 1200, label: 'Diamond III', color: '#88c9ff' },
    { tier: 'Diamond', sub: 'II', minRp: 1300, label: 'Diamond II', color: '#9ed5ff' },
    { tier: 'Diamond', sub: 'I', minRp: 1400, label: 'Diamond I', color: '#bfe4ff' },
  ] as DivisionDef[],

  // One Boss per 4-week block (weeks 4, 8, 12)
  bosses: [
    {
      block: 1,
      nameSv: 'Sen-Titanen',
      nameEn: 'Tendon Titan',
      weeksLabel: 'V1–4',
      targetSessions: 20,
      subtitleSv: 'Stabilitet & senor · varje genomfört pass skadar bossen.',
      subtitleEn: 'Stability & tendons · every completed session deals damage.',
    },
    {
      block: 2,
      nameSv: 'Tyngdkraftsjätten',
      nameEn: 'Gravity Giant',
      weeksLabel: 'V5–8',
      targetSessions: 20,
      subtitleSv: 'Elastisk kraft · anpassade och rehab-pass räknas också.',
      subtitleEn: 'Elastic power · scaled and rehab sessions count too.',
    },
    {
      block: 3,
      nameSv: 'Korgvaktaren',
      nameEn: 'Rim Warden',
      weeksLabel: 'V9–12',
      targetSessions: 20,
      subtitleSv: 'Max spänst & matchflås · finalbossen inför comebacken.',
      subtitleEn: 'Peak bounce & match fitness · final boss of the comeback.',
    },
  ] as BossDef[],

  // Stats — all start at 10, measured strictly against own baseline
  stats: {
    base: 10,
    jumpCmPerPoint: 2,
    strengthKgPerPoint: 5,
    suicideSecPerPoint: 1,
    lowPainMax: 3,
    lowPainWeeksPerPoint: 2,
    focusSessionsPerPoint: 5,
    applicationsPerPoint: 5,
  },

  // Reward Bank defaults (gaming time, editable under Mer)
  rewardDefaults: {
    dailyFreeMinutes: 60,
    maxEarnedMinutes: 900, // 15 hours
    trainingSessionMinutes: 60,
    mobilityRehabMinutes: 30,
    tailoredApplicationMinutes: 30,
    focusSessionMinutes: 15,
    choreMinutes: 15,
  } as RewardRates,

  classes: ['Slasher', 'Lockdown', 'Sharpshooter'] as CharacterClass[],
} as const;
