export function AnimatedCheck({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg className="check-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5L9.8 17.5L19 7"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CourtLinesSvg() {
  return (
    <svg
      className="court-lines-svg"
      viewBox="0 0 400 180"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="200" cy="90" r="34" stroke="#d2f66e" strokeWidth="2" />
      <line x1="200" y1="0" x2="200" y2="180" stroke="#d2f66e" strokeWidth="2" />
      <rect x="0" y="42" width="76" height="96" stroke="#ffffff" strokeWidth="2" />
      <path d="M76 62 A28 28 0 0 1 76 118" stroke="#ffffff" strokeWidth="2" />
      <path d="M0 18 A120 120 0 0 1 0 162" stroke="#ffffff" strokeWidth="2" />
      <rect x="324" y="42" width="76" height="96" stroke="#ffffff" strokeWidth="2" />
      <path d="M324 62 A28 28 0 0 0 324 118" stroke="#ffffff" strokeWidth="2" />
      <path d="M400 18 A120 120 0 0 0 400 162" stroke="#ffffff" strokeWidth="2" />
    </svg>
  );
}

export function NavIcon({ name }: { name: 'today' | 'training' | 'food' | 'more' }) {
  if (name === 'today') {
    return (
      <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5.5 9.5V20h13V9.5" />
      </svg>
    );
  }
  if (name === 'training') {
    return (
      <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
      </svg>
    );
  }
  if (name === 'food') {
    return (
      <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 13a8 8 0 0 0 16 0H4z" />
        <path d="M9 5c0 1.5-1 2-1 3.5M12 4c0 1.5-1 2-1 3.5M15 5c0 1.5-1 2-1 3.5" />
      </svg>
    );
  }
  return (
    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}
