import { days, getPlan, schedule, workouts } from '../data/program';
import { add, dow, fmt } from '../lib/date';
import type { Lang } from '../lib/prefs';
import type { AppState } from '../types/state';

const EN_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeekStripProps {
  state: AppState;
  selected: string;
  onSelect: (date: string) => void;
  lang: Lang;
}

export function WeekStrip({ state, selected, onSelect, lang }: WeekStripProps) {
  const mon = add(selected, -dow(selected));
  const labels = lang === 'en' ? EN_DAYS : days;

  return (
    <div className="weekstrip">
      {labels.map((name, k) => {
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
