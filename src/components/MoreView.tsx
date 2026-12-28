import { useRef, useState } from 'react';
import { GAME_CONFIG, type RewardRates } from '../config/gameConfig';
import { aims, blocks, days, schedule, workouts } from '../data/program';
import type { Dict } from '../i18n';
import { add, dow, fmtDateTime, today, validDate } from '../lib/date';
import { getEffectiveRewardRates } from '../lib/gameEngine';
import type { AppPrefs } from '../lib/prefs';
import {
  clearSafety,
  copyText,
  downloadText,
  readMeta,
  readSafety,
  writeMeta,
} from '../lib/storage';
import { isSupabaseConfigured } from '../lib/supabase';
import { summarizeBackup, validateBackup } from '../lib/validation';
import type {
  AppState,
  BackupSummary,
  CloudRow,
  SyncMeta,
  SyncStatus,
  TabId,
} from '../types/state';

interface PendingImport {
  data: AppState;
  source: 'file' | 'paste';
  summary: BackupSummary;
}

interface MoreViewProps {
  state: AppState;
  dict: Dict;
  prefs: AppPrefs;
  onUpdatePrefs: (patch: Partial<AppPrefs>) => void;
  canInstall: boolean;
  isInstalled: boolean;
  onInstallApp: () => Promise<void>;
  onNavigate: (tab: TabId) => void;
  syncStatus: SyncStatus;
  syncMeta: SyncMeta;
  syncMessage: string;
  userEmail: string | null;
  pendingCloudRow: CloudRow | null;
  onChangeStart: (date: string) => void;
  onChangeTryout: (date: string) => void;
  onChangeDiet: (diet: 0 | 1) => void;
  onToggleWorkWeek: (date: string, checked: boolean) => void;
  onUpdateRewardRates: (rates: Partial<RewardRates> | null) => void;
  onOpenCharacterCreator: () => void;
  onApplyImport: (data: AppState) => boolean;
  onRestoreSafety: (raw: string) => boolean;
  onResetAll: () => void;
  onSendMagicLink: (email: string) => Promise<{ ok: boolean; msg: string }>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onMigrateLocalToCloud: () => Promise<void>;
  onChooseCloudOverLocal: () => Promise<void>;
  onChooseLocalOverCloud: () => Promise<void>;
}

export function MoreView({
  state,
  dict,
  prefs,
  onUpdatePrefs,
  canInstall,
  isInstalled,
  onInstallApp,
  onNavigate,
  syncStatus,
  syncMeta,
  syncMessage,
  userEmail,
  pendingCloudRow,
  onChangeStart,
  onChangeTryout,
  onChangeDiet,
  onToggleWorkWeek,
  onUpdateRewardRates,
  onOpenCharacterCreator,
  onApplyImport,
  onRestoreSafety,
  onResetAll,
  onSendMagicLink,
  onSignOut,
  onSyncNow,
  onMigrateLocalToCloud,
  onChooseCloudOverLocal,
  onChooseLocalOverCloud,
}: MoreViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const rawRef = useRef<HTMLTextAreaElement | null>(null);

  const [emailInput, setEmailInput] = useState(userEmail ?? '');
  const [authMsg, setAuthMsg] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [pasteText, setPasteText] = useState('');
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [backupMsg, setBackupMsg] = useState('');
  const [backupMsgErr, setBackupMsgErr] = useState(false);
  const [, bumpSafety] = useState(0);

  const meta = readMeta();
  const safety = readSafety();
  const rewardRates = getEffectiveRewardRates(state);
  const currentJson = JSON.stringify(state, null, 2);
  const localSummary = summarizeBackup(state);
  const cloudSummary = pendingCloudRow ? summarizeBackup(pendingCloudRow.payload) : null;

  const setMsg = (msg: string, isErr = false) => {
    setBackupMsg(msg);
    setBackupMsgErr(isErr);
  };

  const stageImport = (raw: string, source: 'file' | 'paste') => {
    const text = raw.trim();
    if (!text) {
      setMsg('Klistra in JSON eller välj en backupfil först.', true);
      return;
    }
    if (text.length > 5e6) {
      setMsg('Backupen är för stor (max 5 MB).', true);
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      setMsg(`Ogiltig JSON: ${err instanceof Error ? err.message : 'okänt fel'}`, true);
      return;
    }
    const check = validateBackup(parsed);
    if (!check.ok) {
      setMsg(`Ogiltigt backupformat: ${check.error}`, true);
      return;
    }
    const data = parsed as AppState;
    setPendingImport({ data, source, summary: summarizeBackup(data) });
    setMsg('', false);
  };

  const handleExport = () => {
    const filename = `comeback-backup-${today()}.json`;
    downloadText(currentJson, filename);
    writeMeta({ lastExportAt: new Date().toISOString() });
    setMsg(`Backupfil skapad (${filename}).`);
  };

  const handleCopyJson = async () => {
    const ok = await copyText(currentJson);
    if (ok) {
      writeMeta({ lastExportAt: new Date().toISOString() });
      setMsg('JSON kopierad till urklipp.');
    } else {
      setMsg('Kunde inte kopiera automatiskt. Öppna "Visa / kopiera JSON manuellt" nedan.', true);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setAuthMsg('Ange en giltig e-postadress.');
      return;
    }
    setAuthBusy(true);
    setAuthMsg('');
    const res = await onSendMagicLink(cleaned);
    setAuthMsg(res.msg);
    setAuthBusy(false);
  };

  return (
    <div className="section-enter">
      <div className="eyebrow" style={{ marginTop: 12 }}>
        {dict.more.eyebrow}
      </div>
      <h1 className="headline-enter">{dict.more.title}</h1>

      {/* Stage 3: Language, Reduce Motion, PWA Install, Progress shortcut */}
      <section className="section card stack">
        <h2>{dict.more.appearanceTitle}</h2>
        <div className="row">
          <strong style={{ fontSize: 14 }}>{dict.more.languageLabel}</strong>
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className={prefs.lang === 'sv' ? 'primary' : 'ghost'}
              onClick={() => onUpdatePrefs({ lang: 'sv' })}
            >
              Svenska
            </button>
            <button
              type="button"
              className={prefs.lang === 'en' ? 'primary' : 'ghost'}
              onClick={() => onUpdatePrefs({ lang: 'en' })}
            >
              English
            </button>
          </div>
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={prefs.reduceMotion}
            onChange={(e) => onUpdatePrefs({ reduceMotion: e.target.checked })}
          />
          <div>
            <div>{dict.more.reduceMotionLabel}</div>
            <small>{dict.more.reduceMotionHint}</small>
          </div>
        </label>

        <div className="row">
          <button type="button" onClick={() => onNavigate('progress')} style={{ flex: 1 }}>
            {dict.more.openProgressBtn} →
          </button>
          <button type="button" onClick={() => onNavigate('arcade')}>
            🎮 {dict.game.openArcade}
          </button>
        </div>
        <button type="button" className="ghost" onClick={onOpenCharacterCreator}>
          {state.game?.character && !state.game.character.skipped
            ? dict.game.editCharBtn
            : dict.game.createCharBtn}
        </button>

        {isInstalled ? (
          <span className="tag">{dict.more.installedBadge}</span>
        ) : (
          canInstall && (
            <div className="backup-preview">
              <strong>{dict.more.installTitle}</strong>
              <small>{dict.more.installBody}</small>
              <button
                type="button"
                className="primary"
                onClick={() => void onInstallApp()}
              >
                {dict.more.installBtn}
              </button>
            </div>
          )
        )}
      </section>

      {/* Stage 2: Account & Cloud Sync */}
      <section className="section card stack">
        <h2>{dict.more.accountTitle}</h2>
        {!isSupabaseConfigured ? (
          <p>{dict.more.accountNotConfigured}</p>
        ) : !userEmail ? (
          <>
            <p>{dict.more.accountSignedOut}</p>
            <form onSubmit={handleMagicLink} className="stack">
              <label>
                {dict.more.emailLabel}
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="din@epost.se"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                />
              </label>
              <div className="row">
                <button className="primary" type="submit" disabled={authBusy}>
                  {authBusy ? dict.more.sending : dict.more.sendLink}
                </button>
              </div>
            </form>
            {authMsg && <small style={{ color: 'var(--accent)', fontWeight: 700 }}>{authMsg}</small>}
          </>
        ) : (
          <>
            <div className="row">
              <div>
                <strong>{userEmail}</strong>
                <div className="muted">
                  {syncMeta.lastSyncedAt
                    ? dict.more.lastSynced(fmtDateTime(syncMeta.lastSyncedAt))
                    : dict.more.notSyncedYet}
                </div>
              </div>
              <span
                className={`sync-pill ${
                  syncStatus === 'idle'
                    ? 'ok'
                    : syncStatus === 'error' || syncStatus === 'conflict'
                      ? 'err'
                      : 'warn'
                }`}
              >
                <span className="dot" aria-hidden="true" />
                {syncStatus === 'idle'
                  ? dict.sync.synced
                  : syncStatus === 'syncing'
                    ? dict.sync.syncing
                    : syncStatus === 'checking'
                      ? dict.sync.checking
                      : syncStatus === 'pending'
                        ? dict.sync.pending
                        : syncStatus === 'offline'
                          ? dict.sync.offline
                          : syncStatus === 'needs_migration'
                            ? dict.sync.needsMigration
                            : syncStatus === 'conflict'
                              ? dict.sync.conflict
                              : dict.sync.error}
              </span>
            </div>

            {syncMessage && <small>{syncMessage}</small>}

            {syncStatus === 'needs_migration' && (
              <div className="backup-preview">
                <h3>{dict.more.migrateTitle}</h3>
                <small>{dict.more.migrateBody}</small>
                <div className="backup-stats">
                  <div>
                    <strong>{localSummary.loggedDays}</strong>{dict.progress.history}
                  </div>
                  <div>
                    <strong>{localSummary.completed}</strong>{dict.today.statsSessions}
                  </div>
                  <div>
                    <strong>{localSummary.mealsDone}</strong>{dict.today.statsMeals}
                  </div>
                  <div>
                    <strong>{localSummary.weekCount}</strong>{dict.progress.weeklyLog}
                  </div>
                </div>
                <div className="row">
                  <button className="primary" onClick={() => void onMigrateLocalToCloud()}>
                    {dict.more.migrateConfirm}
                  </button>
                  <button className="ghost" onClick={handleExport}>
                    {dict.more.exportFirst}
                  </button>
                </div>
              </div>
            )}

            {syncStatus === 'conflict' && pendingCloudRow && cloudSummary && (
              <div className="backup-alert">
                <strong>{dict.more.conflictTitle}</strong>
                <small>{dict.more.conflictBody}</small>
                <div className="backup-stats">
                  <div>
                    <strong>Local</strong>
                    {localSummary.loggedDays} d · {localSummary.completed} pass ·{' '}
                    {localSummary.mealsDone} meals
                  </div>
                  <div>
                    <strong>Cloud ({fmtDateTime(pendingCloudRow.updated_at)})</strong>
                    {cloudSummary.loggedDays} d · {cloudSummary.completed} pass ·{' '}
                    {cloudSummary.mealsDone} meals
                  </div>
                </div>
                <div className="row">
                  <button className="primary" onClick={() => void onChooseCloudOverLocal()}>
                    {dict.more.useCloud}
                  </button>
                  <button onClick={() => void onChooseLocalOverCloud()}>
                    {dict.more.useLocal}
                  </button>
                  <button className="ghost" onClick={handleExport}>
                    {dict.more.exportLocalJson}
                  </button>
                </div>
              </div>
            )}

            <div className="row">
              {syncStatus !== 'needs_migration' && syncStatus !== 'conflict' && (
                <button
                  onClick={() => void onSyncNow()}
                  disabled={syncStatus === 'syncing' || syncStatus === 'checking'}
                >
                  {dict.more.syncNow}
                </button>
              )}
              <button className="ghost" onClick={() => void onSignOut()}>
                {dict.more.signOut}
              </button>
            </div>
            <small>{dict.more.signOutHint}</small>
          </>
        )}
      </section>

      <section className="section card stack">
        <h2>{dict.game.settingsTitle}</h2>
        <p>{dict.game.settingsSub}</p>
        <div className="grid">
          <label>
            {dict.game.dailyFreeLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.dailyFreeMinutes}
              onChange={(e) =>
                onUpdateRewardRates({ dailyFreeMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </label>
          <label>
            {dict.game.maxCapLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.maxEarnedMinutes}
              onChange={(e) =>
                onUpdateRewardRates({ maxEarnedMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </label>
          <label>
            {dict.game.sessionMinLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.trainingSessionMinutes}
              onChange={(e) =>
                onUpdateRewardRates({
                  trainingSessionMinutes: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
          <label>
            {dict.game.mobilityMinLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.mobilityRehabMinutes}
              onChange={(e) =>
                onUpdateRewardRates({
                  mobilityRehabMinutes: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
          <label>
            {dict.game.appMinLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.tailoredApplicationMinutes}
              onChange={(e) =>
                onUpdateRewardRates({
                  tailoredApplicationMinutes: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
          <label>
            {dict.game.focusMinLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.focusSessionMinutes}
              onChange={(e) =>
                onUpdateRewardRates({
                  focusSessionMinutes: Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </label>
          <label>
            {dict.game.choreMinLabel}
            <input
              type="number"
              min="0"
              value={rewardRates.choreMinutes}
              onChange={(e) =>
                onUpdateRewardRates({ choreMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </label>
        </div>
        <div className="row">
          <button
            type="button"
            className="ghost"
            onClick={() => onUpdateRewardRates({ ...GAME_CONFIG.rewardDefaults })}
          >
            {dict.game.resetDefaults}
          </button>
        </div>
      </section>

      <section className="section card stack">
        <h2>{dict.more.programSettings}</h2>
        <p>{dict.more.programSettingsBody}</p>
        <label>
          {dict.more.startDate}
          <input
            type="date"
            value={state.start}
            onChange={(e) => {
              const v = e.target.value;
              if (!validDate(v)) return;
              if (dow(v) !== 0) {
                alert('Välj en måndag som startdatum.');
                return;
              }
              if (
                Object.keys(state.days).length > 0 &&
                !confirm(
                  'Ändra planens startdatum? Datumloggarna behålls, men planens veckor flyttas.',
                )
              ) {
                return;
              }
              onChangeStart(v);
            }}
          />
        </label>
        <label>
          {dict.more.tryoutDate}
          <input
            type="date"
            value={state.tryout}
            onChange={(e) => onChangeTryout(validDate(e.target.value) ? e.target.value : '')}
          />
        </label>
        <small>{dict.more.tryoutHint}</small>
        <label>
          {dict.more.defaultDiet}
          <select
            value={state.diet}
            onChange={(e) => onChangeDiet(Number(e.target.value) === 1 ? 1 : 0)}
          >
            <option value={0}>{dict.food.meatOption}</option>
            <option value={1}>{dict.food.fishOption}</option>
          </select>
        </label>
        <h3>{dict.more.workWeeks}</h3>
        <p>{dict.more.workWeeksBody}</p>
        <div className="grid">
          {Array.from({ length: 12 }, (_, k) => {
            const d = add(state.start, k * 7);
            return (
              <label key={d} className="check-row">
                <input
                  type="checkbox"
                  checked={state.workWeeks.includes(d)}
                  onChange={(e) => onToggleWorkWeek(d, e.target.checked)}
                />
                {dict.progress.week(k + 1)} · {d.slice(5)}
              </label>
            );
          })}
        </div>
      </section>

      <section className="section card stack">
        <h2>{dict.more.weeklyStructure}</h2>
        {schedule.map((id, k) => (
          <div key={id} className="row">
            <strong>
              {days[k]} · {workouts[id].name}
            </strong>
            <small>{workouts[id].time}</small>
          </div>
        ))}
        <p>{dict.more.sundayKorpenNote}</p>
      </section>

      <section className="section card stack">
        <h2>{dict.more.progressionTitle}</h2>
        {blocks.map((b, k) => (
          <div key={b}>
            <span className="eyebrow">
              Block {k + 1} · {k * 4 + 1}–{k * 4 + 4}
            </span>
            <h3>{b}</h3>
            <p>{aims[k]}</p>
          </div>
        ))}
      </section>

      <section className="section card stack">
        <h2>{dict.more.coachRules}</h2>
        <p>{dict.more.coachRulesP1}</p>
        <p>{dict.more.coachRulesP2}</p>
      </section>

      {/* Stage 1: Backup & Restore */}
      <section className="section card stack">
        <h2>{dict.more.backupTitle}</h2>
        <p>{dict.more.backupBody}</p>
        <small>
          {meta.lastExportAt
            ? dict.more.lastExport(fmtDateTime(meta.lastExportAt))
            : dict.more.noExportYet}
        </small>
        <div className="row">
          <button className="primary" onClick={handleExport}>
            {dict.more.exportFile}
          </button>
          <button onClick={() => void handleCopyJson()}>{dict.more.copyJson}</button>
          <button onClick={() => fileRef.current?.click()}>{dict.more.importFile}</button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json,text/plain"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (file.size > 5e6) {
              setMsg('Filen är för stor (max 5 MB).', true);
              return;
            }
            try {
              const text = await file.text();
              stageImport(text, 'file');
            } catch (err) {
              setMsg(`Kunde inte läsa filen: ${err instanceof Error ? err.message : ''}`, true);
            }
          }}
        />
        <details>
          <summary className="muted" style={{ cursor: 'pointer' }}>
            {dict.more.manualJson}
          </summary>
          <div className="stack" style={{ marginTop: 8 }}>
            <small>{dict.more.manualJsonHint}</small>
            <textarea
              ref={rawRef}
              className="json-box"
              readOnly
              value={currentJson}
              aria-label={dict.more.manualJson}
            />
            <div className="row">
              <button
                className="ghost"
                onClick={() => {
                  const ta = rawRef.current;
                  if (!ta) return;
                  ta.focus();
                  ta.select();
                  ta.setSelectionRange(0, ta.value.length);
                  setMsg('All JSON markerad – välj Kopiera.');
                }}
              >
                {dict.more.selectAll}
              </button>
            </div>
          </div>
        </details>

        <div className="stack" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <h3>{dict.more.pasteTitle}</h3>
          <small>{dict.more.pasteHint}</small>
          <textarea
            className="json-box"
            placeholder='{"version": 1, "start": "2026-01-05", ...}'
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            aria-label={dict.more.pasteTitle}
          />
          <div className="row">
            <button className="primary" onClick={() => stageImport(pasteText, 'paste')}>
              {dict.more.reviewJson}
            </button>
            {pasteText && (
              <button
                className="ghost"
                onClick={() => {
                  setPasteText('');
                  setPendingImport(null);
                  setMsg('');
                }}
              >
                {dict.more.clearText}
              </button>
            )}
          </div>
        </div>

        {backupMsg && (
          <div className={`backup-msg ${backupMsgErr ? 'err' : ''}`} role="status">
            {backupMsg}
          </div>
        )}

        {pendingImport && (
          <div className="backup-preview" role="region" aria-label={dict.more.previewTitle}>
            <h3>{dict.more.previewTitle}</h3>
            <small>
              {pendingImport.data.start} ·{' '}
              {pendingImport.data.diet === 1 ? dict.food.fishOption : dict.food.meatOption}
            </small>
            <div className="backup-stats">
              <div>
                <strong>{pendingImport.summary.loggedDays}</strong>{dict.progress.history} (
                {pendingImport.summary.dayCount})
              </div>
              <div>
                <strong>{pendingImport.summary.completed}</strong>{dict.today.statsSessions}
              </div>
              <div>
                <strong>{pendingImport.summary.mealsDone}</strong>{dict.today.statsMeals}
              </div>
              <div>
                <strong>{pendingImport.summary.weekCount}</strong>{dict.progress.weeklyLog}
              </div>
            </div>
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  const ok = onApplyImport(pendingImport.data);
                  if (ok) {
                    setPendingImport(null);
                    setPasteText('');
                    bumpSafety((n) => n + 1);
                    setMsg('Backup importerad. Din tidigare logg sparades som säkerhetskopia.');
                  } else {
                    setMsg('Kunde inte spara importerad backup.', true);
                  }
                }}
              >
                {dict.more.confirmImport}
              </button>
              <button
                className="ghost"
                onClick={() => {
                  setPendingImport(null);
                  setMsg('Import avbruten.');
                }}
              >
                {dict.more.cancel}
              </button>
            </div>
          </div>
        )}

        {safety && (
          <div className="backup-safety">
            <strong>{dict.more.safetyTitle}</strong>
            <small>
              {safety.meta.reason || 'Backup'} · {fmtDateTime(safety.meta.savedAt)}
              {safety.summary
                ? ` · ${safety.summary.loggedDays} d, ${safety.summary.completed} pass`
                : ''}
            </small>
            <div className="row">
              {safety.valid && (
                <button
                  onClick={() => {
                    if (!confirm('Återställa säkerhetskopian?')) return;
                    const ok = onRestoreSafety(safety.raw);
                    bumpSafety((n) => n + 1);
                    setMsg(ok ? 'Säkerhetskopia återställd.' : 'Kunde inte återställa.', !ok);
                  }}
                >
                  {dict.more.restoreSafety}
                </button>
              )}
              <button
                className="ghost"
                onClick={() => downloadText(safety.raw, `comeback-safety-backup-${today()}.json`)}
              >
                {dict.more.exportSafety}
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (!confirm('Ta bort säkerhetskopian permanent?')) return;
                  clearSafety();
                  bumpSafety((n) => n + 1);
                  setMsg('Säkerhetskopia borttagen.');
                }}
              >
                {dict.more.deleteSafety}
              </button>
            </div>
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <div className="row">
            <button
              className="danger"
              onClick={() => {
                if (!confirm('Radera alla loggar? En säkerhetskopia sparas först.')) return;
                onResetAll();
                setPendingImport(null);
                setPasteText('');
                bumpSafety((n) => n + 1);
                setMsg('Alla aktiva loggar rensade. Tidigare data ligger i säkerhetskopian.');
              }}
            >
              {dict.more.resetAll}
            </button>
          </div>
          <small>{dict.more.resetHint}</small>
        </div>
      </section>
    </div>
  );
}
