import { days, getPlan, schedule, workouts } from '../data/program';
import { add, dow, fmt } from '../lib/date';
import type { AppState } from '../types/state';

interface WeekStripProps {
  state: AppState;
  selected: string;
  onSelect: (date: string) => void;
}

export function WeekStrip({ state, selected, onSelect }: WeekStripProps) {
  const mon = add(selected, -dow(selected));
  return (
    <div className="weekstrip">
      {days.map((name, k) => {
        const d = add(mon, k);
        const r = state.days[d];
        const p = getPlan(state, d);
        const code = p?.code ?? workouts[schedule[k]].code;
        return (
          <button
            key={d}
            className={`day ${d === selected ? 'selected' : ''} ${r?.status === 'done' ? 'done' : ''}`}
            onClick={() => onSelect(d)}
            aria-label={fmt(d)}
          >
            <span>{name}</span>
            <strong>{Number(d.slice(-2))}</strong>
            <span>{r?.status === 'done' ? '✓' : r?.status === 'skipped' ? '–' : code}</span>
          </button>
        );
      })}
    </div>
  );
}
