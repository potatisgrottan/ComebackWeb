import { add, today, validDate } from '../lib/date';

interface DateBarProps {
  selected: string;
  onChange: (date: string) => void;
}

export function DateBar({ selected, onChange }: DateBarProps) {
  return (
    <div className="datebar">
      <button onClick={() => onChange(add(selected, -1))} aria-label="Föregående dag">
        ‹
      </button>
      <input
        aria-label="Valt datum"
        type="date"
        value={selected}
        onChange={(e) => {
          if (validDate(e.target.value)) onChange(e.target.value);
        }}
      />
      <button onClick={() => onChange(add(selected, 1))} aria-label="Nästa dag">
        ›
      </button>
      <button className="ghost" onClick={() => onChange(today())}>
        Idag
      </button>
    </div>
  );
}
