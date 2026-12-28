import { useRef, useState } from 'react';
import { aims, blocks, days, schedule, workouts } from '../data/program';
import { add, dow, fmtDateTime, today, validDate } from '../lib/date';
import {
  KEY,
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
} from '../types/state';

interface PendingImport {
  data: AppState;
  source: 'file' | 'paste';
  summary: BackupSummary;
}

interface MoreViewProps {
  state: AppState;
  syncStatus: SyncStatus;
  syncMeta: SyncMeta;
  syncMessage: string;
  userEmail: string | null;
  pendingCloudRow: CloudRow | null;
  onChangeStart: (date: string) => void;
  onChangeTryout: (date: string) => void;
  onChangeDiet: (diet: 0 | 1) => void;
  onToggleWorkWeek: (date: string, checked: boolean) => void;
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
  syncStatus,
  syncMeta,
  syncMessage,
  userEmail,
  pendingCloudRow,
  onChangeStart,
  onChangeTryout,
  onChangeDiet,
  onToggleWorkWeek,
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
    <>
      <div className="eyebrow">Inställningar &amp; program</div>
      <h1>Mer.</h1>

      {/* Stage 2: Account & Cloud Sync */}
      <section className="section card stack">
        <h2>Konto &amp; molnsynk</h2>
        {!isSupabaseConfigured ? (
          <>
            <p>
              Molnsynk är inte konfigurerat i den här miljön ännu. Appen fungerar fullt lokalt i
              webbläsaren och all data ligger kvar i <code>{KEY}</code>.
            </p>
            <small>
              För att aktivera inloggning med e-postlänk och privat molnsynk: skapa ett
              Supabase-projekt, kör <code>supabase/migrations/0001_init.sql</code> och lägg till{' '}
              <code>VITE_SUPABASE_URL</code> och <code>VITE_SUPABASE_ANON_KEY</code> i Vercel.
            </small>
          </>
        ) : !userEmail ? (
          <>
            <p>
              Logga in med en engångslänk via e-post (magic link) för att synka din logg privat
              mellan enheter. Appen fungerar offline och även utan konto.
            </p>
            <form onSubmit={handleMagicLink} className="stack">
              <label>
                E-postadress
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
                  {authBusy ? 'Skickar…' : 'Skicka magisk länk'}
                </button>
              </div>
            </form>
            {authMsg && <small style={{ color: 'var(--accent)', fontWeight: 650 }}>{authMsg}</small>}
          </>
        ) : (
          <>
            <div className="row">
              <div>
                <strong>{userEmail}</strong>
                <div className="muted">
                  {syncMeta.lastSyncedAt
                    ? `Senast synkad: ${fmtDateTime(syncMeta.lastSyncedAt)}`
                    : 'Inte synkad ännu'}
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
                  ? 'Synkad'
                  : syncStatus === 'syncing'
                    ? 'Synkar…'
                    : syncStatus === 'checking'
                      ? 'Kontrollerar…'
                      : syncStatus === 'pending'
                        ? 'Väntar på synk'
                        : syncStatus === 'offline'
                          ? 'Offline'
                          : syncStatus === 'needs_migration'
                            ? 'Bekräfta migrering'
                            : syncStatus === 'conflict'
                              ? 'Konflikt'
                              : 'Synkfel'}
              </span>
            </div>

            {syncMessage && <small>{syncMessage}</small>}

            {syncStatus === 'needs_migration' && (
              <div className="backup-preview">
                <h3>Migrera lokal data till ditt konto</h3>
                <small>
                  Ditt molnkonto är tomt. Vill du ladda upp din nuvarande lokala logg? Originalet
                  behålls i webbläsaren och en säkerhetskopia skapas innan uppladdning.
                </small>
                <div className="backup-stats">
                  <div>
                    <strong>{localSummary.loggedDays}</strong>Loggade dagar
                  </div>
                  <div>
                    <strong>{localSummary.completed}</strong>Klara pass
                  </div>
                  <div>
                    <strong>{localSummary.mealsDone}</strong>Markerade måltider
                  </div>
                  <div>
                    <strong>{localSummary.weekCount}</strong>Veckologgar ·{' '}
                    {localSummary.testStages.length} tester
                  </div>
                </div>
                <div className="row">
                  <button className="primary" onClick={() => void onMigrateLocalToCloud()}>
                    Migrera &amp; aktivera synk
                  </button>
                  <button className="ghost" onClick={handleExport}>
                    Exportera backup först
                  </button>
                </div>
              </div>
            )}

            {syncStatus === 'conflict' && pendingCloudRow && cloudSummary && (
              <div className="backup-alert">
                <strong>Välj vilken version som ska gälla</strong>
                <small>
                  Både din enhet och molnet har ändringar som skiljer sig åt. Inget skrivs över
                  automatiskt.
                </small>
                <div className="backup-stats">
                  <div>
                    <strong>Lokal enhet</strong>
                    {localSummary.loggedDays} dagar · {localSummary.completed} klara pass ·{' '}
                    {localSummary.mealsDone} måltider
                  </div>
                  <div>
                    <strong>Moln ({fmtDateTime(pendingCloudRow.updated_at)})</strong>
                    {cloudSummary.loggedDays} dagar · {cloudSummary.completed} klara pass ·{' '}
                    {cloudSummary.mealsDone} måltider
                  </div>
                </div>
                <div className="row">
                  <button className="primary" onClick={() => void onChooseCloudOverLocal()}>
                    Använd molndata (spara lokal backup)
                  </button>
                  <button onClick={() => void onChooseLocalOverCloud()}>
                    Ersätt moln med lokal data
                  </button>
                  <button className="ghost" onClick={handleExport}>
                    Exportera lokal JSON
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
                  Synka nu
                </button>
              )}
              <button className="ghost" onClick={() => void onSignOut()}>
                Logga ut
              </button>
            </div>
            <small>
              Utloggning tar inte bort din lokala data. Endast ditt konto kan läsa/skriva dina
              rader (Supabase Row-Level Security).
            </small>
          </>
        )}
      </section>

      <section className="section card stack">
        <h2>Programinställningar</h2>
        <p>
          Programveckorna börjar på måndagar. Förinställt datum är måndagen i innevarande vecka.
          Ändra det om du inte startar den här veckan. Datumloggarna behålls.
        </p>
        <label>
          Startdatum (måndag)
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
          Provträning (valfritt)
          <input
            type="date"
            value={state.tryout}
            onChange={(e) => onChangeTryout(validDate(e.target.value) ? e.target.value : '')}
          />
        </label>
        <small>Datumet sparas som referens men ändrar inte automatiskt träningsschemat.</small>
        <label>
          Standardkost
          <select
            value={state.diet}
            onChange={(e) => onChangeDiet(Number(e.target.value) === 1 ? 1 : 0)}
          >
            <option value={0}>A · Kött / fågel</option>
            <option value={1}>B · Pescetariskt</option>
          </select>
        </label>
        <h3>Arbetsveckor</h3>
        <p>
          Markera veckor då du vill få en påminnelse om att anpassa träningsvolymen efter tid och
          återhämtning.
        </p>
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
                Vecka {k + 1} · {d.slice(5)}
              </label>
            );
          })}
        </div>
      </section>

      <section className="section card stack">
        <h2>Veckostruktur</h2>
        {schedule.map((id, k) => (
          <div key={id} className="row">
            <strong>
              {days[k]} · {workouts[id].name}
            </strong>
            <small>{workouts[id].time}</small>
          </div>
        ))}
        <p>
          Söndag kan bytas till Korpen 3x3 genom att välja det passet på söndagens datum under
          fliken Träning.
        </p>
      </section>

      <section className="section card stack">
        <h2>12 veckors progression</h2>
        {blocks.map((b, k) => (
          <div key={b}>
            <span className="eyebrow">
              Block {k + 1} · vecka {k * 4 + 1}–{k * 4 + 4}
            </span>
            <h3>{b}</h3>
            <p>{aims[k]}</p>
          </div>
        ))}
      </section>

      <section className="section card stack">
        <h2>Coach-regler &amp; säkerhet</h2>
        <p>
          Vecka 1–4 anger smärta på max 3/10 och fokus på kontroll. Följ vilan som står vid
          respektive övning, bland annat 2 minuter mellan Mid-Thigh Pull-set och 90 sekunder
          mellan ansatshopp.
        </p>
        <p>
          Avbryt övningar som ger skarp eller tilltagande smärta. Anpassa hoppbelastning och
          progression efter hur fotled och knä svarar; öka inte enbart för att kalendern byter
          block.
        </p>
      </section>

      {/* Stage 1: Backup & Restore */}
      <section className="section card stack">
        <h2>Backup &amp; integritet</h2>
        <p>
          Dina uppgifter ligger alltid lokalt i webbläsaren (nyckel <code>{KEY}</code>). Exportera
          regelbundet så att du alltid har en fristående säkerhetskopia.
        </p>
        <small>
          {meta.lastExportAt
            ? `Senast exporterad: ${fmtDateTime(meta.lastExportAt)}`
            : 'Ingen export registrerad från den här enheten ännu.'}
        </small>
        <div className="row">
          <button className="primary" onClick={handleExport}>
            Exportera backup (JSON)
          </button>
          <button onClick={() => void handleCopyJson()}>Kopiera JSON</button>
          <button onClick={() => fileRef.current?.click()}>Importera fil</button>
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
          <summary className="muted">Visa / kopiera JSON manuellt</summary>
          <div className="stack" style={{ marginTop: 8 }}>
            <small>Praktiskt på mobilen om nedladdning eller urklipp krånglar.</small>
            <textarea
              ref={rawRef}
              className="json-box"
              readOnly
              value={currentJson}
              aria-label="Exporterad JSON"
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
                Markera allt
              </button>
            </div>
          </div>
        </details>

        <div className="stack" style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <h3>Importera inklistrad JSON</h3>
          <small>
            Klistra in en hel backup-JSON nedan. Den kontrolleras och visas som en
            förhandsgranskning innan något ersätts.
          </small>
          <textarea
            className="json-box"
            placeholder='{"version": 1, "start": "2026-01-05", ...}'
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            aria-label="Klistra in backup-JSON"
          />
          <div className="row">
            <button className="primary" onClick={() => stageImport(pasteText, 'paste')}>
              Granska JSON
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
                Rensa textfält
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
          <div className="backup-preview" role="region" aria-label="Förhandsgranskning av backup">
            <h3>Granska backup före import</h3>
            <small>
              Källa: {pendingImport.source === 'paste' ? 'Inklistrad JSON' : 'Vald fil'} ·
              Startdatum: <strong>{pendingImport.data.start}</strong> · Kost:{' '}
              {pendingImport.data.diet === 1 ? 'B · Pescetariskt' : 'A · Kött / fågel'}
              {pendingImport.data.tryout ? ` · Provträning: ${pendingImport.data.tryout}` : ''}
            </small>
            <div className="backup-stats">
              <div>
                <strong>{pendingImport.summary.loggedDays}</strong>Loggade dagar (
                {pendingImport.summary.dayCount} poster)
              </div>
              <div>
                <strong>{pendingImport.summary.completed}</strong>Klara pass
              </div>
              <div>
                <strong>{pendingImport.summary.mealsDone}</strong>Markerade måltider
              </div>
              <div>
                <strong>{pendingImport.summary.weekCount}</strong>Veckologgar ·{' '}
                {pendingImport.summary.testStages.length} testtillfällen
              </div>
            </div>
            <small>
              {pendingImport.summary.firstDate
                ? `Datumintervall i backup: ${pendingImport.summary.firstDate} – ${pendingImport.summary.lastDate}`
                : 'Inga dagposter i denna backup.'}
            </small>
            <small>
              Din nuvarande logg sparas automatiskt som en säkerhetskopia innan ersättning.
            </small>
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  const ok = onApplyImport(pendingImport.data);
                  if (ok) {
                    setPendingImport(null);
                    setPasteText('');
                    bumpSafety((n) => n + 1);
                    setMsg('Backup importerad. Din tidigare logg sparades som säkerhetskopia nedan.');
                  } else {
                    setMsg(
                      'Kunde inte spara importerad backup (lagring full eller blockerad). Tidigare data är kvar.',
                      true,
                    );
                  }
                }}
              >
                Bekräfta &amp; ersätt logg
              </button>
              <button
                className="ghost"
                onClick={() => {
                  setPendingImport(null);
                  setMsg('Import avbruten. Inga data ändrades.');
                }}
              >
                Avbryt
              </button>
            </div>
          </div>
        )}

        {safety && (
          <div className="backup-safety">
            <strong>Säkerhetskopia sparad i webbläsaren</strong>
            <small>
              {safety.meta.reason || 'Tidigare data'} · {fmtDateTime(safety.meta.savedAt)}
              {safety.summary
                ? ` · ${safety.summary.loggedDays} loggade dagar, ${safety.summary.completed} klara pass`
                : safety.valid
                  ? ''
                  : ' · (Rådata)'}
            </small>
            <div className="row">
              {safety.valid && (
                <button
                  onClick={() => {
                    if (
                      !confirm(
                        'Återställa säkerhetskopian? Nuvarande data läggs istället i säkerhetskopian så att du kan ångra.',
                      )
                    ) {
                      return;
                    }
                    const ok = onRestoreSafety(safety.raw);
                    bumpSafety((n) => n + 1);
                    setMsg(ok ? 'Säkerhetskopia återställd.' : 'Kunde inte återställa.', !ok);
                  }}
                >
                  Återställ säkerhetskopia
                </button>
              )}
              <button
                className="ghost"
                onClick={() => downloadText(safety.raw, `comeback-safety-backup-${today()}.json`)}
              >
                Exportera säkerhetskopia
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (!confirm('Ta bort säkerhetskopian permanent? Din aktiva logg påverkas inte.')) {
                    return;
                  }
                  clearSafety();
                  bumpSafety((n) => n + 1);
                  setMsg('Säkerhetskopia borttagen.');
                }}
              >
                Ta bort säkerhetskopia
              </button>
            </div>
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <div className="row">
            <button
              className="danger"
              onClick={() => {
                if (
                  !confirm(
                    'Radera alla loggar och inställningar på denna enhet? En säkerhetskopia sparas automatiskt här nedan innan rensning.',
                  )
                ) {
                  return;
                }
                onResetAll();
                setPendingImport(null);
                setPasteText('');
                bumpSafety((n) => n + 1);
                setMsg(
                  'Alla aktiva loggar rensade. Tidigare data ligger i säkerhetskopian nedan.',
                );
              }}
            >
              Rensa alla data
            </button>
          </div>
          <small>Nuvarande data sparas först i säkerhetskopian innan rensning.</small>
        </div>
      </section>
    </>
  );
}
