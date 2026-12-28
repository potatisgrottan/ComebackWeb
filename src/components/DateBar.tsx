import type { Dict } from '../i18n';
import { add, today, validDate } from '../lib/date';

interface DateBarProps {
  selected: string;
  onChange: (date: string) => void;
  dict: Dict;
}

export function DateBar({ selected, onChange, dict }: DateBarProps) {
  return (
    <div className="datebar">
      <button onClick={() => onChange(add(selected, -1))} aria-label={dict.date.prev}>
        ‹
      </button>
      <input
        aria-label={dict.date.selected}
        type="date"
        value={selected}
        onChange={(e) => {
          if (validDate(e.target.value)) onChange(e.target.value);
        }}
      />
      <button onClick={() => onChange(add(selected, 1))} aria-label={dict.date.next}>
        ›
      </button>
      <button className="ghost" onClick={() => onChange(today())}>
        {dict.date.today}
      </button>
    </div>
  );
}
