import type { ActivePlan } from '../data/program';
import { add } from '../lib/date';
import type { AppState, DayRecord } from '../types/state';

export function ProgressBar({ a, b }: { a: number; b: number }) {
  const pct = b ? Math.round((a / b) * 100) : 0;
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="Genomfört"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function RatingSelect({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string;
  value: string | undefined;
  min?: number;
  onChange: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Ej angivet</option>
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
}: {
  plan: ActivePlan;
  record: DayRecord;
  state: AppState;
  selected: string;
}) {
  const weekMon = add(selected, -((new Date(Date.parse(`${selected}T00:00:00Z`)).getUTCDay() + 6) % 7));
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
      {isWorkWeek && (
        <div className="note">
          Arbetsvecka: prioritera huvudmomenten och anpassa kompletterande volym efter tiden och
          återhämtningen. Det nya schemat anger ingen fast förkortad passlängd.
        </div>
      )}
      {highPain && (
        <div className="note">
          Du har loggat smärta på minst 4/10. Avstå från provocerande hopp och tung belastning; sök
          fysioterapeut vid kvarstående eller återkommande besvär.
        </div>
      )}
    </>
  );
}
