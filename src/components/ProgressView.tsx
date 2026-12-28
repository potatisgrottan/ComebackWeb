import { useState } from 'react';
import { getPlan, tests } from '../data/program';
import { add, fmt } from '../lib/date';
import type { AppState, WeekRecord } from '../types/state';
import { RatingSelect } from './Shared';

interface ProgressViewProps {
  state: AppState;
  onUpdateTest: (stage: string, field: string, value: string) => void;
  onUpdateWeek: (week: number, patch: Partial<WeekRecord>) => void;
  onOpenDate: (date: string) => void;
}

function TrendChart({ values, unit }: { values: Array<{ d: string; v: number }>; unit: string }) {
  if (!values.length) return <p>Inga mätvärden ännu.</p>;
  let min = Math.min(...values.map((x) => x.v));
  let max = Math.max(...values.map((x) => x.v));
  const pad = Math.max((max - min) * 0.15, 0.5);
  min -= pad;
  max += pad;
  const xs = values.map((_, j) =>
    values.length === 1 ? 180 : 35 + (j * 300) / (values.length - 1),
  );
  const ys = values.map((x) => 105 - ((x.v - min) / (max - min)) * 80);

  return (
    <>
      <svg
        className="chart"
        viewBox="0 0 360 135"
        role="img"
        aria-label={`Trend: ${values.map((x) => `${x.v} ${unit}`).join(', ')}`}
      >
        <path d="M35 105H335 M35 65H335 M35 25H335" stroke="#cbd5cb" strokeDasharray="3 4" fill="none" />
        <polyline
          points={xs.map((x, j) => `${x},${ys[j]}`).join(' ')}
          stroke="#075b38"
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
        />
        {xs.map((x, j) => (
          <circle key={j} cx={x} cy={ys[j]} r={3.5} fill="#075b38" />
        ))}
        <text x={35} y={125} fill="#52645a" fontSize={10}>
          {values[0].d}
        </text>
        <text x={335} y={125} textAnchor="end" fill="#52645a" fontSize={10}>
          {values[values.length - 1].d}
        </text>
        <text x={35} y={14} fill="#52645a" fontSize={10}>
          {unit}
        </text>
      </svg>
      <p>
        <strong style={{ color: 'var(--ink)' }}>
          {values[values.length - 1].v} {unit}
        </strong>{' '}
        senaste · {values.length} mätningar
      </p>
    </>
  );
}

export function ProgressView({
  state,
  onUpdateTest,
  onUpdateWeek,
  onOpenDate,
}: ProgressViewProps) {
  const [testStage, setTestStage] = useState('0');
  const [weekEdit, setWeekEdit] = useState(1);

  const entries = Object.entries(state.days).sort(([a], [b]) => b.localeCompare(a));
  const weights = entries
    .filter(([, r]) => r.weight !== undefined && r.weight !== '' && Number.isFinite(Number(r.weight)))
    .reverse()
    .map(([d, r]) => ({ d: d.slice(5), v: Number(r.weight) }));

  const jumpStats = ['0', '6', '12']
    .map((k) => ({ d: `V${k}`, v: parseFloat(String(state.tests[k]?.['1'] ?? '').replace(',', '.')) }))
    .filter((x) => Number.isFinite(x.v));

  const w = state.weeks[String(weekEdit)] ?? {};
  const t = state.tests[testStage] ?? {};

  const hist = entries.filter(
    ([, r]) =>
      r.status ||
      r.workoutChoice ||
      Object.keys(r.ex ?? {}).length > 0 ||
      r.weight ||
      r.note ||
      Object.values(r.meals ?? {}).some((m) => m?.done || m?.note) ||
      r.sessionNote,
  );

  return (
    <>
      <div className="eyebrow">Utveckling över tid</div>
      <h1>Din resa.</h1>

      <div className="grid section">
        <div className="card stack">
          <h3>Morgonvikt</h3>
          <TrendChart values={weights} unit="kg" />
        </div>
        <div className="card stack">
          <h3>Stående vertikalhopp</h3>
          <TrendChart values={jumpStats} unit="cm" />
        </div>
      </div>

      <section className="section card stack">
        <h2>Testlogg</h2>
        <p>Före start, efter vecka 6 och efter vecka 12.</p>
        <div className="row">
          {['0', '6', '12'].map((k) => (
            <button
              key={k}
              className={testStage === k ? 'primary' : 'ghost'}
              onClick={() => setTestStage(k)}
            >
              {k === '0' ? 'Baslinje' : `Vecka ${k}`}
            </button>
          ))}
        </div>
        {tests.map((name, k) => (
          <label key={name}>
            {name}
            <input
              type="text"
              value={t[String(k)] ?? ''}
              onChange={(e) => onUpdateTest(testStage, String(k), e.target.value)}
            />
          </label>
        ))}
        <label>
          Anteckningar
          <textarea
            value={t.note ?? ''}
            onChange={(e) => onUpdateTest(testStage, 'note', e.target.value)}
          />
        </label>
      </section>

      <section className="section card stack">
        <h2>Veckologg</h2>
        <label>
          Välj vecka
          <select value={weekEdit} onChange={(e) => setWeekEdit(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, k) => (
              <option key={k + 1} value={k + 1}>
                Vecka {k + 1} · {add(state.start, k * 7)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid">
          <label>
            Vikt (kg)
            <input
              type="number"
              min="0"
              step="0.1"
              value={w.weight ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { weight: e.target.value })}
            />
          </label>
          <label>
            Trap Bar / böj (kg × reps)
            <input
              type="text"
              value={w.trap ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { trap: e.target.value })}
            />
          </label>
          <label>
            Bänk / chins
            <input
              type="text"
              value={w.bench ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { bench: e.target.value })}
            />
          </label>
          <label>
            Hopp / dunkstatus
            <input
              type="text"
              value={w.jump ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { jump: e.target.value })}
            />
          </label>
          <RatingSelect
            label="Fotled & knä (1–10, 10 = smärtfri)"
            value={w.joint}
            min={1}
            onChange={(v) => onUpdateWeek(weekEdit, { joint: v })}
          />
          <RatingSelect
            label="Energi (1–10)"
            value={w.energy}
            min={1}
            onChange={(v) => onUpdateWeek(weekEdit, { energy: v })}
          />
        </div>
        <label>
          Mental kommentar (Machine / Kompass)
          <textarea
            value={w.note ?? ''}
            onChange={(e) => onUpdateWeek(weekEdit, { note: e.target.value })}
          />
        </label>
      </section>

      <section className="section stack">
        <h2>Historik</h2>
        {hist.length > 0 ? (
          hist.map(([d, r]) => (
            <button key={d} className="historyrow" onClick={() => onOpenDate(d)}>
              <div>
                <strong>{fmt(d)}</strong>
                <div className="muted">
                  {getPlan(state, d)?.name ?? 'Utanför programmet'} ·{' '}
                  {Object.values(r.meals ?? {}).filter((m) => m?.done).length}/6 måltider
                </div>
              </div>
              <span className="status">
                {r.status === 'done'
                  ? 'Klart ✓'
                  : r.status === 'skipped'
                    ? 'Avstått'
                    : 'Loggat'}{' '}
                ›
              </span>
            </button>
          ))
        ) : (
          <div className="card empty">Din historik visas här när du börjar logga.</div>
        )}
      </section>
    </>
  );
}
