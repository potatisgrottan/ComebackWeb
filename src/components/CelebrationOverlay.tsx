import type { Dict } from '../i18n';

export interface CelebrationItem {
  eyebrow: string;
  title: string;
  subtitle: string;
}

export function CelebrationOverlay({
  item,
  dict,
  onDismiss,
}: {
  item: CelebrationItem | null;
  dict: Dict;
  onDismiss: () => void;
}) {
  if (!item) return null;

  return (
    <div
      className="celebrate-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onDismiss}
    >
      <div className="celebrate-card">
        <div className="eyebrow" style={{ color: '#d2f66e' }}>
          {item.eyebrow}
        </div>
        <div className="celebrate-title">{item.title}</div>
        <p style={{ color: '#d8eadc' }}>{item.subtitle}</p>
        <small style={{ color: '#e5bd5e', marginTop: 8 }}>{dict.game.tapToClose}</small>
      </div>
    </div>
  );
}
