import { blocks, getDayInfo, getPlan, mealNames, times } from '../data/program';
import type { Dict } from '../i18n';
import { add, fmt, today } from '../lib/date';
import { computeGameSummary, computeRewardBank, formatMinutes } from '../lib/gameEngine';
import { hapticTick, spawnFlyParticle, useCountUp } from '../lib/motion';
import { getLastCheckin } from '../lib/prefill';
import type { Lang } from '../lib/prefs';
import type { AppState, DayRecord, TabId } from '../types/state';
import { DateBar } from './DateBar';
import { AnimatedCheck } from './Icons';
import { PainSelector } from './PainSelector';
import { PlanAlerts, ProgressBar, RatingSelect } from './Shared';
import { WeekStrip } from './WeekStrip';

interface TodayViewProps {
  state: AppState;
  selected: string;
  dict: Dict;
  lang: Lang;
  reduceMotion: boolean;
  onSelectDate: (d: string) => void;
  onTab: (tab: TabId) => void;
  onUpdateDay: (date: string, patch: Partial<DayRecord>) => void;
  onCheckMeal: (date: string, idx: number, done: boolean) => void;
}

export function TodayView({
  state,
  selected,
  dict,
  lang,
  reduceMotion,
  onSelectDate,
  onTab,
  onUpdateDay,
  onCheckMeal,
}: TodayViewProps) {
  const i = getDayInfo(state, selected);
  const p = getPlan(state, selected);
  const r = state.days[selected] ?? {};
  const completedRaw = Object.entries(state.days).filter(([d, x]) => {
    const dp = getPlan(state, d);
    return x.status === 'done' && dp && !dp.rest;
  }).length;
  const completed = useCountUp(completedRaw, reduceMotion);
  const mealsDone = Object.values(r.meals ?? {}).filter((x) => x?.done).length;
  const exDone = p?.ex.filter((e) => r.ex?.[e.id]?.done).length ?? 0;
  const rest = p ? p.rest : [3, 6].includes(i.day);
  const lastCheckin = getLastCheckin(state, selected);

  const highPain =
    (r.ankle !== undefined && r.ankle !== '' && Number(r.ankle) >= 4) ||
    (r.knee !== undefined && r.knee !== '' && Number(r.knee) >= 4);

  const phaseLabel = i.active
    ? dict.date.weekBlock(i.week, i.block)
    : i.elapsed < 0
      ? dict.date.beforeStart
      : dict.date.finished;

  const isSessionDone = r.status === 'done';
  const isSessionSkipped = r.status === 'skipped';
  const nextMealIdx = mealNames.findIndex((_, k) => !r.meals?.[String(k)]?.done);
  const hasAnyPain = (r.ankle !== undefined && r.ankle !== '') || (r.knee !== undefined && r.knee !== '');
  const summary = computeGameSummary(state);
  const bank = computeRewardBank(state);
  const char = state.game?.character;
  const rpPct = summary.nextDivision ? Math.min(100, summary.rpIntoDivision) : 100;

  return (
    <div className="section-enter">
      {/* Compact Game Day Hero — portrait opens Utveckling (RPG sheet) */}
      <section className="gameday-hero">
        <button
          type="button"
          className="avatar-btn"
          onClick={() => {
            hapticTick(12);
            onTab('progress');
          }}
          aria-label={dict.today.openProgressAria}
        >
          <img
            src="/assets/olheim-50.webp"
            alt={`${char?.name || 'Olheim'} #${char?.number || '50'}`}
            width={152}
            height={152}
            fetchPriority="high"
          />
          <span className="avatar-badge">{dict.today.sheetHint} →</span>
        </button>

        <div className="gameday-copy">
          <div className="eyebrow">
            {(char?.name || 'OLHEIM').toUpperCase()} · #{char?.number || '50'} / {phaseLabel}
          </div>
          <h1 className="headline-enter">
            THE <span>COMEBACK.</span>
          </h1>
          <div className="gameday-meta">
            <span>
              {fmt(selected)}
              {selected === today() ? ` · ${dict.date.today}` : ''}
            </span>
            {i.active && <span>· {blocks[i.block - 1]}</span>}
          </div>
          {i.active && (
            <>
              <ProgressBar a={i.elapsed + 1} b={84} label={dict.date.dayOf84(i.elapsed + 1)} />
              <small style={{ fontSize: 11, color: '#cce3d2' }}>
                {dict.date.dayOf84(i.elapsed + 1)}
              </small>
            </>
          )}
        </div>
      </section>

      {/* Compact Season Strip (Rank Points, Level/XP, Streak) */}
      <section className="season-strip" aria-label="Season progress">
        <div className="season-mini" onClick={() => onTab('progress')} style={{ cursor: 'pointer' }}>
          <div className="season-mini-label">
            <span>{summary.division.label}</span>
            <span>{dict.game.rpLabel(summary.rp)}</span>
          </div>
          <ProgressBar a={rpPct} b={100} label={summary.division.label} />
        </div>
        <div
          id="xp-bar"
          className="season-mini"
          onClick={() => onTab('progress')}
          style={{ cursor: 'pointer' }}
        >
          <div className="season-mini-label">
            <span>{dict.game.level(summary.level)}</span>
            <span>{summary.xpIntoLevel}/500</span>
          </div>
          <ProgressBar a={summary.xpIntoLevel} b={500} label={dict.game.level(summary.level)} />
        </div>
        <button
          type="button"
          className="streak-chip"
          onClick={() => onTab('arcade')}
        >
          {dict.game.streakDays(summary.streak)} · 🎮 {formatMinutes(bank.freeTodayRemaining + bank.earnedRemaining)}
        </button>
      </section>

      {summary.hasComebackBonusToday && (
        <div className="sync-banner" style={{ marginTop: 10 }}>
          <strong>{dict.game.comebackBonusBadge(50)}</strong>
          <small>{dict.game.noDebtNote}</small>
        </div>
      )}

      {/* Primary Next Action — visible WITHOUT scrolling on a narrow Android screen */}
      <section className={`next-action-card ${isSessionDone ? 'done' : ''}`}>
        <div className="row">
          <span className="eyebrow">{dict.today.nextActionEyebrow}</span>
          {p && <span className="tag">{p.code} · {p.time}</span>}
        </div>

        {!p ? (
          <div className="stack">
            <h2>{i.elapsed < 0 ? dict.date.noPlanBeforeTitle : dict.date.noPlanAfterTitle}</h2>
            <p>
              {i.elapsed < 0
                ? dict.date.noPlanBeforeBody(fmt(state.start))
                : dict.date.noPlanAfterBody}
            </p>
            <button
              className="primary"
              onClick={() => onSelectDate(i.elapsed < 0 ? state.start : add(state.start, 83))}
            >
              {i.elapsed < 0 ? dict.date.showFirstDay : dict.date.showLastDay}
            </button>
          </div>
        ) : !isSessionDone && !isSessionSkipped ? (
          <>
            <div>
              <h2>{p.name}</h2>
              <p>{p.focus}</p>
            </div>
            {highPain && (
              <div className="note" role="alert">
                <div>{dict.today.painWarning}</div>
              </div>
            )}
            <div className="stack" style={{ gap: 8 }}>
              <button
                type="button"
                className="primary one-tap-btn"
                onClick={(e) => {
                  hapticTick([18, 24, 14]);
                  spawnFlyParticle(e.currentTarget, '#xp-bar', '+100 XP', reduceMotion);
                  onUpdateDay(selected, { status: 'done' });
                }}
              >
                {dict.today.markSessionDone}
              </button>
              <div className="row">
                <button
                  type="button"
                  style={{ flex: 1 }}
                  onClick={() => onTab('training')}
                >
                  {dict.today.openTraining}
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    hapticTick(10);
                    onUpdateDay(selected, { status: 'skipped' });
                  }}
                >
                  {dict.today.skipNoPenalty}
                </button>
              </div>
            </div>
          </>
        ) : isSessionSkipped ? (
          <>
            <div className="row">
              <strong>{dict.today.skipReasonLabel}</strong>
              <button
                type="button"
                className="ghost"
                onClick={() => onUpdateDay(selected, { status: '' })}
              >
                {dict.today.undoSkip}
              </button>
            </div>
            <p>{dict.today.scaleHint}</p>
          </>
        ) : nextMealIdx >= 0 ? (
          <>
            <div className="row">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent)' }}>
                <AnimatedCheck color="var(--accent)" />
                {dict.today.sessionDone}
              </strong>
              <button
                type="button"
                className="ghost"
                style={{ padding: '6px 10px', fontSize: 12 }}
                onClick={() => onUpdateDay(selected, { status: '' })}
              >
                {dict.today.undoDone}
              </button>
            </div>
            <div>
              <h2>{dict.today.nextMealAction(mealNames[nextMealIdx])}</h2>
              <p>{dict.today.nextMealSub(times[nextMealIdx])}</p>
            </div>
            <div className="row">
              <button
                type="button"
                className="primary"
                style={{ flex: 1 }}
                onClick={() => {
                  hapticTick(14);
                  onCheckMeal(selected, nextMealIdx, true);
                }}
              >
                {dict.today.nextMealAction(mealNames[nextMealIdx])}
              </button>
              <button type="button" className="ghost" onClick={() => onTab('food')}>
                {dict.today.openFood}
              </button>
            </div>
          </>
        ) : !hasAnyPain ? (
          <>
            <div className="row">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent)' }}>
                <AnimatedCheck color="var(--accent)" />
                {dict.today.sessionDone}
              </strong>
              <button
                type="button"
                className="ghost"
                style={{ padding: '6px 10px', fontSize: 12 }}
                onClick={() => onUpdateDay(selected, { status: '' })}
              >
                {dict.today.undoDone}
              </button>
            </div>
            <div>
              <h2>{dict.today.quickCheckinAction}</h2>
              <p>{dict.today.quickCheckinSub}</p>
            </div>
          </>
        ) : (
          <div className="row">
            <div>
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--accent)' }}>
                <AnimatedCheck color="var(--accent)" />
                {dict.today.allDoneTitle}
              </h2>
              <p>{dict.today.allDoneSub}</p>
            </div>
          </div>
        )}
      </section>

      <DateBar selected={selected} onChange={onSelectDate} dict={dict} />
      <WeekStrip state={state} selected={selected} onSelect={onSelectDate} lang={lang} />

      <div className="grid3 section">
        <div className="card">
          <small>{dict.today.statsSessions}</small>
          <div className="metric">{completed}</div>
        </div>
        <div className="card">
          <small>{dict.today.statsExercises}</small>
          <div className="metric">
            {exDone}/{p?.ex.length ?? 0}
          </div>
        </div>
        <div className="card">
          <small>{dict.today.statsMeals}</small>
          <div className="metric">{mealsDone}/6</div>
        </div>
      </div>

      {p && (
        <div className="section stack">
          <PlanAlerts
            plan={p}
            record={r}
            state={state}
            selected={selected}
            dict={dict}
            onSkipNoPenalty={() => onUpdateDay(selected, { status: 'skipped' })}
          />
        </div>
      )}

      {/* Fuel Summary */}
      <section className="section card stack">
        <div className="row">
          <div>
            <div className="eyebrow">
              {dict.today.fuelTitle} · {rest ? dict.today.restDay : dict.today.trainingDay}
            </div>
            <h2>{rest ? '2 700–2 900' : '3 100–3 300'} kcal</h2>
          </div>
          <button onClick={() => onTab('food')}>{dict.today.openFood}</button>
        </div>
        <p>
          {dict.today.mealsPlanned(
            mealsDone,
            state.diet === 1 ? dict.today.dietFish : dict.today.dietMeat,
          )}
        </p>
        <ProgressBar a={mealsDone} b={6} label={dict.today.statsMeals} />
      </section>

      {/* Quick Check-in: pain ratings always visible, extra details folded & prefilled */}
      <section id="daily-checkin" className="section card stack">
        <div>
          <h2>{dict.today.checkinTitle}</h2>
          <p>{dict.today.checkinSub}</p>
        </div>

        <PainSelector
          label={dict.today.painAnkle}
          value={r.ankle}
          onChange={(v) => onUpdateDay(selected, { ankle: v })}
          dict={dict}
        />
        <PainSelector
          label={dict.today.painKnee}
          value={r.knee}
          onChange={(v) => onUpdateDay(selected, { knee: v })}
          dict={dict}
        />
        <small>{dict.today.painScaleNote}</small>

        {highPain && (
          <div className="note" role="alert">
            <div>{dict.today.painWarning}</div>
            {!isSessionSkipped && (
              <div className="row">
                <button
                  type="button"
                  onClick={() => onUpdateDay(selected, { status: 'skipped' })}
                >
                  {dict.today.skipNoPenalty}
                </button>
              </div>
            )}
          </div>
        )}

        <details style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
            {dict.today.moreDetails}
          </summary>
          <div className="stack" style={{ marginTop: 12 }}>
            {(lastCheckin.weight || lastCheckin.sleep || lastCheckin.energy) && (
              <div className="row">
                <small>
                  {dict.today.lastPrefix}{' '}
                  {[
                    lastCheckin.weight ? `${lastCheckin.weight} kg` : null,
                    lastCheckin.sleep ? `${lastCheckin.sleep} h` : null,
                    lastCheckin.energy ? `E ${lastCheckin.energy}/10` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                <button
                  type="button"
                  className="ghost"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  onClick={() =>
                    onUpdateDay(selected, {
                      weight: r.weight || lastCheckin.weight || '',
                      sleep: r.sleep || lastCheckin.sleep || '',
                      energy: r.energy || lastCheckin.energy || '',
                    })
                  }
                >
                  {dict.today.useLastValues}
                </button>
              </div>
            )}
            <div className="grid">
              <label>
                {dict.today.weight}
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  inputMode="decimal"
                  placeholder={lastCheckin.weight ?? ''}
                  value={r.weight ?? ''}
                  onChange={(e) => onUpdateDay(selected, { weight: e.target.value })}
                />
              </label>
              <label>
                {dict.today.sleep}
                <input
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  placeholder={lastCheckin.sleep ?? ''}
                  value={r.sleep ?? ''}
                  onChange={(e) => onUpdateDay(selected, { sleep: e.target.value })}
                />
              </label>
              <RatingSelect
                label={dict.today.energy}
                value={r.energy}
                min={1}
                notSetLabel={dict.today.notSet}
                onChange={(v) => onUpdateDay(selected, { energy: v })}
              />
            </div>
            <label>
              {dict.today.note}
              <textarea
                value={r.note ?? ''}
                onChange={(e) => onUpdateDay(selected, { note: e.target.value })}
              />
            </label>
          </div>
        </details>
      </section>
    </div>
  );
}
