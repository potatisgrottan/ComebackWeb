import { useState } from 'react';
import { getDayInfo, getPlan, schedule, workoutOptions, workouts } from '../data/program';
import type { Dict } from '../i18n';
import { add, fmt } from '../lib/date';
import { hapticTick, useCountUp } from '../lib/motion';
import { getLastExerciseSets, getLastSessionMeta } from '../lib/prefill';
import type { Lang } from '../lib/prefs';
import type { AppState, DayRecord, ExerciseRecord, SetRecord } from '../types/state';
import { DateBar } from './DateBar';
import { AnimatedCheck, CourtLinesSvg } from './Icons';
import { PainSelector } from './PainSelector';
import { PlanAlerts, ProgressBar, RatingSelect } from './Shared';
import { WeekStrip } from './WeekStrip';

interface TrainingViewProps {
  state: AppState;
  selected: string;
  dict: Dict;
  lang: Lang;
  reduceMotion: boolean;
  onSelectDate: (d: string) => void;
  onUpdateDay: (date: string, patch: Partial<DayRecord>) => void;
  onSetWorkoutChoice: (date: string, choice: string) => void;
  onUpdateExercise: (date: string, exId: string, patch: Partial<ExerciseRecord>) => void;
  onUpdateSet: (date: string, exId: string, idx: number, patch: Partial<SetRecord>) => void;
  onAddSet: (date: string, exId: string, defaultSets: number) => void;
}

export function TrainingView({
  state,
  selected,
  dict,
  lang,
  reduceMotion,
  onSelectDate,
  onUpdateDay,
  onSetWorkoutChoice,
  onUpdateExercise,
  onUpdateSet,
  onAddSet,
}: TrainingViewProps) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const i = getDayInfo(state, selected);
  const p = getPlan(state, selected);
  const r = state.days[selected] ?? {};
  const scheduled = schedule[i.day];
  const currentChoice = r.workoutChoice || 'schedule';
  const doneRaw = p?.ex.filter((e) => r.ex?.[e.id]?.done).length ?? 0;
  const doneCount = useCountUp(doneRaw, reduceMotion);
  const lastMeta = getLastSessionMeta(state, selected);

  const allOpen = Boolean(p?.ex.length && p.ex.every((e) => openIds[e.id]));
  const toggleAll = () => {
    if (!p) return;
    const next: Record<string, boolean> = {};
    for (const e of p.ex) next[e.id] = !allOpen;
    setOpenIds(next);
  };

  const phaseLabel = i.active
    ? dict.date.weekBlock(i.week, i.block)
    : i.elapsed < 0
      ? dict.date.beforeStart
      : dict.date.finished;

  return (
    <div className="section-enter">
      {/* Court Hero with subtle basketball court markings and big numbers */}
      <section className="court-hero">
        <CourtLinesSvg />
        <div className="court-hero-content">
          <div className="eyebrow">
            {dict.training.eyebrow}
            {phaseLabel}
          </div>
          <h1 className="headline-enter">{p ? `${p.code} · ${dict.training.title}` : dict.training.title}</h1>
          {p && (
            <>
              <p style={{ fontWeight: 600 }}>{p.name}</p>
              <div className="court-kpi-row">
                <div>
                  <div className="court-big-num">
                    {doneCount}/{p.ex.length}
                  </div>
                  <small style={{ color: '#cce3d2' }}>{dict.today.statsExercises}</small>
                </div>
                <div>
                  <div className="court-big-num" style={{ color: '#ffffff' }}>
                    {p.time}
                  </div>
                  <small style={{ color: '#cce3d2' }}>{p.mode}</small>
                </div>
              </div>
              {p.ex.length > 0 && <ProgressBar a={doneRaw} b={p.ex.length} />}
            </>
          )}
        </div>
      </section>

      <DateBar selected={selected} onChange={onSelectDate} dict={dict} />
      <WeekStrip state={state} selected={selected} onSelect={onSelectDate} lang={lang} />

      <div className="section stack">
        <div className="card stack" style={{ gap: 6 }}>
          <label>
            {dict.training.pickerLabel}
            <select
              value={currentChoice}
              onChange={(e) => onSetWorkoutChoice(selected, e.target.value)}
            >
              <option value="schedule">
                {dict.training.followSchedule(workouts[scheduled].name)}
              </option>
              {workoutOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <small>{dict.training.pickerHelp(fmt(selected))}</small>
        </div>

        {p ? (
          <>
            <PlanAlerts
              plan={p}
              record={r}
              state={state}
              selected={selected}
              dict={dict}
              onSkipNoPenalty={() => onUpdateDay(selected, { status: 'skipped' })}
            />

            {p.ex.length > 0 ? (
              <>
                <div className="row">
                  <h2>{dict.training.exercises}</h2>
                  <button type="button" onClick={toggleAll}>
                    {allOpen ? dict.training.collapseAll : dict.training.expandAll}
                  </button>
                </div>

                {p.ex.map((e, j) => {
                  const er = r.ex?.[e.id] ?? {};
                  const sets = er.sets ?? [];
                  const count = Math.max(e.sets, sets.length);
                  const lastEx = getLastExerciseSets(state, selected, e.id);

                  return (
                    <div key={e.id} className={`exercise ${er.done ? 'is-done' : ''}`}>
                      <div className="exercise-head">
                        <button
                          type="button"
                          className={`ex-check-btn ${er.done ? 'done' : ''}`}
                          aria-label={e.name}
                          aria-pressed={Boolean(er.done)}
                          onClick={() => {
                            hapticTick(er.done ? 10 : 18);
                            onUpdateExercise(selected, e.id, { done: !er.done });
                          }}
                        >
                          {er.done ? <AnimatedCheck color="#d2f66e" /> : j + 1}
                        </button>
                        <div
                          className="ex-title"
                          style={{ cursor: 'pointer' }}
                          onClick={() =>
                            setOpenIds((prev) => ({ ...prev, [e.id]: !prev[e.id] }))
                          }
                        >
                          <strong>{e.name}</strong>
                          <p>{e.target}</p>
                        </div>
                        <button
                          type="button"
                          className="ghost"
                          style={{ padding: '6px 10px', fontSize: 16 }}
                          aria-expanded={Boolean(openIds[e.id])}
                          onClick={() =>
                            setOpenIds((prev) => ({ ...prev, [e.id]: !prev[e.id] }))
                          }
                        >
                          {openIds[e.id] ? '−' : '+'}
                        </button>
                      </div>

                      {openIds[e.id] && (
                        <div className="inside stack">
                          <p>{e.desc}</p>
                          {lastEx && (
                            <div className="row">
                              <small>
                                {dict.training.lastLabel(lastEx.date)} ·{' '}
                                {lastEx.sets
                                  .filter((s) => s?.weight || s?.reps)
                                  .slice(0, 3)
                                  .map((s) => `${s.weight || '–'}×${s.reps || '–'}`)
                                  .join(', ')}
                              </small>
                              <button
                                type="button"
                                className="ghost"
                                style={{ padding: '5px 10px', fontSize: 12 }}
                                onClick={() => {
                                  const copied = lastEx.sets.map((s) => ({
                                    weight: s.weight ?? '',
                                    reps: s.reps ?? '',
                                    done: false,
                                  }));
                                  onUpdateExercise(selected, e.id, { sets: copied });
                                }}
                              >
                                {dict.training.useLastSets}
                              </button>
                            </div>
                          )}
                          {count > 0 && (
                            <>
                              <div>
                                <div className="setrow sethead">
                                  <span>{dict.training.set}</span>
                                  <span>{dict.training.weightKg}</span>
                                  <span>{dict.training.repsSec}</span>
                                  <span />
                                </div>
                                {Array.from({ length: count }, (_, k) => (
                                  <div key={k} className="setrow">
                                    <span>{k + 1}</span>
                                    <input
                                      aria-label={`${dict.training.set} ${k + 1} ${dict.training.weightKg}`}
                                      type="number"
                                      min="0"
                                      step="0.1"
                                      inputMode="decimal"
                                      value={sets[k]?.weight ?? ''}
                                      placeholder={lastEx?.sets[k]?.weight || '–'}
                                      onChange={(ev) =>
                                        onUpdateSet(selected, e.id, k, {
                                          weight: ev.target.value,
                                        })
                                      }
                                    />
                                    <input
                                      aria-label={`${dict.training.set} ${k + 1} ${dict.training.repsSec}`}
                                      value={sets[k]?.reps ?? ''}
                                      placeholder={lastEx?.sets[k]?.reps || '–'}
                                      onChange={(ev) =>
                                        onUpdateSet(selected, e.id, k, {
                                          reps: ev.target.value,
                                        })
                                      }
                                    />
                                    <input
                                      type="checkbox"
                                      aria-label={`${dict.training.set} ${k + 1}`}
                                      checked={Boolean(sets[k]?.done)}
                                      onChange={(ev) =>
                                        onUpdateSet(selected, e.id, k, {
                                          done: ev.target.checked,
                                        })
                                      }
                                    />
                                  </div>
                                ))}
                              </div>
                              <button
                                type="button"
                                className="ghost"
                                onClick={() => onAddSet(selected, e.id, e.sets)}
                              >
                                {dict.training.addSet}
                              </button>
                            </>
                          )}
                          <label>
                            {dict.training.exNote}
                            <textarea
                              value={er.note ?? ''}
                              onChange={(ev) =>
                                onUpdateExercise(selected, e.id, { note: ev.target.value })
                              }
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="card">
                <h3>
                  {p.rest ? dict.training.recoveryHeading : dict.training.logActivityHeading}
                </h3>
                <p>{p.id === 'fullRest' ? dict.training.fullRestText : p.focus}</p>
              </div>
            )}

            {/* Post-session card: quick-tap pain visible, details folded & prefilled */}
            <div className="card stack">
              <div className="row">
                <h2>{p.rest ? dict.training.afterRest : dict.training.afterSession}</h2>
                <span className="tag">
                  {r.status === 'done'
                    ? dict.training.statusDone
                    : r.status === 'skipped'
                      ? dict.training.statusSkipped
                      : dict.training.statusOpen}
                </span>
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

              <div className="row">
                <button
                  type="button"
                  className="primary"
                  style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  onClick={() => {
                    hapticTick(r.status === 'done' ? 10 : [18, 24, 14]);
                    onUpdateDay(selected, {
                      status: r.status === 'done' ? '' : 'done',
                    });
                  }}
                >
                  {r.status === 'done' && <AnimatedCheck color="#d2f66e" />}
                  {r.status === 'done' ? dict.training.undoDone : dict.training.quickDone}
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    hapticTick(10);
                    onUpdateDay(selected, {
                      status: r.status === 'skipped' ? '' : 'skipped',
                    });
                  }}
                >
                  {r.status === 'skipped' ? dict.training.undoSkip : dict.training.skip}
                </button>
              </div>

              <details style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                  {dict.training.extraDetails}
                </summary>
                <div className="stack" style={{ marginTop: 12 }}>
                  {(lastMeta.duration || lastMeta.rpe || lastMeta.mode) && (
                    <div className="row">
                      <small>
                        {dict.today.lastPrefix}{' '}
                        {[
                          lastMeta.duration ? `${lastMeta.duration} min` : null,
                          lastMeta.rpe ? `RPE ${lastMeta.rpe}` : null,
                          lastMeta.mode || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                      <button
                        type="button"
                        className="ghost"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() =>
                          onUpdateDay(selected, {
                            duration: r.duration || lastMeta.duration || '',
                            rpe: r.rpe || lastMeta.rpe || '',
                            mode: r.mode || lastMeta.mode || '',
                          })
                        }
                      >
                        {dict.today.useLastValues}
                      </button>
                    </div>
                  )}
                  <div className="grid">
                    <label>
                      {dict.training.duration}
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder={lastMeta.duration ?? ''}
                        value={r.duration ?? ''}
                        onChange={(e) => onUpdateDay(selected, { duration: e.target.value })}
                      />
                    </label>
                    <RatingSelect
                      label={dict.training.rpe}
                      value={r.rpe}
                      min={1}
                      notSetLabel={dict.today.notSet}
                      onChange={(v) => onUpdateDay(selected, { rpe: v })}
                    />
                    <label>
                      {dict.training.mentalMode}
                      <select
                        value={r.mode ?? ''}
                        onChange={(e) => onUpdateDay(selected, { mode: e.target.value })}
                      >
                        <option value="">{dict.today.notSet}</option>
                        {['Machine', 'Kompass', 'Båda'].map((x) => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    {dict.training.sessionNote}
                    <textarea
                      value={r.sessionNote ?? ''}
                      onChange={(e) => onUpdateDay(selected, { sessionNote: e.target.value })}
                    />
                  </label>
                </div>
              </details>
              <small>{dict.training.saveHint}</small>
            </div>
          </>
        ) : (
          <div className="card stack">
            <h3>{i.elapsed < 0 ? dict.date.noPlanBeforeTitle : dict.date.noPlanAfterTitle}</h3>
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
        )}
      </div>
    </div>
  );
}
