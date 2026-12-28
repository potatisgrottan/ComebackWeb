import { useEffect, useState } from 'react';
import type { Dict } from '../i18n';
import { computeRewardBank, formatMinutes } from '../lib/gameEngine';
import { hapticTick } from '../lib/motion';
import type { AppState } from '../types/state';

interface ArcadeViewProps {
  state: AppState;
  dict: Dict;
  onStartTimer: () => void;
  onStopAndLogTimer: () => void;
  onLogGamingMinutes: (minutes: number, source: 'quick' | 'timer', note?: string) => void;
  onDeleteSpendEntry: (id: string) => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

export function ArcadeView({
  state,
  dict,
  onStartTimer,
  onStopAndLogTimer,
  onLogGamingMinutes,
  onDeleteSpendEntry,
}: ArcadeViewProps) {
  const [customMin, setCustomMin] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeStartIso = state.game?.reward?.activeTimerStart ?? null;

  useEffect(() => {
    if (!activeStartIso) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeStartIso]);

  const elapsedSec = activeStartIso
    ? Math.max(0, Math.floor((nowMs - Date.parse(activeStartIso)) / 1000))
    : 0;

  const bank = computeRewardBank(state);
  const maxHours = Math.round(bank.rates.maxEarnedMinutes / 60);

  return (
    <div className="section-enter">
      <div className="eyebrow" style={{ marginTop: 12 }}>
        {dict.game.rewardEyebrow}
      </div>
      <h1 className="headline-enter">{dict.game.rewardTitle}.</h1>
      <p style={{ marginTop: 4 }}>{dict.game.rewardSub}</p>

      <section className="arcade-hero">
        <div className="arcade-balances">
          <div className="arcade-bal-box">
            <small style={{ color: '#c9b5e6' }}>{dict.game.freeToday}</small>
            <div className="arcade-bal-val">{formatMinutes(bank.freeTodayRemaining)}</div>
            <small style={{ color: '#c9b5e6' }}>/ {formatMinutes(bank.freeTodayTotal)}</small>
          </div>
          <div className="arcade-bal-box">
            <small style={{ color: '#c9b5e6' }}>{dict.game.earnedBank}</small>
            <div className="arcade-bal-val" style={{ color: '#5ff2ff' }}>
              {formatMinutes(bank.earnedRemaining)}
            </div>
            <small style={{ color: '#c9b5e6' }}>{dict.game.capLabel(maxHours)}</small>
          </div>
        </div>

        <div style={{ textAlign: 'center', padding: '6px 0' }}>
          <div className="arcade-big-clock">{formatClock(elapsedSec)}</div>
          <small style={{ color: '#c9b5e6' }}>
            {activeStartIso ? dict.game.timerRunning : dict.game.noDebtBanner}
          </small>
        </div>

        {!activeStartIso ? (
          <button
            type="button"
            style={{
              background: '#5ff2ff',
              color: '#170b2b',
              borderColor: '#5ff2ff',
              padding: '13px 16px',
              fontSize: 16,
              fontWeight: 800,
            }}
            onClick={() => {
              hapticTick(18);
              onStartTimer();
            }}
          >
            ▶ {dict.game.startPlaying}
          </button>
        ) : (
          <button
            type="button"
            style={{
              background: '#ff6ec7',
              color: '#170b2b',
              borderColor: '#ff6ec7',
              padding: '13px 16px',
              fontSize: 16,
              fontWeight: 800,
            }}
            onClick={() => {
              hapticTick([18, 24, 14]);
              onStopAndLogTimer();
            }}
          >
            ■ {dict.game.stopAndLog}
          </button>
        )}
      </section>

      <section className="section card stack">
        <h2>{dict.game.quickLogTitle}</h2>
        <div className="grid3">
          {[30, 60, 120].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                hapticTick(12);
                onLogGamingMinutes(m, 'quick');
              }}
            >
              {formatMinutes(m)}
            </button>
          ))}
        </div>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            placeholder={dict.game.customMinPlaceholder}
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value)}
          />
          <button
            type="button"
            className="primary"
            onClick={() => {
              const mins = Math.round(Number(customMin));
              if (!Number.isFinite(mins) || mins <= 0) return;
              hapticTick(12);
              onLogGamingMinutes(mins, 'quick');
              setCustomMin('');
            }}
          >
            {dict.game.logBtn}
          </button>
        </div>
      </section>

      <section className="section card stack">
        <h2>{dict.game.historyTitle}</h2>
        {bank.spendLog.length === 0 && bank.earnEvents.length === 0 ? (
          <p>{dict.game.noHistoryYet}</p>
        ) : (
          <div className="stack" style={{ gap: 8 }}>
            {bank.spendLog.map((entry) => (
              <div key={entry.id} className="row" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
                <div>
                  <strong>−{formatMinutes(entry.minutes)}</strong>
                  <div className="muted">
                    {entry.date} · {dict.game.playedLabel} ({entry.source})
                  </div>
                </div>
                <button
                  type="button"
                  className="ghost danger"
                  style={{ padding: '4px 8px', fontSize: 12 }}
                  onClick={() => onDeleteSpendEntry(entry.id)}
                >
                  ×
                </button>
              </div>
            ))}
            {bank.earnEvents.slice(0, 15).map((ev, idx) => (
              <div key={`${ev.date}-${idx}`} className="row" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 6 }}>
                <div>
                  <strong style={{ color: 'var(--accent)' }}>+{formatMinutes(ev.minutes)}</strong>
                  <div className="muted">
                    {ev.date} ·{' '}
                    {ev.kind === 'mobility'
                      ? dict.game.earnedFromMobility
                      : dict.game.earnedFromSession}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
