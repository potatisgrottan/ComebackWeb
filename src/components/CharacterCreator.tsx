import { useState } from 'react';
import { GAME_CONFIG, type CharacterClass } from '../config/gameConfig';
import { tests } from '../data/program';
import type { Dict } from '../i18n';
import type { AppState, CharacterProfile } from '../types/state';

interface CharacterCreatorProps {
  open: boolean;
  state: AppState;
  dict: Dict;
  onClose: () => void;
  onSaveProfile: (profile: CharacterProfile) => void;
  onUpdateBaselineTest: (field: string, value: string) => void;
}

export function CharacterCreator({
  open,
  state,
  dict,
  onClose,
  onSaveProfile,
  onUpdateBaselineTest,
}: CharacterCreatorProps) {
  const existing = state.game?.character;
  const [step, setStep] = useState(1);
  const [name, setName] = useState(existing?.name || 'Olle');
  const [number, setNumber] = useState(existing?.number || '50');
  const [characterClass, setCharacterClass] = useState<CharacterClass>(
    existing?.characterClass || 'Slasher',
  );
  const [targetRole, setTargetRole] = useState(existing?.targetRole || '');
  const [cvReady, setCvReady] = useState(Boolean(existing?.cvReady));
  const [weeklyAppsGoal, setWeeklyAppsGoal] = useState(existing?.weeklyAppsGoal ?? 5);
  const [goalTraining, setGoalTraining] = useState(existing?.goalTraining || '');
  const [goalCareer, setGoalCareer] = useState(existing?.goalCareer || '');
  const [goalRecovery, setGoalRecovery] = useState(existing?.goalRecovery || '');

  if (!open) return null;
  const baseline = state.tests['0'] ?? {};
  const t = dict.game.charCreator;

  const handleFinish = () => {
    onSaveProfile({
      name: name.trim() || 'Olle',
      number: number.trim() || '50',
      characterClass,
      targetRole: targetRole.trim(),
      cvReady,
      weeklyAppsGoal: Math.max(1, Number(weeklyAppsGoal) || 5),
      goalTraining: goalTraining.trim(),
      goalCareer: goalCareer.trim(),
      goalRecovery: goalRecovery.trim(),
      createdAt: existing?.createdAt || new Date().toISOString(),
      skipped: false,
    });
    setStep(1);
    onClose();
  };

  const handleSkip = () => {
    if (!existing) {
      onSaveProfile({
        name: name.trim() || 'Olle',
        number: number.trim() || '50',
        characterClass,
        targetRole: '',
        cvReady: false,
        weeklyAppsGoal: 5,
        goalTraining: '',
        goalCareer: '',
        goalRecovery: '',
        skipped: true,
      });
    }
    setStep(1);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="row">
          <div>
            <div className="eyebrow" style={{ color: '#e5bd5e' }}>
              {t.stepOf(step)}
            </div>
            <h2 style={{ fontFamily: 'Cinzel, Georgia, serif', color: '#f5f0de' }}>{t.title}</h2>
          </div>
          <button type="button" className="ghost" style={{ color: '#c7d5c9' }} onClick={handleSkip}>
            {t.skipAll}
          </button>
        </div>

        {step === 1 && (
          <div className="stack">
            <label>
              {t.nameLabel}
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              {t.numberLabel}
              <input value={number} inputMode="numeric" onChange={(e) => setNumber(e.target.value)} />
            </label>
            <div>
              <small style={{ display: 'block', marginBottom: 6, color: '#c7d5c9' }}>
                {t.classLabel}
              </small>
              <div className="class-grid">
                {GAME_CONFIG.classes.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    className={`class-pill ${characterClass === cls ? 'selected' : ''}`}
                    onClick={() => setCharacterClass(cls)}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <small style={{ color: '#c7d5c9' }}>{t.baselineIntro}</small>
            {tests.map((label, k) => (
              <label key={label}>
                {label}
                <input
                  type="text"
                  value={baseline[String(k)] ?? ''}
                  onChange={(e) => onUpdateBaselineTest(String(k), e.target.value)}
                />
              </label>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            <label>
              {t.careerRoleLabel}
              <input
                value={targetRole}
                placeholder="e.g. Frontend / Fullstack Developer"
                onChange={(e) => setTargetRole(e.target.value)}
              />
            </label>
            <label className="check-row" style={{ color: '#f5f0de' }}>
              <input
                type="checkbox"
                checked={cvReady}
                onChange={(e) => setCvReady(e.target.checked)}
              />
              {t.cvReadyLabel}
            </label>
            <label>
              {t.weeklyAppsLabel}
              <input
                type="number"
                min="1"
                max="50"
                value={weeklyAppsGoal}
                onChange={(e) => setWeeklyAppsGoal(Number(e.target.value))}
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="stack">
            <label>
              {t.goalTrainingLabel}
              <input
                value={goalTraining}
                placeholder="e.g. Dunk back / pain-free knee"
                onChange={(e) => setGoalTraining(e.target.value)}
              />
            </label>
            <label>
              {t.goalCareerLabel}
              <input
                value={goalCareer}
                placeholder="e.g. Land first dev interviews"
                onChange={(e) => setGoalCareer(e.target.value)}
              />
            </label>
            <label>
              {t.goalRecoveryLabel}
              <input
                value={goalRecovery}
                placeholder="e.g. 7.5 h sleep & consistent meals"
                onChange={(e) => setGoalRecovery(e.target.value)}
              />
            </label>
          </div>
        )}

        <div className="row" style={{ marginTop: 4 }}>
          {step > 1 ? (
            <button
              type="button"
              className="ghost"
              style={{ color: '#f5f0de', borderColor: '#2f5a48' }}
              onClick={() => setStep((s) => s - 1)}
            >
              {t.back}
            </button>
          ) : (
            <span />
          )}
          {step < 4 ? (
            <button
              type="button"
              style={{ background: '#e5bd5e', color: '#1b1404', borderColor: '#e5bd5e' }}
              onClick={() => setStep((s) => s + 1)}
            >
              {t.next}
            </button>
          ) : (
            <button
              type="button"
              style={{ background: '#e5bd5e', color: '#1b1404', borderColor: '#e5bd5e' }}
              onClick={handleFinish}
            >
              {t.finish}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
