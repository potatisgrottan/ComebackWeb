import { getDayInfo, getPlan, mealNames, meals, times } from '../data/program';
import type { Dict } from '../i18n';
import { hapticTick } from '../lib/motion';
import type { AppState, DayRecord, MealRecord } from '../types/state';
import { DateBar } from './DateBar';
import { ProgressBar } from './Shared';

interface FoodViewProps {
  state: AppState;
  selected: string;
  dict: Dict;
  onSelectDate: (d: string) => void;
  onUpdateDay: (date: string, patch: Partial<DayRecord>) => void;
  onUpdateMeal: (date: string, index: number, patch: Partial<MealRecord>) => void;
}

export function FoodView({
  state,
  selected,
  dict,
  onSelectDate,
  onUpdateDay,
  onUpdateMeal,
}: FoodViewProps) {
  const r = state.days[selected] ?? {};
  const i = getDayInfo(state, selected);
  const p = getPlan(state, selected);
  const rest = p ? p.rest : [3, 6].includes(i.day);
  const done = Object.values(r.meals ?? {}).filter((x) => x?.done).length;

  const phaseLabel = i.active
    ? dict.date.weekBlock(i.week, i.block)
    : i.elapsed < 0
      ? dict.date.beforeStart
      : dict.date.finished;

  return (
    <div className="section-enter">
      <div className="eyebrow" style={{ marginTop: 12 }}>
        {dict.food.eyebrow}
        {phaseLabel}
      </div>
      <h1 className="headline-enter">{dict.food.title}</h1>
      <DateBar selected={selected} onChange={onSelectDate} dict={dict} />

      <div className="card hero section">
        <div className="eyebrow">
          {rest ? dict.today.restDay : dict.today.trainingDay} · {dict.food.targetSub}
        </div>
        <h2 style={{ fontSize: 34, marginTop: 6, color: 'var(--hero-ink)' }}>
          {rest ? '2 700–2 900' : '3 100–3 300'} kcal
        </h2>
        <div className="grid3" style={{ marginTop: 12 }}>
          <div>
            <small>{dict.food.protein}</small>
            <h3>200–220 g</h3>
          </div>
          <div>
            <small>{dict.food.carbs}</small>
            <h3>350–400 g</h3>
          </div>
          <div>
            <small>{dict.food.fat}</small>
            <h3>80–90 g</h3>
          </div>
        </div>
        <p style={{ marginTop: 10, fontSize: 13 }}>{dict.food.macroDisclaimer}</p>
      </div>

      <section className="section stack">
        <div className="row">
          <h2>{dict.food.todayMeals}</h2>
          <small>{dict.food.markedCount(done)}</small>
        </div>
        <ProgressBar a={done} b={6} label={dict.food.todayMeals} />
        <label>
          {dict.food.dietForDay}
          <select
            value={r.diet !== undefined ? String(r.diet) : ''}
            onChange={(e) => onUpdateDay(selected, { diet: e.target.value })}
          >
            <option value="">
              {dict.food.defaultLabel(state.diet === 1 ? dict.food.fishShort : dict.food.meatShort)}
            </option>
            <option value="0">{dict.food.meatOption}</option>
            <option value="1">{dict.food.fishOption}</option>
          </select>
        </label>

        {mealNames.map((name, k) => {
          const mr = r.meals?.[String(k)] ?? {};
          const choice =
            String(mr.choice ?? '') !== ''
              ? Number(mr.choice)
              : String(r.diet ?? '') !== ''
                ? Number(r.diet)
                : state.diet;
          const displayTitle = rest && k === 3 ? 'Mellanmål 2' : rest && k === 4 ? 'Middag' : name;

          return (
            <article key={name} className="card meal">
              <input
                type="checkbox"
                aria-label={name}
                checked={Boolean(mr.done)}
                onChange={(e) => {
                  hapticTick(e.target.checked ? 14 : 8);
                  onUpdateMeal(selected, k, { done: e.target.checked });
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="time">
                  {times[k]} · {dict.food.example}
                </div>
                <h3>{displayTitle}</h3>
                <p>{meals[choice === 1 ? 1 : 0][k]}</p>
                <details style={{ marginTop: 8 }}>
                  <summary className="muted" style={{ cursor: 'pointer', fontSize: 13 }}>
                    {dict.food.customizeMeal}
                  </summary>
                  <div className="stack" style={{ marginTop: 8 }}>
                    <label>
                      {dict.food.alternative}
                      <select
                        value={mr.choice !== undefined ? String(mr.choice) : ''}
                        onChange={(e) => onUpdateMeal(selected, k, { choice: e.target.value })}
                      >
                        <option value="">{dict.food.dayDefault}</option>
                        <option value="0">{dict.food.meatOption}</option>
                        <option value="1">{dict.food.fishOption}</option>
                      </select>
                    </label>
                    <label>
                      {dict.food.whatIAte}
                      <textarea
                        value={mr.note ?? ''}
                        onChange={(e) => onUpdateMeal(selected, k, { note: e.target.value })}
                      />
                    </label>
                  </div>
                </details>
              </div>
            </article>
          );
        })}
      </section>

      <section className="section card stack">
        <h2>{dict.food.extrasTitle}</h2>
        <p>{dict.food.extrasBody}</p>
        <label className="check-row">
          <input
            type="checkbox"
            checked={Boolean(r.creatine)}
            onChange={(e) => onUpdateDay(selected, { creatine: e.target.checked })}
          />
          {dict.food.creatine}
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={Boolean(r.collagen)}
            onChange={(e) => onUpdateDay(selected, { collagen: e.target.checked })}
          />
          {dict.food.collagen}
        </label>
        <label>
          {dict.food.water}
          <input
            type="number"
            min="0"
            step="0.1"
            value={r.water ?? ''}
            onChange={(e) => onUpdateDay(selected, { water: e.target.value })}
          />
        </label>
        <p>{dict.food.waterNote}</p>
      </section>
    </div>
  );
}
