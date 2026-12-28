import type { Dict } from '../i18n';
import { hapticTick } from '../lib/motion';

interface PainSelectorProps {
  label: string;
  value: string | undefined;
  onChange: (val: string) => void;
  dict: Dict;
}

export function PainSelector({ label, value, onChange, dict }: PainSelectorProps) {
  const num = value !== undefined && value !== '' ? Number(value) : null;

  return (
    <div className="pain-block">
      <div className="pain-header">
        <span>{label}</span>
        <span style={{ color: num !== null && num >= 4 ? 'var(--danger-ink)' : 'var(--muted)' }}>
          {num === null ? dict.today.notSet : `${num}/10`}
        </span>
      </div>
      <div className="pain-pills" role="group" aria-label={label}>
        {Array.from({ length: 11 }, (_, n) => {
          const active = num === n;
          const isHigh = n >= 4;
          return (
            <button
              key={n}
              type="button"
              className={`pain-pill ${active ? (isHigh ? 'active-warn' : 'active-ok') : isHigh ? 'high-hint' : ''}`}
              aria-pressed={active}
              onClick={() => {
                hapticTick(isHigh ? [18, 30, 18] : 10);
                onChange(active ? '' : String(n));
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
