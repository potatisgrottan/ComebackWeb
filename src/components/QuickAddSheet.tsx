import type { Dict } from '../i18n';
import { mealNames } from '../data/program';
import { hapticTick } from '../lib/motion';
import type { DayRecord, TabId } from '../types/state';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  dict: Dict;
  todayRecord: DayRecord;
  onToggleSessionDone: () => void;
  onCheckNextMeal: (idx: number) => void;
  onNavigate: (tab: TabId) => void;
  onToggleLang: () => void;
}

export function QuickAddSheet({
  open,
  onClose,
  dict,
  todayRecord,
  onToggleSessionDone,
  onCheckNextMeal,
  onNavigate,
  onToggleLang,
}: QuickAddSheetProps) {
  if (!open) return null;

  const isSessionDone = todayRecord.status === 'done';
  const nextMealIdx = mealNames.findIndex((_, k) => !todayRecord.meals?.[String(k)]?.done);

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={dict.quickAdd.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel stack">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="row">
          <div>
            <h2>{dict.quickAdd.title}</h2>
            <small>{dict.quickAdd.sub}</small>
          </div>
          <button className="ghost" onClick={onClose}>
            {dict.quickAdd.close}
          </button>
        </div>

        <button
          className="sheet-item"
          onClick={() => {
            hapticTick(isSessionDone ? 10 : [18, 24, 14]);
            onToggleSessionDone();
            onClose();
          }}
        >
          <strong>{isSessionDone ? dict.quickAdd.undoSession : dict.quickAdd.doneSession}</strong>
          <span>{isSessionDone ? '↩' : '✓'}</span>
        </button>

        {nextMealIdx >= 0 ? (
          <button
            className="sheet-item"
            onClick={() => {
              hapticTick(14);
              onCheckNextMeal(nextMealIdx);
              onClose();
            }}
          >
            <strong>{dict.quickAdd.nextMeal(mealNames[nextMealIdx])}</strong>
            <span>+1</span>
          </button>
        ) : (
          <div className="sheet-item" style={{ opacity: 0.72 }}>
            <strong>{dict.quickAdd.allMealsDone}</strong>
          </div>
        )}

        <button
          className="sheet-item"
          onClick={() => {
            onNavigate('today');
            onClose();
            window.setTimeout(() => {
              document.getElementById('daily-checkin')?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
          }}
        >
          <strong>{dict.quickAdd.openCheckin}</strong>
          <span>→</span>
        </button>

        <button
          className="sheet-item"
          onClick={() => {
            onNavigate('progress');
            onClose();
          }}
        >
          <strong>{dict.quickAdd.openProgress}</strong>
          <span>→</span>
        </button>

        <button
          className="sheet-item"
          onClick={() => {
            onNavigate('arcade');
            onClose();
          }}
        >
          <strong>{dict.game.openArcade}</strong>
          <span>🎮</span>
        </button>

        <button
          className="sheet-item"
          onClick={() => {
            onToggleLang();
            onClose();
          }}
        >
          <strong>{dict.quickAdd.toggleLang}</strong>
          <span>🌐</span>
        </button>
      </div>
    </div>
  );
}
