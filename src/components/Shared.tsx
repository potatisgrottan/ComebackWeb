import type { ActivePlan } from '../data/program';
import type { Dict } from '../i18n';
import { add } from '../lib/date';
import type { AppState, DayRecord } from '../types/state';

export function ProgressBar({ a, b, label }: { a: number; b: number; label?: string }) {
  const pct = b ? Math.round((a / b) * 100) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

export function RatingSelect({
  label,
  value,
  min = 0,
  notSetLabel = 'Ej angivet',
  onChange,
}: {
  label: string;
  value: string | undefined;
  min?: number;
  notSetLabel?: string;
  onChange: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{notSetLabel}</option>
        {Array.from({ length: 11 - min }, (_, n) => n + min).map((n) => (
          <option key={n} value={String(n)}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PlanAlerts({
  plan,
  record,
  state,
  selected,
  dict,
  onSkipNoPenalty,
}: {
  plan: ActivePlan;
  record: DayRecord;
  state: AppState;
  selected: string;
  dict: Dict;
  onSkipNoPenalty?: () => void;
}) {
  const weekMon = add(
    selected,
    -((new Date(Date.parse(`${selected}T00:00:00Z`)).getUTCDay() + 6) % 7),
  );
  const isWorkWeek = !plan.rest && state.workWeeks.includes(weekMon);
  const highPain =
    (record.ankle !== undefined && record.ankle !== '' && Number(record.ankle) >= 4) ||
    (record.knee !== undefined && record.knee !== '' && Number(record.knee) >= 4);

  return (
    <>
      {plan.phaseNote && <div className="note">{plan.phaseNote}</div>}
      {plan.extra && (
        <div className="card">
          <strong>{plan.extra}</strong>
        </div>
      )}
      {isWorkWeek && <div className="note">{dict.today.workWeekNote}</div>}
      {highPain && (
        <div className="note" role="alert">
          <div>{dict.today.painWarning}</div>
          {onSkipNoPenalty && record.status !== 'skipped' && (
            <div className="row">
              <button type="button" onClick={onSkipNoPenalty}>
                {dict.today.skipNoPenalty}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
