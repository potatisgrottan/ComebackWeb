import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeView } from './components/ArcadeView';
import { CelebrationOverlay, type CelebrationItem } from './components/CelebrationOverlay';
import { CharacterCreator } from './components/CharacterCreator';
import { FoodView } from './components/FoodView';
import { NavIcon } from './components/Icons';
import { MoreView } from './components/MoreView';
import { ProgressView } from './components/ProgressView';
import { QuickAddSheet } from './components/QuickAddSheet';
import { TodayView } from './components/TodayView';
import { TrainingView } from './components/TrainingView';
import type { RewardRates } from './config/gameConfig';
import { getDict } from './i18n';
import { today } from './lib/date';
import { computeGameSummary } from './lib/gameEngine';
import { hapticTick, prefersReducedMotion } from './lib/motion';
import { readPrefs, writePrefs, type AppPrefs } from './lib/prefs';
import {
  KEY,
  copyText,
  downloadText,
  freshState,
  loadInitialState,
  readRawState,
  readSyncMeta,
  saveState,
  writeMeta,
  writeSafety,
  writeSyncMeta,
} from './lib/storage';
import { getSupabaseClient, isSupabaseConfigured } from './lib/supabase';
import { fetchCloudState, pushCloudState } from './lib/sync';
import { canonicalJson, hasMeaningfulData, validateBackup } from './lib/validation';
import type {
  AppState,
  CharacterProfile,
  CloudRow,
  DayRecord,
  ExerciseRecord,
  MealRecord,
  SetRecord,
  SyncMeta,
  SyncStatus,
  TabId,
  WeekRecord,
} from './types/state';

const SWEEP_COLORS: Record<TabId, string> = {
  today: '#063b28',
  training: '#094a32',
  food: '#c24c14',
  progress: '#0a281d',
  arcade: '#23113e',
  more: '#2d3531',
};

interface SweepState {
  id: number;
  color: string;
  x: number;
  y: number;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const initialRef = useRef<ReturnType<typeof loadInitialState> | null>(null);
  if (!initialRef.current) initialRef.current = loadInitialState();

  const [state, setState] = useState<AppState>(initialRef.current.state);
  const [storageOK, setStorageOK] = useState(initialRef.current.storageOK);
  const [loadBlocked, setLoadBlocked] = useState(initialRef.current.loadBlocked);
  const [rawUnreadable, setRawUnreadable] = useState(initialRef.current.rawUnreadable);
  const [loadError, setLoadError] = useState(initialRef.current.loadError);
  const [savedFlag, setSavedFlag] = useState<'idle' | 'saved' | 'error'>('idle');

  const [prefs, setPrefs] = useState<AppPrefs>(() => readPrefs());
  const dict = getDict(prefs.lang);

  const [selected, setSelected] = useState(today());
  const [tab, setTab] = useState<TabId>('today');
  const [quickOpen, setQuickOpen] = useState(false);
  const [charOpen, setCharOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationItem | null>(null);
  const [sweep, setSweep] = useState<SweepState | null>(null);
  const sweepIdRef = useRef(0);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(display-mode: standalone)').matches ?? false
      : false,
  );

  // Stage 2: Supabase Auth & Offline-first Sync
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncMeta, setSyncMeta] = useState<SyncMeta>(() => readSyncMeta());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'signed_out' : 'unconfigured',
  );
  const [syncMessage, setSyncMessage] = useState('');
  const [pendingCloudRow, setPendingCloudRow] = useState<CloudRow | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const syncMetaRef = useRef(syncMeta);
  syncMetaRef.current = syncMeta;
  const userIdRef = useRef(userId);
  userIdRef.current = userId;
  const loadBlockedRef = useRef(loadBlocked);
  loadBlockedRef.current = loadBlocked;
  const syncTimerRef = useRef<number | null>(null);
  const syncingRef = useRef(false);
  const lastTodayRef = useRef(today());

  // Apply html lang & theme-color meta tag
  useEffect(() => {
    document.documentElement.lang = prefs.lang;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', SWEEP_COLORS[tab]);
    }
  }, [prefs.lang, tab]);

  // Listen for Android PWA install event
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<AppPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      writePrefs(next);
      return next;
    });
  }, []);

  const switchTab = useCallback(
    (nextTab: TabId, originEl?: HTMLElement | null) => {
      if (nextTab === tab) return;
      hapticTick(8);

      if (!prefersReducedMotion(prefs.reduceMotion)) {
        const rect = originEl?.getBoundingClientRect();
        const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
        const y = rect ? rect.top + rect.height / 2 : window.innerHeight - 36;
        const id = ++sweepIdRef.current;
        setSweep({ id, color: SWEEP_COLORS[nextTab], x, y });
        window.setTimeout(() => {
          setSweep((cur) => (cur?.id === id ? null : cur));
        }, 640);
      }

      setTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [prefs.reduceMotion, tab],
  );

  const updateSyncMeta = useCallback((patch: Partial<SyncMeta>) => {
    setSyncMeta((prev) => {
      const next = { ...prev, ...patch };
      writeSyncMeta(next);
      syncMetaRef.current = next;
      return next;
    });
  }, []);

  const pushNow = useCallback(
    async (uid: string, forceOverwrite = false) => {
      if (loadBlockedRef.current || syncingRef.current) return;
      if (!navigator.onLine) {
        updateSyncMeta({ pendingSync: true });
        setSyncStatus('offline');
        setSyncMessage('');
        return;
      }

      syncingRef.current = true;
      setSyncStatus('syncing');
      const result = await pushCloudState({
        userId: uid,
        state: stateRef.current,
        deviceId: syncMetaRef.current.deviceId,
        expectedCloudUpdatedAt: syncMetaRef.current.lastCloudUpdatedAt,
        forceOverwrite,
      });
      syncingRef.current = false;

      if (result.conflict) {
        setPendingCloudRow(result.conflict);
        setSyncStatus('conflict');
        setSyncMessage('');
        return;
      }

      if (result.error || !result.row) {
        updateSyncMeta({ pendingSync: true });
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
        setSyncMessage(result.error ?? '');
        return;
      }

      const migratedUserIds = syncMetaRef.current.migratedUserIds.includes(uid)
        ? syncMetaRef.current.migratedUserIds
        : [...syncMetaRef.current.migratedUserIds, uid];

      setPendingCloudRow(null);
      updateSyncMeta({
        pendingSync: false,
        lastSyncedAt: new Date().toISOString(),
        lastCloudUpdatedAt: result.row.updated_at,
        migratedUserIds,
      });
      setSyncStatus('idle');
      setSyncMessage('');
    },
    [updateSyncMeta],
  );

  const schedulePush = useCallback(() => {
    const uid = userIdRef.current;
    if (!uid || loadBlockedRef.current) return;
    if (!syncMetaRef.current.migratedUserIds.includes(uid)) return;

    updateSyncMeta({ pendingSync: true });
    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    setSyncStatus('pending');
    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      if (userIdRef.current) void pushNow(userIdRef.current);
    }, 1200);
  }, [pushNow, updateSyncMeta]);

  const applyLocalState = useCallback(
    (updater: (prev: AppState) => AppState, skipSync = false) => {
      setState((prev) => {
        const next = updater(prev);
        stateRef.current = next;
        if (loadBlockedRef.current) return prev;
        const ok = saveState(next, false);
        setStorageOK(ok);
        setSavedFlag(ok ? 'saved' : 'error');
        writeMeta({ localUpdatedAt: new Date().toISOString() });
        if (!skipSync) schedulePush();
        return next;
      });
    },
    [schedulePush],
  );

  const reconcileWithCloud = useCallback(
    async (uid: string) => {
      if (loadBlockedRef.current) {
        setSyncStatus('error');
        return;
      }
      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }

      setSyncStatus('checking');
      const fetched = await fetchCloudState(uid);
      if (fetched.error) {
        setSyncStatus('error');
        setSyncMessage(fetched.error);
        return;
      }

      const local = stateRef.current;
      const localHasData = hasMeaningfulData(local);
      const alreadyMigrated = syncMetaRef.current.migratedUserIds.includes(uid);

      if (!fetched.row) {
        if (localHasData || !alreadyMigrated) {
          setPendingCloudRow(null);
          setSyncStatus('needs_migration');
          return;
        }
        await pushNow(uid, true);
        return;
      }

      const cloud = fetched.row.payload;
      if (canonicalJson(local) === canonicalJson(cloud)) {
        setPendingCloudRow(null);
        const migratedUserIds = alreadyMigrated
          ? syncMetaRef.current.migratedUserIds
          : [...syncMetaRef.current.migratedUserIds, uid];
        updateSyncMeta({
          pendingSync: false,
          lastSyncedAt: new Date().toISOString(),
          lastCloudUpdatedAt: fetched.row.updated_at,
          migratedUserIds,
        });
        setSyncStatus('idle');
        setSyncMessage('');
        return;
      }

      if (!alreadyMigrated && localHasData) {
        setPendingCloudRow(fetched.row);
        setSyncStatus('conflict');
        return;
      }

      if (alreadyMigrated && syncMetaRef.current.pendingSync) {
        if (
          syncMetaRef.current.lastCloudUpdatedAt &&
          fetched.row.updated_at !== syncMetaRef.current.lastCloudUpdatedAt
        ) {
          setPendingCloudRow(fetched.row);
          setSyncStatus('conflict');
          return;
        }
        await pushNow(uid);
        return;
      }

      if (localHasData) {
        writeSafety(`Före synk från moln (${today()})`, readRawState() ?? JSON.stringify(local));
      }
      const nextState = { ...freshState(), ...cloud };
      stateRef.current = nextState;
      saveState(nextState, false);
      setState(nextState);
      setPendingCloudRow(null);
      const migratedUserIds = alreadyMigrated
        ? syncMetaRef.current.migratedUserIds
        : [...syncMetaRef.current.migratedUserIds, uid];
      updateSyncMeta({
        pendingSync: false,
        lastSyncedAt: new Date().toISOString(),
        lastCloudUpdatedAt: fetched.row.updated_at,
        migratedUserIds,
      });
      setSyncStatus('idle');
    },
    [pushNow, updateSyncMeta],
  );

  // Supabase Auth listener
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) void reconcileWithCloud(user.id);
      else setSyncStatus('signed_out');
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) void reconcileWithCloud(user.id);
      else {
        setPendingCloudRow(null);
        setSyncStatus('signed_out');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [reconcileWithCloud]);

  // Day rollover & reconnect sync
  useEffect(() => {
    const rollover = () => {
      const t = today();
      if (t !== lastTodayRef.current) {
        setSelected((prev) => (prev === lastTodayRef.current ? t : prev));
        lastTodayRef.current = t;
      }
    };
    const onOnline = () => {
      const uid = userIdRef.current;
      if (!uid) return;
      if (syncMetaRef.current.pendingSync && syncMetaRef.current.migratedUserIds.includes(uid)) {
        void pushNow(uid);
      } else {
        void reconcileWithCloud(uid);
      }
    };
    const onOffline = () => {
      if (userIdRef.current) setSyncStatus('offline');
    };
    const onVisibility = () => {
      rollover();
      if (
        document.visibilityState === 'visible' &&
        userIdRef.current &&
        navigator.onLine &&
        syncMetaRef.current.pendingSync &&
        syncMetaRef.current.migratedUserIds.includes(userIdRef.current)
      ) {
        void pushNow(userIdRef.current);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', rollover);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const id = window.setInterval(rollover, 30000);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', rollover);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(id);
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    };
  }, [pushNow, reconcileWithCloud]);

  // State updaters
  const handleUpdateDay = useCallback(
    (date: string, patch: Partial<DayRecord>) => {
      applyLocalState((prev) => ({
        ...prev,
        days: {
          ...prev.days,
          [date]: { ...(prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' }), ...patch },
        },
      }));
    },
    [applyLocalState],
  );

  const handleSetWorkoutChoice = useCallback(
    (date: string, choice: string) => {
      applyLocalState((prev) => {
        const cur: DayRecord = { ...(prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' }) };
        if (choice === 'schedule') delete cur.workoutChoice;
        else cur.workoutChoice = choice;
        return { ...prev, days: { ...prev.days, [date]: cur } };
      });
    },
    [applyLocalState],
  );

  const handleUpdateExercise = useCallback(
    (date: string, exId: string, patch: Partial<ExerciseRecord>) => {
      applyLocalState((prev) => {
        const d = prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' };
        const ex = d.ex ?? {};
        const cur = ex[exId] ?? { sets: [], done: false, note: '' };
        return {
          ...prev,
          days: { ...prev.days, [date]: { ...d, ex: { ...ex, [exId]: { ...cur, ...patch } } } },
        };
      });
    },
    [applyLocalState],
  );

  const handleUpdateSet = useCallback(
    (date: string, exId: string, idx: number, patch: Partial<SetRecord>) => {
      applyLocalState((prev) => {
        const d = prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' };
        const ex = d.ex ?? {};
        const cur = ex[exId] ?? { sets: [], done: false, note: '' };
        const sets = [...(cur.sets ?? [])];
        sets[idx] = { ...(sets[idx] ?? {}), ...patch };
        return {
          ...prev,
          days: { ...prev.days, [date]: { ...d, ex: { ...ex, [exId]: { ...cur, sets } } } },
        };
      });
    },
    [applyLocalState],
  );

  const handleAddSet = useCallback(
    (date: string, exId: string, defaultSets: number) => {
      applyLocalState((prev) => {
        const d = prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' };
        const ex = d.ex ?? {};
        const cur = ex[exId] ?? { sets: [], done: false, note: '' };
        const sets = [...(cur.sets ?? [])];
        while (sets.length < defaultSets) sets.push({});
        sets.push({});
        return {
          ...prev,
          days: { ...prev.days, [date]: { ...d, ex: { ...ex, [exId]: { ...cur, sets } } } },
        };
      });
    },
    [applyLocalState],
  );

  const handleUpdateMeal = useCallback(
    (date: string, index: number, patch: Partial<MealRecord>) => {
      applyLocalState((prev) => {
        const d = prev.days[date] ?? { ex: {}, meals: {}, status: '', note: '' };
        const meals = d.meals ?? {};
        const key = String(index);
        return {
          ...prev,
          days: {
            ...prev.days,
            [date]: { ...d, meals: { ...meals, [key]: { ...(meals[key] ?? { done: false }), ...patch } } },
          },
        };
      });
    },
    [applyLocalState],
  );

  const handleUpdateTest = useCallback(
    (stage: string, field: string, value: string) => {
      applyLocalState((prev) => ({
        ...prev,
        tests: { ...prev.tests, [stage]: { ...(prev.tests[stage] ?? {}), [field]: value } },
      }));
    },
    [applyLocalState],
  );

  const handleUpdateWeek = useCallback(
    (week: number, patch: Partial<WeekRecord>) => {
      const k = String(week);
      applyLocalState((prev) => ({
        ...prev,
        weeks: { ...prev.weeks, [k]: { ...(prev.weeks[k] ?? {}), ...patch } },
      }));
    },
    [applyLocalState],
  );

  // Stage 4: Big-moment celebrations (Level-up, Rank-up, Boss Beaten) — fires once per milestone
  useEffect(() => {
    const summary = computeGameSummary(state);
    const celebrated = state.game?.celebrated;

    // Seed baseline silently on first run so existing history doesn't spam celebrations
    if (!celebrated) {
      applyLocalState(
        (prev) => ({
          ...prev,
          game: {
            ...(prev.game ?? {}),
            celebrated: {
              level: summary.level,
              divisionIndex: summary.divisionIndex,
              bossesBeaten: summary.bosses.filter((b) => b.beaten).map((b) => b.def.block),
            },
          },
        }),
        true,
      );
      return;
    }

    const newBoss = summary.bosses.find(
      (b) => b.beaten && !celebrated.bossesBeaten.includes(b.def.block),
    );
    if (newBoss) {
      hapticTick([30, 40, 30, 40, 60]);
      setCelebration({
        eyebrow: 'BOSS DEFEATED',
        title: dict.game.celebrateBoss(
          prefs.lang === 'en' ? newBoss.def.nameEn : newBoss.def.nameSv,
        ),
        subtitle: dict.game.celebrateBossSub,
      });
      applyLocalState(
        (prev) => ({
          ...prev,
          game: {
            ...(prev.game ?? {}),
            celebrated: {
              ...celebrated,
              bossesBeaten: [...celebrated.bossesBeaten, newBoss.def.block],
            },
          },
        }),
        false,
      );
      return;
    }

    if (summary.divisionIndex > celebrated.divisionIndex) {
      hapticTick([25, 35, 50]);
      setCelebration({
        eyebrow: 'RANK UP',
        title: dict.game.celebrateRank(summary.division.label),
        subtitle: dict.game.celebrateRankSub,
      });
      applyLocalState(
        (prev) => ({
          ...prev,
          game: {
            ...(prev.game ?? {}),
            celebrated: { ...celebrated, divisionIndex: summary.divisionIndex },
          },
        }),
        false,
      );
      return;
    }

    if (summary.level > celebrated.level) {
      hapticTick([25, 35, 45]);
      setCelebration({
        eyebrow: 'LEVEL UP',
        title: dict.game.celebrateLevel(summary.level),
        subtitle: dict.game.celebrateLevelSub,
      });
      applyLocalState(
        (prev) => ({
          ...prev,
          game: {
            ...(prev.game ?? {}),
            celebrated: { ...celebrated, level: summary.level },
          },
        }),
        false,
      );
    }
  }, [state, applyLocalState, dict.game, prefs.lang]);

  // Stage 4: Character & Reward Bank handlers
  const handleSaveCharacter = useCallback(
    (profile: CharacterProfile) => {
      applyLocalState((prev) => ({
        ...prev,
        game: { ...(prev.game ?? {}), character: profile },
      }));
    },
    [applyLocalState],
  );

  const handleUpdateRewardRates = useCallback(
    (rates: Partial<RewardRates> | null) => {
      applyLocalState((prev) => ({
        ...prev,
        game: {
          ...(prev.game ?? {}),
          reward: {
            activeTimerStart: prev.game?.reward?.activeTimerStart ?? null,
            spendLog: prev.game?.reward?.spendLog ?? [],
            rates: rates ? { ...(prev.game?.reward?.rates ?? {}), ...rates } : {},
          },
        },
      }));
    },
    [applyLocalState],
  );

  const handleStartGamingTimer = useCallback(() => {
    applyLocalState((prev) => ({
      ...prev,
      game: {
        ...(prev.game ?? {}),
        reward: {
          ...(prev.game?.reward ?? { spendLog: [] }),
          activeTimerStart: new Date().toISOString(),
        },
      },
    }));
  }, [applyLocalState]);

  const handleLogGamingMinutes = useCallback(
    (minutes: number, source: 'quick' | 'timer', note?: string) => {
      const entry = {
        id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: today(),
        minutes: Math.max(1, Math.round(minutes)),
        note,
        loggedAt: new Date().toISOString(),
        source,
      };
      applyLocalState((prev) => ({
        ...prev,
        game: {
          ...(prev.game ?? {}),
          reward: {
            ...(prev.game?.reward ?? {}),
            activeTimerStart: source === 'timer' ? null : (prev.game?.reward?.activeTimerStart ?? null),
            spendLog: [entry, ...(prev.game?.reward?.spendLog ?? [])],
          },
        },
      }));
    },
    [applyLocalState],
  );

  const handleStopAndLogTimer = useCallback(() => {
    const startIso = stateRef.current.game?.reward?.activeTimerStart;
    if (!startIso) return;
    const elapsedMin = Math.max(1, Math.round((Date.now() - Date.parse(startIso)) / 60000));
    handleLogGamingMinutes(elapsedMin, 'timer');
  }, [handleLogGamingMinutes]);

  const handleDeleteSpendEntry = useCallback(
    (id: string) => {
      applyLocalState((prev) => ({
        ...prev,
        game: {
          ...(prev.game ?? {}),
          reward: {
            activeTimerStart: prev.game?.reward?.activeTimerStart ?? null,
            rates: prev.game?.reward?.rates,
            spendLog: (prev.game?.reward?.spendLog ?? []).filter((x) => x.id !== id),
          },
        },
      }));
    },
    [applyLocalState],
  );

  const handleApplyImport = useCallback(
    (data: AppState): boolean => {
      const prevRaw = loadBlocked ? rawUnreadable : readRawState();
      writeSafety(`Före import (${today()})`, prevRaw ?? JSON.stringify(stateRef.current));
      const nextState = { ...freshState(), ...data };
      const ok = saveState(nextState, false);
      if (!ok) return false;
      setLoadBlocked(false);
      loadBlockedRef.current = false;
      setRawUnreadable('');
      setLoadError('');
      stateRef.current = nextState;
      setState(nextState);
      setStorageOK(true);
      setSavedFlag('saved');
      setSelected(today());
      schedulePush();
      return true;
    },
    [loadBlocked, rawUnreadable, schedulePush],
  );

  const handleRestoreSafety = useCallback(
    (raw: string): boolean => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return false;
      }
      if (!validateBackup(parsed).ok) return false;
      const prevRaw = loadBlocked ? rawUnreadable : readRawState();
      writeSafety(`Före återställning (${today()})`, prevRaw ?? JSON.stringify(stateRef.current));
      const nextState = { ...freshState(), ...(parsed as AppState) };
      const ok = saveState(nextState, false);
      if (!ok) return false;
      setLoadBlocked(false);
      loadBlockedRef.current = false;
      setRawUnreadable('');
      setLoadError('');
      stateRef.current = nextState;
      setState(nextState);
      setStorageOK(true);
      setSavedFlag('saved');
      setSelected(today());
      schedulePush();
      return true;
    },
    [loadBlocked, rawUnreadable, schedulePush],
  );

  const handleResetAll = useCallback(() => {
    const prevRaw = loadBlocked ? rawUnreadable : readRawState();
    writeSafety(`Före rensning (${today()})`, prevRaw ?? JSON.stringify(stateRef.current));
    const nextState = freshState();
    saveState(nextState, false);
    setLoadBlocked(false);
    loadBlockedRef.current = false;
    setRawUnreadable('');
    setLoadError('');
    stateRef.current = nextState;
    setState(nextState);
    setSelected(today());
    setSavedFlag('saved');
    schedulePush();
  }, [loadBlocked, rawUnreadable, schedulePush]);

  const handleSendMagicLink = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { ok: false, msg: 'Supabase not configured.' };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, msg: error.message };
    return {
      ok: true,
      msg:
        prefs.lang === 'en'
          ? 'Magic link sent! Open the email on this device and tap the link.'
          : 'Inloggningslänk skickad! Öppna e-postmeddelandet på din enhet och tryck på länken.',
    };
  }, [prefs.lang]);

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase) await supabase.auth.signOut();
    setUserId(null);
    setUserEmail(null);
    setPendingCloudRow(null);
    setSyncStatus(isSupabaseConfigured ? 'signed_out' : 'unconfigured');
    setSyncMessage('');
  }, []);

  const handleMigrateLocalToCloud = useCallback(async () => {
    if (!userIdRef.current) return;
    writeSafety(`Före molnmigrering (${today()})`, readRawState() ?? JSON.stringify(stateRef.current));
    await pushNow(userIdRef.current, true);
  }, [pushNow]);

  const handleChooseCloudOverLocal = useCallback(async () => {
    if (!pendingCloudRow || !userIdRef.current) return;
    writeSafety(`Före val av molndata (${today()})`, readRawState() ?? JSON.stringify(stateRef.current));
    const nextState = { ...freshState(), ...pendingCloudRow.payload };
    stateRef.current = nextState;
    saveState(nextState, false);
    setState(nextState);
    const uid = userIdRef.current;
    const migratedUserIds = syncMetaRef.current.migratedUserIds.includes(uid)
      ? syncMetaRef.current.migratedUserIds
      : [...syncMetaRef.current.migratedUserIds, uid];
    updateSyncMeta({
      pendingSync: false,
      lastSyncedAt: new Date().toISOString(),
      lastCloudUpdatedAt: pendingCloudRow.updated_at,
      migratedUserIds,
    });
    setPendingCloudRow(null);
    setSyncStatus('idle');
  }, [pendingCloudRow, updateSyncMeta]);

  const handleChooseLocalOverCloud = useCallback(async () => {
    if (!userIdRef.current) return;
    if (!confirm('Replace cloud data with local data on this device?')) return;
    await pushNow(userIdRef.current, true);
  }, [pushNow]);

  const handleInstallApp = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') setIsInstalled(true);
    setInstallPrompt(null);
  }, [installPrompt]);

  const saveLabel = loadBlocked
    ? dict.app.loadPaused
    : !storageOK || savedFlag === 'error'
      ? dict.app.notSaved
      : savedFlag === 'saved'
        ? dict.app.savedLocal
        : dict.app.localLog;

  const pillText =
    syncStatus === 'idle'
      ? dict.sync.synced
      : syncStatus === 'syncing'
        ? dict.sync.syncing
        : syncStatus === 'pending'
          ? dict.sync.pending
          : syncStatus === 'offline'
            ? dict.sync.offline
            : syncStatus === 'needs_migration'
              ? dict.sync.needsMigration
              : syncStatus === 'conflict'
                ? dict.sync.conflict
                : syncStatus === 'error'
                  ? dict.sync.error
                  : '';

  const todayKey = today();
  const todayRec = state.days[todayKey] ?? {};

  return (
    <div
      className="app-shell"
      data-theme={tab}
      data-reduce-motion={prefs.reduceMotion ? 'true' : 'false'}
    >
      {sweep && (
        <div
          key={sweep.id}
          className="theme-sweep-overlay"
          style={
            {
              '--sweep-color': sweep.color,
              '--sweep-x': `${sweep.x}px`,
              '--sweep-y': `${sweep.y}px`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
      )}

      <div className="wrap">
        <header className="top">
          <div className="brand">
            <div className="mark" aria-hidden="true">
              50
            </div>
            <div>
              COMEBACK<span style={{ color: 'var(--accent)' }}>.</span>
              <div className="brand-sub">{dict.app.brandSub}</div>
            </div>
          </div>

          <div className="top-right">
            <button
              type="button"
              className="lang-toggle"
              onClick={() => updatePrefs({ lang: prefs.lang === 'sv' ? 'en' : 'sv' })}
              aria-label="Toggle language"
            >
              {prefs.lang === 'sv' ? 'SV' : 'EN'}
            </button>
            {userEmail && pillText ? (
              <button
                type="button"
                className={`sync-pill ${
                  syncStatus === 'idle'
                    ? 'ok'
                    : syncStatus === 'error' || syncStatus === 'conflict'
                      ? 'err'
                      : 'warn'
                }`}
                onClick={(e) => switchTab('more', e.currentTarget)}
                aria-label={dict.sync.pillAria}
              >
                <span className="dot" aria-hidden="true" />
                {pillText}
              </button>
            ) : (
              <span className="save" role="status">
                {saveLabel}
              </span>
            )}
          </div>
        </header>

        <main>
          {loadBlocked && (
            <div className="backup-alert" role="alert">
              <strong>{dict.alerts.loadBlockedTitle}</strong>
              <div>{loadError}</div>
              <small>
                Key: <code>{KEY}</code>
              </small>
              <div className="row">
                <button
                  className="primary"
                  onClick={() =>
                    rawUnreadable &&
                    downloadText(rawUnreadable, `comeback-raw-${today()}.txt`, 'text/plain')
                  }
                >
                  {dict.alerts.exportRaw}
                </button>
                <button onClick={() => void copyText(rawUnreadable)}>{dict.alerts.copyRaw}</button>
                <button className="ghost" onClick={(e) => switchTab('more', e.currentTarget)}>
                  {dict.alerts.openBackup}
                </button>
              </div>
            </div>
          )}

          {!storageOK && !loadBlocked && (
            <div className="backup-alert" role="alert">
              <strong>{dict.alerts.storageUnavailable}</strong>
              <small>{dict.alerts.storageUnavailableHint}</small>
            </div>
          )}

          {tab !== 'more' && (syncStatus === 'needs_migration' || syncStatus === 'conflict') && (
            <div className={`sync-banner ${syncStatus === 'conflict' ? 'warn' : ''}`}>
              <span>
                {syncStatus === 'needs_migration'
                  ? dict.sync.bannerMigration
                  : dict.sync.bannerConflict}
              </span>
              <button className="primary" onClick={(e) => switchTab('more', e.currentTarget)}>
                {dict.sync.reviewUnderMore}
              </button>
            </div>
          )}

          {tab === 'today' && (
            <TodayView
              state={state}
              selected={selected}
              dict={dict}
              lang={prefs.lang}
              reduceMotion={prefs.reduceMotion}
              onSelectDate={setSelected}
              onTab={(t) => switchTab(t)}
              onUpdateDay={handleUpdateDay}
              onCheckMeal={(date, idx, done) => handleUpdateMeal(date, idx, { done })}
            />
          )}

          {tab === 'training' && (
            <TrainingView
              state={state}
              selected={selected}
              dict={dict}
              lang={prefs.lang}
              reduceMotion={prefs.reduceMotion}
              onSelectDate={setSelected}
              onUpdateDay={handleUpdateDay}
              onSetWorkoutChoice={handleSetWorkoutChoice}
              onUpdateExercise={handleUpdateExercise}
              onUpdateSet={handleUpdateSet}
              onAddSet={handleAddSet}
            />
          )}

          {tab === 'food' && (
            <FoodView
              state={state}
              selected={selected}
              dict={dict}
              onSelectDate={setSelected}
              onUpdateDay={handleUpdateDay}
              onUpdateMeal={handleUpdateMeal}
            />
          )}

          {tab === 'progress' && (
            <ProgressView
              state={state}
              dict={dict}
              lang={prefs.lang}
              onUpdateTest={handleUpdateTest}
              onUpdateWeek={handleUpdateWeek}
              onOpenDate={(d) => {
                setSelected(d);
                switchTab('training');
              }}
              onOpenCharacterCreator={() => setCharOpen(true)}
              onNavigate={(t) => switchTab(t)}
            />
          )}

          {tab === 'arcade' && (
            <ArcadeView
              state={state}
              dict={dict}
              onStartTimer={handleStartGamingTimer}
              onStopAndLogTimer={handleStopAndLogTimer}
              onLogGamingMinutes={handleLogGamingMinutes}
              onDeleteSpendEntry={handleDeleteSpendEntry}
            />
          )}

          {tab === 'more' && (
            <MoreView
              state={state}
              dict={dict}
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              canInstall={Boolean(installPrompt)}
              isInstalled={isInstalled}
              onInstallApp={handleInstallApp}
              onNavigate={(t) => switchTab(t)}
              syncStatus={syncStatus}
              syncMeta={syncMeta}
              syncMessage={syncMessage}
              userEmail={userEmail}
              pendingCloudRow={pendingCloudRow}
              onChangeStart={(date) => {
                applyLocalState((prev) => ({ ...prev, start: date }));
                setSelected(date);
              }}
              onChangeTryout={(date) => applyLocalState((prev) => ({ ...prev, tryout: date }))}
              onChangeDiet={(diet) => applyLocalState((prev) => ({ ...prev, diet }))}
              onToggleWorkWeek={(date, checked) =>
                applyLocalState((prev) => ({
                  ...prev,
                  workWeeks: checked
                    ? [...prev.workWeeks.filter((d) => d !== date), date]
                    : prev.workWeeks.filter((d) => d !== date),
                }))
              }
              onUpdateRewardRates={handleUpdateRewardRates}
              onOpenCharacterCreator={() => setCharOpen(true)}
              onApplyImport={handleApplyImport}
              onRestoreSafety={handleRestoreSafety}
              onResetAll={handleResetAll}
              onSendMagicLink={handleSendMagicLink}
              onSignOut={handleSignOut}
              onSyncNow={async () => {
                if (userIdRef.current) await reconcileWithCloud(userIdRef.current);
              }}
              onMigrateLocalToCloud={handleMigrateLocalToCloud}
              onChooseCloudOverLocal={handleChooseCloudOverLocal}
              onChooseLocalOverCloud={handleChooseLocalOverCloud}
            />
          )}
        </main>

        <footer className="foot">{userEmail ? dict.app.footerSynced : dict.app.footerLocal}</footer>
      </div>

      {/* Unified bottom bar: Idag, Träning, +, Mat, Mer (Karriär appears in Stage 6) */}
      <nav className="nav" aria-label={dict.nav.mainMenu}>
        <div className="nav-inner">
          <button
            type="button"
            className={`nav-tab ${tab === 'today' ? 'active' : ''}`}
            aria-current={tab === 'today' ? 'page' : undefined}
            onClick={(e) => switchTab('today', e.currentTarget)}
          >
            <NavIcon name="today" />
            <span>{dict.nav.today}</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${tab === 'training' ? 'active' : ''}`}
            aria-current={tab === 'training' ? 'page' : undefined}
            onClick={(e) => switchTab('training', e.currentTarget)}
          >
            <NavIcon name="training" />
            <span>{dict.nav.training}</span>
          </button>

          <button
            type="button"
            className="nav-fab"
            aria-label={dict.nav.quickAdd}
            onClick={() => {
              hapticTick(12);
              setQuickOpen(true);
            }}
          >
            +
          </button>

          <button
            type="button"
            className={`nav-tab ${tab === 'food' ? 'active' : ''}`}
            aria-current={tab === 'food' ? 'page' : undefined}
            onClick={(e) => switchTab('food', e.currentTarget)}
          >
            <NavIcon name="food" />
            <span>{dict.nav.food}</span>
          </button>

          <button
            type="button"
            className={`nav-tab ${tab === 'more' ? 'active' : ''}`}
            aria-current={tab === 'more' ? 'page' : undefined}
            onClick={(e) => switchTab('more', e.currentTarget)}
          >
            <NavIcon name="more" />
            <span>{dict.nav.more}</span>
          </button>
        </div>
      </nav>

      <QuickAddSheet
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        dict={dict}
        todayRecord={todayRec}
        onToggleSessionDone={() => {
          setSelected(todayKey);
          handleUpdateDay(todayKey, { status: todayRec.status === 'done' ? '' : 'done' });
        }}
        onCheckNextMeal={(idx) => {
          setSelected(todayKey);
          handleUpdateMeal(todayKey, idx, { done: true });
        }}
        onNavigate={(t) => switchTab(t)}
        onToggleLang={() => updatePrefs({ lang: prefs.lang === 'sv' ? 'en' : 'sv' })}
      />

      <CharacterCreator
        open={charOpen}
        state={state}
        dict={dict}
        onClose={() => setCharOpen(false)}
        onSaveProfile={handleSaveCharacter}
        onUpdateBaselineTest={(field, value) => handleUpdateTest('0', field, value)}
      />

      <CelebrationOverlay
        item={celebration}
        dict={dict}
        onDismiss={() => setCelebration(null)}
      />
    </div>
  );
}
