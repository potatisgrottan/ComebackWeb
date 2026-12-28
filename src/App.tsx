import { useCallback, useEffect, useRef, useState } from 'react';
import { FoodView } from './components/FoodView';
import { MoreView } from './components/MoreView';
import { ProgressView } from './components/ProgressView';
import { TodayView } from './components/TodayView';
import { TrainingView } from './components/TrainingView';
import { today } from './lib/date';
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

const TABS: Array<[TabId, string, string]> = [
  ['today', '⌂', 'Idag'],
  ['training', '↗', 'Träning'],
  ['food', '◉', 'Mat'],
  ['progress', '▥', 'Utveckling'],
  ['more', '⚙', 'Mer'],
];

export function App() {
  const initialRef = useRef<ReturnType<typeof loadInitialState> | null>(null);
  if (!initialRef.current) initialRef.current = loadInitialState();

  const [state, setState] = useState<AppState>(initialRef.current.state);
  const [storageOK, setStorageOK] = useState(initialRef.current.storageOK);
  const [loadBlocked, setLoadBlocked] = useState(initialRef.current.loadBlocked);
  const [rawUnreadable, setRawUnreadable] = useState(initialRef.current.rawUnreadable);
  const [loadError, setLoadError] = useState(initialRef.current.loadError);
  const [saveLabel, setSaveLabel] = useState(
    initialRef.current.loadBlocked
      ? 'Lagring pausad – exportera rådata'
      : initialRef.current.storageOK
        ? 'Lokal träningslogg'
        : 'Ej sparat – exportera backup',
  );

  const [selected, setSelected] = useState(today());
  const [tab, setTab] = useState<TabId>('today');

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
        setSyncMessage('Offline – ändringar är sparade lokalt och synkas när du är online.');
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
        setSyncMessage('Molnet har uppdaterats från en annan enhet.');
        return;
      }

      if (result.error || !result.row) {
        updateSyncMeta({ pendingSync: true });
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
        setSyncMessage(
          navigator.onLine
            ? `Synk misslyckades (${result.error ?? 'okänt fel'}). Sparat lokalt.`
            : 'Offline – sparad lokalt och väntar på nätverk.',
        );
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
    if (!syncMetaRef.current.migratedUserIds.includes(uid)) {
      // Never auto-push before user confirms initial migration!
      return;
    }

    updateSyncMeta({ pendingSync: true });
    if (!navigator.onLine) {
      setSyncStatus('offline');
      setSyncMessage('Offline – sparad lokalt och väntar på nätverk.');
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
        if (loadBlockedRef.current) {
          setSaveLabel('Lagring pausad – exportera rådata');
          return prev;
        }
        const ok = saveState(next, false);
        setStorageOK(ok);
        writeMeta({ localUpdatedAt: new Date().toISOString() });
        setSaveLabel(ok ? 'Sparat lokalt ✓' : 'Ej sparat – exportera backup');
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
        setSyncMessage('Kan inte synka förrän oläsbar lokal data är exporterad/åtgärdad.');
        return;
      }
      if (!navigator.onLine) {
        setSyncStatus('offline');
        setSyncMessage('Offline – använder lokal logg.');
        return;
      }

      setSyncStatus('checking');
      setSyncMessage('');
      const fetched = await fetchCloudState(uid);
      if (fetched.error) {
        setSyncStatus('error');
        setSyncMessage(`Kunde inte läsa molndata: ${fetched.error}`);
        return;
      }

      const local = stateRef.current;
      const localHasData = hasMeaningfulData(local);
      const alreadyMigrated = syncMetaRef.current.migratedUserIds.includes(uid);

      // Case A: Cloud is empty
      if (!fetched.row) {
        if (localHasData || !alreadyMigrated) {
          setPendingCloudRow(null);
          setSyncStatus('needs_migration');
          setSyncMessage('Bekräfta att du vill ladda upp din lokala logg till molnkontot.');
          return;
        }
        await pushNow(uid, true);
        return;
      }

      // Case B: Cloud has data
      const cloud = fetched.row.payload;
      const equal = canonicalJson(local) === canonicalJson(cloud);

      if (equal) {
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

      // Local not yet migrated and has real data that differs from cloud -> ask user!
      if (!alreadyMigrated && localHasData) {
        setPendingCloudRow(fetched.row);
        setSyncStatus('conflict');
        setSyncMessage('Både den här enheten och molnet innehåller data.');
        return;
      }

      // Already migrated with pending local changes -> push (with conflict check)
      if (alreadyMigrated && syncMetaRef.current.pendingSync) {
        if (
          syncMetaRef.current.lastCloudUpdatedAt &&
          fetched.row.updated_at !== syncMetaRef.current.lastCloudUpdatedAt
        ) {
          setPendingCloudRow(fetched.row);
          setSyncStatus('conflict');
          setSyncMessage('En annan enhet ändrade molndata medan du var offline.');
          return;
        }
        await pushNow(uid);
        return;
      }

      // Clean local (or brand-new device with empty local data) -> pull cloud safely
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
      setSyncMessage('Hämtade senaste data från molnet.');
    },
    [pushNow, updateSyncMeta],
  );

  // Subscribe to Supabase auth session
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) {
        void reconcileWithCloud(user.id);
      } else {
        setSyncStatus('signed_out');
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) {
        void reconcileWithCloud(user.id);
      } else {
        setPendingCloudRow(null);
        setSyncStatus('signed_out');
        setSyncMessage('');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [reconcileWithCloud]);

  // Day rollover + reconnect sync triggers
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
      if (userIdRef.current) {
        setSyncStatus('offline');
        setSyncMessage('Offline – ändringar sparas lokalt.');
      }
    };
    const onVisibility = () => {
      rollover();
      if (document.visibilityState === 'visible' && userIdRef.current && navigator.onLine) {
        if (syncMetaRef.current.pendingSync && syncMetaRef.current.migratedUserIds.includes(userIdRef.current)) {
          void pushNow(userIdRef.current);
        }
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
          days: {
            ...prev.days,
            [date]: { ...d, ex: { ...ex, [exId]: { ...cur, ...patch } } },
          },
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
          days: {
            ...prev.days,
            [date]: { ...d, ex: { ...ex, [exId]: { ...cur, sets } } },
          },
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
          days: {
            ...prev.days,
            [date]: { ...d, ex: { ...ex, [exId]: { ...cur, sets } } },
          },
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
        tests: {
          ...prev.tests,
          [stage]: { ...(prev.tests[stage] ?? {}), [field]: value },
        },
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
      setSaveLabel('Sparat lokalt ✓');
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
      setSaveLabel('Sparat lokalt ✓');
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
    setSaveLabel('Sparat lokalt ✓');
    schedulePush();
  }, [loadBlocked, rawUnreadable, schedulePush]);

  const handleSendMagicLink = useCallback(async (email: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return { ok: false, msg: 'Supabase är inte konfigurerat.' };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, msg: `Kunde inte skicka länk: ${error.message}` };
    return {
      ok: true,
      msg: 'Inloggningslänk skickad! Öppna e-postmeddelandet på din enhet och tryck på länken.',
    };
  }, []);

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
    setSyncMessage('Molndata laddat på denna enhet. Tidigare lokal data ligger i säkerhetskopian.');
  }, [pendingCloudRow, updateSyncMeta]);

  const handleChooseLocalOverCloud = useCallback(async () => {
    if (!userIdRef.current) return;
    if (
      !confirm(
        'Ersätta molndata med den lokala loggen på den här enheten? Exportera gärna lokal backup först.',
      )
    ) {
      return;
    }
    await pushNow(userIdRef.current, true);
  }, [pushNow]);

  const headerPillClass =
    syncStatus === 'idle'
      ? 'ok'
      : syncStatus === 'error' || syncStatus === 'conflict'
        ? 'err'
        : 'warn';

  const headerPillText =
    syncStatus === 'idle'
      ? 'Synkad'
      : syncStatus === 'syncing'
        ? 'Synkar…'
        : syncStatus === 'pending'
          ? 'Väntar på synk'
          : syncStatus === 'offline'
            ? 'Offline'
            : syncStatus === 'needs_migration'
              ? 'Migrera data'
              : syncStatus === 'conflict'
                ? 'Synkkonflikt'
                : syncStatus === 'error'
                  ? 'Synkfel'
                  : '';

  return (
    <div className="wrap">
      <header className="top">
        <div className="brand">
          <div className="mark" aria-hidden="true">
            50
          </div>
          <div>
            COMEBACK<span style={{ color: 'var(--accent)' }}>.</span>
            <div className="brand-sub">OLHEIM / THE RETURN</div>
          </div>
        </div>
        <div className="save" role="status">
          {userEmail && headerPillText ? (
            <button
              className={`sync-pill ${headerPillClass}`}
              onClick={() => setTab('more')}
              aria-label="Synkstatus – öppna Mer"
            >
              <span className="dot" aria-hidden="true" />
              {headerPillText}
            </button>
          ) : (
            saveLabel
          )}
        </div>
      </header>

      <nav className="nav" aria-label="Huvudmeny">
        {TABS.map(([id, ico, name]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              setTab(id);
              window.scrollTo(0, 0);
            }}
          >
            <span className="ico" aria-hidden="true">
              {ico}
            </span>
            {name}
          </button>
        ))}
      </nav>

      <main>
        {loadBlocked && (
          <div className="backup-alert" role="alert">
            <strong>Varning: befintlig data kunde inte laddas</strong>
            <div>{loadError}</div>
            <small>
              Appen skriver inte över din sparade nyckel (<code>{KEY}</code>) automatiskt.
              Exportera rådata först innan du importerar en backup eller återställer.
            </small>
            <div className="row">
              <button
                className="primary"
                onClick={() =>
                  rawUnreadable &&
                  downloadText(rawUnreadable, `comeback-raw-${today()}.txt`, 'text/plain')
                }
              >
                Exportera rådata
              </button>
              <button onClick={() => void copyText(rawUnreadable)}>Kopiera rådata</button>
              <button className="ghost" onClick={() => setTab('more')}>
                Öppna backup under Mer
              </button>
            </div>
          </div>
        )}

        {!storageOK && !loadBlocked && (
          <div className="backup-alert" role="alert">
            <strong>Lokal lagring otillgänglig</strong>
            <small>Exportera backup under Mer så att du inte tappar dagens ändringar.</small>
          </div>
        )}

        {tab !== 'more' && (syncStatus === 'needs_migration' || syncStatus === 'conflict') && (
          <div className={`sync-banner ${syncStatus === 'conflict' ? 'warn' : ''}`}>
            <span>
              {syncStatus === 'needs_migration'
                ? 'Inloggad! Bekräfta migrering av din lokala logg till molnet.'
                : 'Synkkonflikt upptäckt – välj vilken version som ska gälla.'}
            </span>
            <button className="primary" onClick={() => setTab('more')}>
              Granska under Mer
            </button>
          </div>
        )}

        {tab === 'today' && (
          <TodayView
            state={state}
            selected={selected}
            onSelectDate={setSelected}
            onTab={(t) => {
              setTab(t);
              window.scrollTo(0, 0);
            }}
            onUpdateDay={handleUpdateDay}
          />
        )}

        {tab === 'training' && (
          <TrainingView
            state={state}
            selected={selected}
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
            onSelectDate={setSelected}
            onUpdateDay={handleUpdateDay}
            onUpdateMeal={handleUpdateMeal}
          />
        )}

        {tab === 'progress' && (
          <ProgressView
            state={state}
            onUpdateTest={handleUpdateTest}
            onUpdateWeek={handleUpdateWeek}
            onOpenDate={(d) => {
              setSelected(d);
              setTab('training');
              window.scrollTo(0, 0);
            }}
          />
        )}

        {tab === 'more' && (
          <MoreView
            state={state}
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

      <footer className="foot">
        COMEBACK / 12 veckor · Ditt program, din takt. Data sparas lokalt
        {userEmail ? ' och synkas privat med ditt konto.' : ' i den här webbläsaren.'}
      </footer>
    </div>
  );
}
