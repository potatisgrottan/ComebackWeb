import { useState } from 'react';
import {
  getDayInfo,
  getPhaseLabel,
  getPlan,
  schedule,
  workoutOptions,
  workouts,
} from '../data/program';
import { add, fmt } from '../lib/date';
import type { AppState, DayRecord, ExerciseRecord, SetRecord } from '../types/state';
import { DateBar } from './DateBar';
import { PlanAlerts, ProgressBar, RatingSelect } from './Shared';
import { WeekStrip } from './WeekStrip';

interface TrainingViewProps {
  state: AppState;
  selected: string;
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
  const done = p?.ex.filter((e) => r.ex?.[e.id]?.done).length ?? 0;

  const allOpen = Boolean(p?.ex.length && p.ex.every((e) => openIds[e.id]));

  const toggleAll = () => {
    if (!p) return;
    const next: Record<string, boolean> = {};
    for (const e of p.ex) next[e.id] = !allOpen;
    setOpenIds(next);
  };

  return (
    <>
      <div className="eyebrow">{getPhaseLabel(state, selected)}</div>
      <h1>Träning.</h1>
      <DateBar selected={selected} onChange={onSelectDate} />
      <WeekStrip state={state} selected={selected} onSelect={onSelectDate} />

      <div className="section stack">
        <div>
          <label>
            Vilket pass körde du den här dagen?
            <select
              value={currentChoice}
              onChange={(e) => onSetWorkoutChoice(selected, e.target.value)}
            >
              <option value="schedule">
                Följ veckoschemat · {workouts[scheduled].name}
              </option>
              {workoutOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <small>
            Valet sparas för just {fmt(selected)}. Du kan välja ett annat pass om du flyttat om i
            veckan.
          </small>
        </div>

        {p ? (
          <>
            <div className="card stack">
              <div className="row">
                <span className="tag">
                  {p.code}
                  {p.overridden ? ' · VALT PASS' : ''}
                </span>
                <small>
                  {p.time} · {p.mode}
                </small>
              </div>
              <h2>{p.name}</h2>
              <p>{p.focus}</p>
              {p.scheduledId !== p.id && (
                <small>Ordinarie schema: {workouts[p.scheduledId].name}</small>
              )}
              {p.ex.length > 0 && <ProgressBar a={done} b={p.ex.length} />}
              <small>
                {p.ex.length > 0 ? `${done} av ${p.ex.length} övningar · ` : ''}
                {r.status === 'done'
                  ? 'Markerat som klart'
                  : r.status === 'skipped'
                    ? 'Markerat som avstått'
                    : 'Pågående / ej markerat'}
              </small>
            </div>

            <PlanAlerts plan={p} record={r} state={state} selected={selected} />

            {p.ex.length > 0 ? (
              <>
                <div className="row">
                  <h2>Övningar</h2>
                  <button onClick={toggleAll}>
                    {allOpen ? 'Fäll ihop alla' : 'Fäll ut alla'}
                  </button>
                </div>
                {p.ex.map((e, j) => {
                  const er = r.ex?.[e.id] ?? {};
                  const sets = er.sets ?? [];
                  const count = Math.max(e.sets, sets.length);
                  return (
                    <details
                      key={e.id}
                      className="exercise"
                      open={Boolean(openIds[e.id])}
                      onToggle={(ev) => {
                        const isOpen = (ev.currentTarget as HTMLDetailsElement).open;
                        setOpenIds((prev) =>
                          prev[e.id] === isOpen ? prev : { ...prev, [e.id]: isOpen },
                        );
                      }}
                    >
                      <summary>
                        <span className="num">{er.done ? '✓' : j + 1}</span>
                        <div className="ex-title">
                          <strong>{e.name}</strong>
                          <p>{e.target}</p>
                        </div>
                      </summary>
                      <div className="inside stack">
                        <p>{e.desc}</p>
                        <label className="check-row">
                          <input
                            type="checkbox"
                            checked={Boolean(er.done)}
                            onChange={(ev) =>
                              onUpdateExercise(selected, e.id, { done: ev.target.checked })
                            }
                          />
                          Övningen genomförd
                        </label>
                        {count > 0 && (
                          <>
                            <div>
                              <div className="setrow sethead">
                                <span>Set</span>
                                <span>Vikt (kg)</span>
                                <span>Reps / sek</span>
                                <span />
                              </div>
                              {Array.from({ length: count }, (_, k) => (
                                <div key={k} className="setrow">
                                  <span>{k + 1}</span>
                                  <input
                                    aria-label={`Set ${k + 1} vikt`}
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    inputMode="decimal"
                                    value={sets[k]?.weight ?? ''}
                                    placeholder="–"
                                    onChange={(ev) =>
                                      onUpdateSet(selected, e.id, k, {
                                        weight: ev.target.value,
                                      })
                                    }
                                  />
                                  <input
                                    aria-label={`Set ${k + 1} reps eller sekunder`}
                                    value={sets[k]?.reps ?? ''}
                                    placeholder="–"
                                    onChange={(ev) =>
                                      onUpdateSet(selected, e.id, k, {
                                        reps: ev.target.value,
                                      })
                                    }
                                  />
                                  <input
                                    type="checkbox"
                                    aria-label={`Set ${k + 1} genomfört`}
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
                              className="ghost"
                              onClick={() => onAddSet(selected, e.id, e.sets)}
                            >
                              + Lägg till set
                            </button>
                          </>
                        )}
                        <label>
                          Resultat / kommentar (t.ex. höjd, träffar, tid, tempo, vikt)
                          <textarea
                            value={er.note ?? ''}
                            onChange={(ev) =>
                              onUpdateExercise(selected, e.id, { note: ev.target.value })
                            }
                          />
                        </label>
                      </div>
                    </details>
                  );
                })}
              </>
            ) : (
              <div className="card">
                <h3>{p.rest ? 'Återhämtning' : 'Logga aktiviteten'}</h3>
                <p>
                  {p.id === 'fullRest'
                    ? 'Full vila enligt veckoschemat. Du kan ändå skriva en anteckning om återhämtningen.'
                    : p.focus}
                </p>
              </div>
            )}

            <div className="card stack">
              <h2>{p.rest ? 'Dagens återhämtning' : 'Efter passet'}</h2>
              <div className="grid">
                <label>
                  Faktisk tid (min)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={r.duration ?? ''}
                    onChange={(e) => onUpdateDay(selected, { duration: e.target.value })}
                  />
                </label>
                <RatingSelect
                  label="Ansträngning (RPE 1–10)"
                  value={r.rpe}
                  min={1}
                  onChange={(v) => onUpdateDay(selected, { rpe: v })}
                />
                <RatingSelect
                  label="Fotledssmärta (0–10)"
                  value={r.ankle}
                  onChange={(v) => onUpdateDay(selected, { ankle: v })}
                />
                <RatingSelect
                  label="Knäsmärta (0–10)"
                  value={r.knee}
                  onChange={(v) => onUpdateDay(selected, { knee: v })}
                />
                <label>
                  Mentalt läge
                  <select
                    value={r.mode ?? ''}
                    onChange={(e) => onUpdateDay(selected, { mode: e.target.value })}
                  >
                    <option value="">Ej angivet</option>
                    {['Machine', 'Kompass', 'Båda'].map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Kommentar: prestation, teknik, ändringar eller vad du gjorde
                <textarea
                  value={r.sessionNote ?? ''}
                  onChange={(e) => onUpdateDay(selected, { sessionNote: e.target.value })}
                />
              </label>
              <div className="row">
                <button
                  className="primary"
                  onClick={() =>
                    onUpdateDay(selected, {
                      status: r.status === 'done' ? '' : 'done',
                    })
                  }
                >
                  {r.status === 'done' ? 'Ångra klar-markering' : 'Spara & markera klart'}
                </button>
                <button
                  className="ghost"
                  onClick={() =>
                    onUpdateDay(selected, {
                      status: r.status === 'skipped' ? '' : 'skipped',
                    })
                  }
                >
                  {r.status === 'skipped' ? 'Ångra avstått' : 'Markera avstått'}
                </button>
              </div>
              <small>
                Passval, övningar och kommentarer sparas per datum. Du kan markera passet klart
                även om du anpassat övningarna.
              </small>
            </div>
          </>
        ) : (
          <div className="card stack">
            <h3>
              {i.elapsed < 0
                ? 'Ditt program har inte startat än.'
                : 'Ditt 12-veckorsprogram är avslutat.'}
            </h3>
            <p>
              {i.elapsed < 0
                ? `Startdatum: ${fmt(state.start)}. Du kan förhandsvisa första passet eller ändra datum under Mer.`
                : 'Din historik finns kvar under Utveckling.'}
            </p>
            <button
              className="primary"
              onClick={() => onSelectDate(i.elapsed < 0 ? state.start : add(state.start, 83))}
            >
              {i.elapsed < 0 ? 'Visa första dagen' : 'Visa sista dagen'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
