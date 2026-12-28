import { useState } from 'react';
import { getPlan, tests } from '../data/program';
import type { Dict } from '../i18n';
import { add, fmt } from '../lib/date';
import type { AppState, WeekRecord } from '../types/state';
import { RatingSelect } from './Shared';

interface ProgressViewProps {
  state: AppState;
  dict: Dict;
  onUpdateTest: (stage: string, field: string, value: string) => void;
  onUpdateWeek: (week: number, patch: Partial<WeekRecord>) => void;
  onOpenDate: (date: string) => void;
}

function TrendChart({
  values,
  unit,
  dict,
}: {
  values: Array<{ d: string; v: number }>;
  unit: string;
  dict: Dict;
}) {
  if (!values.length) return <p>{dict.progress.noValues}</p>;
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
        <path
          d="M35 105H335 M35 65H335 M35 25H335"
          stroke="var(--line)"
          strokeDasharray="3 4"
          fill="none"
        />
        <polyline
          points={xs.map((x, j) => `${x},${ys[j]}`).join(' ')}
          stroke="var(--accent)"
          strokeWidth={2.5}
          fill="none"
          strokeLinejoin="round"
        />
        {xs.map((x, j) => (
          <circle key={j} cx={x} cy={ys[j]} r={3.5} fill="var(--accent)" />
        ))}
        <text x={35} y={125} fill="var(--muted)" fontSize={10}>
          {values[0].d}
        </text>
        <text x={335} y={125} textAnchor="end" fill="var(--muted)" fontSize={10}>
          {values[values.length - 1].d}
        </text>
        <text x={35} y={14} fill="var(--muted)" fontSize={10}>
          {unit}
        </text>
      </svg>
      <p>
        <strong style={{ color: 'var(--ink)' }}>
          {dict.progress.latest(values[values.length - 1].v, unit, values.length)}
        </strong>
      </p>
    </>
  );
}

export function ProgressView({
  state,
  dict,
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
    <div className="section-enter">
      <div className="eyebrow" style={{ marginTop: 12 }}>
        {dict.progress.eyebrow}
      </div>
      <h1 className="headline-enter">{dict.progress.title}</h1>
      <p style={{ marginTop: 4 }}>{dict.progress.subtitle}</p>

      <div className="grid section">
        <div className="card stack">
          <h3>{dict.progress.morningWeight}</h3>
          <TrendChart values={weights} unit="kg" dict={dict} />
        </div>
        <div className="card stack">
          <h3>{dict.progress.verticalJump}</h3>
          <TrendChart values={jumpStats} unit="cm" dict={dict} />
        </div>
      </div>

      <section className="section card stack">
        <h2>{dict.progress.testLog}</h2>
        <p>{dict.progress.testSub}</p>
        <small style={{ color: 'var(--accent)' }}>{dict.progress.testPainNote}</small>
        <div className="row">
          {['0', '6', '12'].map((k) => (
            <button
              key={k}
              className={testStage === k ? 'primary' : 'ghost'}
              onClick={() => setTestStage(k)}
            >
              {k === '0' ? dict.progress.baseline : dict.progress.week(Number(k))}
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
          {dict.progress.notes}
          <textarea
            value={t.note ?? ''}
            onChange={(e) => onUpdateTest(testStage, 'note', e.target.value)}
          />
        </label>
      </section>

      <section className="section card stack">
        <h2>{dict.progress.weeklyLog}</h2>
        <label>
          {dict.progress.chooseWeek}
          <select value={weekEdit} onChange={(e) => setWeekEdit(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, k) => (
              <option key={k + 1} value={k + 1}>
                {dict.progress.week(k + 1)} · {add(state.start, k * 7)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid">
          <label>
            {dict.progress.weightKg}
            <input
              type="number"
              min="0"
              step="0.1"
              value={w.weight ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { weight: e.target.value })}
            />
          </label>
          <label>
            {dict.progress.trapBar}
            <input
              type="text"
              value={w.trap ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { trap: e.target.value })}
            />
          </label>
          <label>
            {dict.progress.benchChins}
            <input
              type="text"
              value={w.bench ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { bench: e.target.value })}
            />
          </label>
          <label>
            {dict.progress.jumpStatus}
            <input
              type="text"
              value={w.jump ?? ''}
              onChange={(e) => onUpdateWeek(weekEdit, { jump: e.target.value })}
            />
          </label>
          <RatingSelect
            label={dict.progress.jointPainFree}
            value={w.joint}
            min={1}
            notSetLabel={dict.today.notSet}
            onChange={(v) => onUpdateWeek(weekEdit, { joint: v })}
          />
          <RatingSelect
            label={dict.progress.energy}
            value={w.energy}
            min={1}
            notSetLabel={dict.today.notSet}
            onChange={(v) => onUpdateWeek(weekEdit, { energy: v })}
          />
        </div>
        <label>
          {dict.progress.mentalComment}
          <textarea
            value={w.note ?? ''}
            onChange={(e) => onUpdateWeek(weekEdit, { note: e.target.value })}
          />
        </label>
      </section>

      <section className="section stack">
        <h2>{dict.progress.history}</h2>
        {hist.length > 0 ? (
          hist.map(([d, r]) => (
            <button key={d} className="historyrow" onClick={() => onOpenDate(d)}>
              <div>
                <strong>{fmt(d)}</strong>
                <div className="muted">
                  {getPlan(state, d)?.name ?? dict.progress.outsideProgram} ·{' '}
                  {dict.progress.mealsShort(
                    Object.values(r.meals ?? {}).filter((m) => m?.done).length,
                  )}
                </div>
              </div>
              <span className="status">
                {r.status === 'done'
                  ? dict.progress.done
                  : r.status === 'skipped'
                    ? dict.progress.skipped
                    : dict.progress.logged}{' '}
                ›
              </span>
            </button>
          ))
        ) : (
          <div className="card empty">{dict.progress.emptyHistory}</div>
        )}
      </section>
    </div>
  );
}
