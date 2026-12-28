import { aims, blocks, getDayInfo, getPhaseLabel, getPlan } from '../data/program';
import { add, fmt, today } from '../lib/date';
import type { AppState, DayRecord, TabId } from '../types/state';
import { DateBar } from './DateBar';
import { PlanAlerts, ProgressBar, RatingSelect } from './Shared';
import { WeekStrip } from './WeekStrip';

interface TodayViewProps {
  state: AppState;
  selected: string;
  onSelectDate: (d: string) => void;
  onTab: (tab: TabId) => void;
  onUpdateDay: (date: string, patch: Partial<DayRecord>) => void;
}

export function TodayView({
  state,
  selected,
  onSelectDate,
  onTab,
  onUpdateDay,
}: TodayViewProps) {
  const i = getDayInfo(state, selected);
  const p = getPlan(state, selected);
  const r = state.days[selected] ?? {};
  const completed = Object.entries(state.days).filter(([d, x]) => {
    const dp = getPlan(state, d);
    return x.status === 'done' && dp && !dp.rest;
  }).length;
  const mealsDone = Object.values(r.meals ?? {}).filter((x) => x?.done).length;
  const exDone = p?.ex.filter((e) => r.ex?.[e.id]?.done).length ?? 0;
  const rest = p ? p.rest : [3, 6].includes(i.day);

  return (
    <>
      <section className="hero hero-home">
        <div className="hero-copy">
          <div className="eyebrow">OLHEIM · 50 / {getPhaseLabel(state, selected)}</div>
          <h1>
            THE <span>COMEBACK.</span>
          </h1>
          <p className="hero-date">
            {fmt(selected)}
            {selected === today() ? ' · Idag' : ''}
          </p>
          {i.active && (
            <div className="hero-phase">
              <strong>{blocks[i.block - 1]}</strong>
              <p>{aims[i.block - 1]}</p>
              <ProgressBar a={i.elapsed + 1} b={84} />
              <small>Dag {i.elapsed + 1} av 84</small>
            </div>
          )}
        </div>
        <div className="hero-art">
          <img
            src="/assets/olheim-50.webp"
            alt="Basketporträtt i grön SBBK-matchdräkt med nummer 50"
            width={1248}
            height={1248}
            fetchPriority="high"
          />
        </div>
      </section>

      <DateBar selected={selected} onChange={onSelectDate} />
      <WeekStrip state={state} selected={selected} onSelect={onSelectDate} />

      <div className="grid3 section">
        <div className="card">
          <small>Pass i loggen</small>
          <div className="metric">{completed}</div>
        </div>
        <div className="card">
          <small>Övningar</small>
          <div className="metric">
            {exDone}/{p?.ex.length ?? 0}
          </div>
        </div>
        <div className="card">
          <small>Måltider</small>
          <div className="metric">{mealsDone}/6</div>
        </div>
      </div>

      <div className="section stack">
        <div className="row">
          <h2>Dagens plan</h2>
          <span className="tag">{selected === today() ? 'IDAG' : 'VALT DATUM'}</span>
        </div>

        {p ? (
          <>
            <div className="card stack">
              <div className="row">
                <span className="eyebrow">
                  {p.code} · {p.time}
                </span>
                <span className="tag">{p.mode}</span>
              </div>
              <h2>{p.name}</h2>
              <p>{p.focus}</p>
              {p.ex.length > 0 && <ProgressBar a={exDone} b={p.ex.length} />}
              <button className="primary" onClick={() => onTab('training')}>
                Öppna träning &amp; välj pass
              </button>
            </div>
            <PlanAlerts plan={p} record={r} state={state} selected={selected} />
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

        <div className="card stack">
          <div className="eyebrow">Kost · {rest ? 'Vilodag' : 'Träningsdag'}</div>
          <h2>{rest ? '2 700–2 900' : '3 100–3 300'} kcal</h2>
          <p>
            Sex planerade måltider · {state.diet === 1 ? 'Pescetariskt' : 'Kött / fågel'} som
            standard.
          </p>
          <ProgressBar a={mealsDone} b={6} />
          <button className="primary" onClick={() => onTab('food')}>
            Öppna dagens mat
          </button>
        </div>
      </div>

      <section className="section card stack">
        <h2>Daglig check-in</h2>
        <p>Frivilligt. Använd loggen för att märka mönster, inte för att pressa dig.</p>
        <div className="grid">
          <label>
            Morgonvikt (kg)
            <input
              type="number"
              min="0"
              step="0.1"
              inputMode="decimal"
              value={r.weight ?? ''}
              onChange={(e) => onUpdateDay(selected, { weight: e.target.value })}
            />
          </label>
          <label>
            Sömn (timmar)
            <input
              type="number"
              min="0"
              max="24"
              step="0.5"
              value={r.sleep ?? ''}
              onChange={(e) => onUpdateDay(selected, { sleep: e.target.value })}
            />
          </label>
          <RatingSelect
            label="Energi (1–10, 10 = hög)"
            value={r.energy}
            min={1}
            onChange={(v) => onUpdateDay(selected, { energy: v })}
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
        </div>
        <label>
          Dagens anteckning
          <textarea
            value={r.note ?? ''}
            onChange={(e) => onUpdateDay(selected, { note: e.target.value })}
          />
        </label>
      </section>
    </>
  );
}
