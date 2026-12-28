import { getDayInfo, getPhaseLabel, getPlan, mealNames, meals, times } from '../data/program';
import type { AppState, DayRecord, MealRecord } from '../types/state';
import { DateBar } from './DateBar';
import { ProgressBar } from './Shared';

interface FoodViewProps {
  state: AppState;
  selected: string;
  onSelectDate: (d: string) => void;
  onUpdateDay: (date: string, patch: Partial<DayRecord>) => void;
  onUpdateMeal: (date: string, index: number, patch: Partial<MealRecord>) => void;
}

export function FoodView({
  state,
  selected,
  onSelectDate,
  onUpdateDay,
  onUpdateMeal,
}: FoodViewProps) {
  const r = state.days[selected] ?? {};
  const i = getDayInfo(state, selected);
  const p = getPlan(state, selected);
  const rest = p ? p.rest : [3, 6].includes(i.day);
  const done = Object.values(r.meals ?? {}).filter((x) => x?.done).length;

  return (
    <>
      <div className="eyebrow">Kostplan · {getPhaseLabel(state, selected)}</div>
      <h1>Mat.</h1>
      <DateBar selected={selected} onChange={onSelectDate} />

      <div className="hero">
        <div className="eyebrow">
          {rest ? 'Vilodag' : 'Träningsdag'} · riktvärde enligt programmet
        </div>
        <h2 style={{ fontSize: 36, marginTop: 8 }}>
          {rest ? '2 700–2 900' : '3 100–3 300'} kcal
        </h2>
        <div className="grid3" style={{ marginTop: 14 }}>
          <div>
            <small>Protein</small>
            <h3>200–220 g</h3>
          </div>
          <div>
            <small>Kolhydrater</small>
            <h3>350–400 g</h3>
          </div>
          <div>
            <small>Fett</small>
            <h3>80–90 g</h3>
          </div>
        </div>
        <p style={{ marginTop: 12, fontSize: 13 }}>
          Programmets övergripande makromål. Måltiderna är exempel, inte näringsberäknade; för
          vilodagar anges inga separata portioner.
        </p>
      </div>

      <section className="section stack">
        <div className="row">
          <h2>Dagens måltider</h2>
          <small>{done}/6 markerade</small>
        </div>
        <ProgressBar a={done} b={6} />
        <label>
          Matval för dagen
          <select
            value={r.diet !== undefined ? String(r.diet) : ''}
            onChange={(e) => onUpdateDay(selected, { diet: e.target.value })}
          >
            <option value="">Standard ({state.diet === 1 ? 'fisk' : 'kött'})</option>
            <option value="0">A · Kött / fågel</option>
            <option value="1">B · Pescetariskt</option>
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
                aria-label={`${name} uppäten`}
                checked={Boolean(mr.done)}
                onChange={(e) => onUpdateMeal(selected, k, { done: e.target.checked })}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="time">{times[k]} · exempel</div>
                <h3>{displayTitle}</h3>
                <p>{meals[choice === 1 ? 1 : 0][k]}</p>
                <details style={{ marginTop: 10 }}>
                  <summary className="muted">Anpassa måltid / logga</summary>
                  <div className="stack" style={{ marginTop: 8 }}>
                    <label>
                      Alternativ
                      <select
                        value={mr.choice !== undefined ? String(mr.choice) : ''}
                        onChange={(e) => onUpdateMeal(selected, k, { choice: e.target.value })}
                      >
                        <option value="">Dagens standard</option>
                        <option value="0">Kött / fågel</option>
                        <option value="1">Pescetariskt</option>
                      </select>
                    </label>
                    <label>
                      Vad jag faktiskt åt / ändringar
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
        <h2>Kost &amp; vätska</h2>
        <p>
          Kostschemat och måltiderna är oförändrade från föregående version. Det nya
          träningsschemat anger inga särskilda tillskottsdagar, så sidan kopplar inte längre
          kollagen automatiskt till de gamla passbokstäverna. Logga bara det du faktiskt använder.
        </p>
        <label className="check-row">
          <input
            type="checkbox"
            checked={Boolean(r.creatine)}
            onChange={(e) => onUpdateDay(selected, { creatine: e.target.checked })}
          />
          Kreatin loggat (frivilligt)
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={Boolean(r.collagen)}
            onChange={(e) => onUpdateDay(selected, { collagen: e.target.checked })}
          />
          Kollagen / C-vitamin loggat (frivilligt)
        </label>
        <label>
          Vatten (liter, frivilligt)
          <input
            type="number"
            min="0"
            step="0.1"
            value={r.water ?? ''}
            onChange={(e) => onUpdateDay(selected, { water: e.target.value })}
          />
        </label>
        <p>
          Programmet nämner 3–3,5 liter vatten som riktvärde; behovet varierar med bland annat
          svettning och klimat. Drick inte för att tvinga upp en siffra.
        </p>
      </section>
    </>
  );
}
