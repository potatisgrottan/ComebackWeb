import type { AppState } from '../types/state';
import { diff, dow } from '../lib/date';

export interface ExerciseDef {
  id: string;
  name: string;
  target: string;
  desc: string;
  sets: number;
}

export interface WorkoutDef {
  code: string;
  letter: string;
  name: string;
  time: string;
  focus: string;
  mode: string;
  extra?: string;
  rest: boolean;
  ex: ExerciseDef[];
}

export interface ActivePlan extends WorkoutDef {
  id: string;
  scheduledId: string;
  overridden: boolean;
  block: number;
  phaseNote?: string;
}

export interface DayInfo {
  elapsed: number;
  week: number;
  day: number;
  block: number;
  active: boolean;
}

const E = (id: string, name: string, target: string, desc = '', sets = 0): ExerciseDef => ({
  id,
  name,
  target,
  desc,
  sets,
});

export const workouts: Record<string, WorkoutDef> = {
  p1: {
    code: 'P1',
    letter: '1',
    name: 'Isometrisk grund & underkroppsstabilitet',
    time: '55 min',
    focus: 'Senor, knäkontroll och stabilitet i underkroppen',
    mode: 'Styrka · Stabilitet',
    extra: 'SBBK-coachning 17:00',
    rest: false,
    ex: [
      E('p1-calf', 'Isometriskt vad- & hälsenehåll', '3 × 35–45 sek/ben', 'På stepbräda eller viktskiva: stå på ett ben på framfoten med hälen i våg. Håll blicken stilla.', 3),
      E('p1-spanish', 'Isometrisk Spanish squat', '3 × 40 sek', 'Tjockt gummiband runt knävecken, fäst i stolpe. Sitt i cirka 90 grader med rak rygg och pressa ut mot bandet.', 3),
      E('p1-split', 'Isometriskt split squat-håll', '3 × 30 sek/ben', 'Utfallsposition. Bakre knät cirka 2 cm över golvet; främre hälen lätt lyft från golvet.', 3),
      E('p1-rdl', 'Enbens RDL', '3 × 8 reps/ben', 'Rumänska marklyft med hantel eller kettlebell. 3 sekunder ned, explosivt upp.', 3),
      E('p1-step', 'Step-ups med explosivt knälyft', '3 × 6 reps/ben', 'Kliv upp på bänk med hantlar och driv knät explosivt uppåt.', 3),
      E('p1-tib', 'Tibialis raises mot vägg', '3 × 20 reps', 'Kontrollerade repetitioner med ryggen mot väggen.', 3),
    ],
  },
  p2: {
    code: 'P2',
    letter: '2',
    name: 'Atletisk överkropp, bål & löpband-intervaller',
    time: '60 min',
    focus: 'Explosiv överkroppsstyrka, bålstabilitet och löpkapacitet',
    mode: 'Överkropp · Bål · Intervaller',
    rest: false,
    ex: [
      E('p2-landmine', 'Explosiv Landmine Press', '4 × 6 reps/arm', 'Enarms press med skivstång i hörn eller landmine-fäste. Pressa explosivt.', 4),
      E('p2-chin', 'Chins / neutralt latsdrag', '4 × 6–8 reps', 'Neutralt grepp. Avsluta sista repetitionen i sista setet med 5 sekunders isometriskt stopp i toppen.', 4),
      E('p2-row', 'Enarms kabelrodd, halvt knästående', '3 × 10 reps/arm', 'Stabil split stance och kontrollerad rodd.', 3),
      E('p2-pallof', 'Isometrisk Pallof Press', '3 × 25 sek/sida', 'Håll emot rotation i kabelmaskin.', 3),
      E('p2-copenhagen', 'Copenhagen plank', '3 × 20–30 sek/sida', 'Isometrisk ljumskplanka med stöd mot bänk.', 3),
      E('p2-treadmill', 'Löpband-intervaller', '10 × 15 sek snabbt / 30 sek vila', 'Lutning 5–7 %. Snabb löpning på cirka 85–90 % fart. Stå på sidorna under vilan.', 10),
    ],
  },
  p3: {
    code: 'P3',
    letter: '3',
    name: 'Fotarbete, deceleration & sidledskontroll',
    time: '50 min',
    focus: 'Bromsförmåga, sidledsstabilitet och kontrollerade landningar',
    mode: 'Fotarbete · Spänstkontroll',
    rest: false,
    ex: [
      E('p3-stance', 'Isometrisk Defensive Stance', '3 × 40 sek', 'Bred och djup försvarsposition. Låg tyngdpunkt, på framfötterna och aktiva händer.', 3),
      E('p3-skater', 'Lateral skridskohopp (Skater Jumps)', '4 × 5 hopp/ben', 'Frys landningen isometriskt i 3 sekunder efter varje hopp.', 4),
      E('p3-pogo', 'Snabba fotleds-pogo-hopp', '4 × 15 sek', 'Små, snabba hopp på stället och sidleds över en linje.', 4),
      E('p3-sled', 'Släd-push / släd-drag baklänges', '4 × 20 meter', 'Alternativ: tung promenad baklänges på avstängt löpband.', 4),
      E('p3-balance', 'Enbensbalans på balansplatta / Bosu', '3 × 30 sek/ben', 'Lägg till en lätt knäböj medan du håller balansen.', 3),
    ],
  },
  activeRest: {
    code: 'RÖR',
    letter: 'R',
    name: 'Aktiv vila, rörlighet & lätt rehab',
    time: '25 min',
    focus: 'Lugn återhämtning och lätt rehab',
    mode: 'Aktiv återhämtning',
    rest: true,
    ex: [
      E('active-mobility', 'Rörlighet & lätt rehab', '25 min', 'Det nya schemat anger inga enskilda övningar. Logga gärna vad du gjorde i kommentaren efter passet.', 0),
    ],
  },
  p4: {
    code: 'P4',
    letter: '4',
    name: 'Explosiv kraft & dunk-spänst',
    time: '55 min',
    focus: 'Maximal kraftutveckling, hoppkvalitet och ansatsspänst',
    mode: 'Explosivitet · Dunk',
    rest: false,
    ex: [
      E('p4-midpull', 'Isometrisk Mid-Thigh Pull', '4 × 5 sek', 'Dra mot en fastlåst stång i rack med maximal kraft. Full vila, cirka 2 minuter mellan seten.', 4),
      E('p4-trapjump', 'Trap Bar Jumps', '4 × 4 hopp', 'Lätt vikt, cirka 20–25 % av kroppsvikten. Prioritera snabb och explosiv kraftutveckling.', 4),
      E('p4-box', 'Box Jumps', '4 × 4 hopp', 'Landa ljudlöst i atletisk position och håll landningen i 2 sekunder. Kliv alltid ner från lådan.', 4),
      E('p4-swing', 'Kettlebell Swings', '4 × 10 reps', 'Tungt och explosivt från höften.', 4),
      E('p4-approach', 'Enbens ansatshopp', '6–8 maxförsök', 'Utan boll: nudda så högt som möjligt på vägg eller basketkorg i gympasal. Vila 90 sekunder mellan hoppen.', 0),
    ],
  },
  p5: {
    code: 'P5',
    letter: '5',
    name: 'Basketspecifik kondition & atletisk uthållighet',
    time: '50 min',
    focus: 'Uthållighet för basketens upprepade högintensiva insatser',
    mode: 'Kondition · Bål · Axelstabilitet',
    rest: false,
    ex: [
      E('p5-conditioning', 'Konditionsblock', '3 block × 5 min', 'Välj Assault Bike, roddmaskin eller löpband med 4 % lutning. Inuti varje block: 15 sekunder all-out sprint / 15 sekunder lugnt tempo. Vila 2 minuter mellan blocken.', 3),
      E('p5-rkc', 'RKC-planka', '3 × 30 sek', 'Isometrisk bålstabilitet. Ingår i cirkeln med 3 varv.', 3),
      E('p5-sideplank', 'Sidoplanka med benlyft', '3 × 25 sek/sida', 'Kontrollerat benlyft och stabil bål. Ingår i cirkeln med 3 varv.', 3),
      E('p5-deadbug', 'Dead Bug med isometriskt tryck', '3 × 20 sek/sida', 'Pressa handflatan mot motsatt knä. Ingår i cirkeln med 3 varv.', 3),
    ],
  },
  fullRest: {
    code: 'VILA',
    letter: 'V',
    name: 'Full vila',
    time: 'Vila',
    focus: 'Återhämtning',
    mode: 'Vilodag',
    rest: true,
    ex: [],
  },
  korpen: {
    code: '3×3',
    letter: '3×3',
    name: 'Korpen 3x3',
    time: 'Enligt speltid',
    focus: 'Basketspel och matchbelastning',
    mode: 'Basket · 3x3',
    rest: false,
    ex: [
      E('korpen-match', 'Korpen 3x3 – matchlogg', 'Logga speltid / matcher', 'Registrera gärna speltid, antal matcher, känsla och eventuell smärta i kommentaren efteråt.', 0),
    ],
  },
  custom: {
    code: 'EGET',
    letter: 'E',
    name: 'Eget pass / annan aktivitet',
    time: 'Egen tid',
    focus: 'Egen träning eller annan fysisk aktivitet',
    mode: 'Egen logg',
    rest: false,
    ex: [
      E('custom-session', 'Egen aktivitet', 'Beskriv aktivitet i kommentaren', 'Använd kommentarsfältet efter passet för att skriva vad du genomförde.', 0),
    ],
  },
};

export const schedule = ['p1', 'p2', 'p3', 'activeRest', 'p4', 'p5', 'fullRest'] as const;

export const workoutOptions: Array<[string, string]> = [
  ['p1', 'Pass 1 – Isometrisk grund & underkropp'],
  ['p2', 'Pass 2 – Atletisk överkropp & intervaller'],
  ['p3', 'Pass 3 – Fotarbete & deceleration'],
  ['activeRest', 'Aktiv vila / rörlighet & rehab'],
  ['p4', 'Pass 4 – Explosiv kraft & dunk-spänst'],
  ['p5', 'Pass 5 – Basketkondition & uthållighet'],
  ['fullRest', 'Full vila'],
  ['korpen', 'Korpen 3x3 (om ni börjar i januari)'],
  ['custom', 'Eget pass / annan aktivitet'],
];

export const blocks = [
  'Stabilitet & senor',
  'Elastisk kraft',
  'Max spänst & matchflås',
];

export const aims = [
  'Följ de angivna isometriska tiderna och bygg kontroll. Smärta max 3/10.',
  'Öka gradvis intensiteten i pogo-, skridsko- och boxhopp. Depth Drops tillkommer i Pass 3.',
  '3–5 sekunders maximal isometrisk anspänning före explosiva hopp. Maxhöjd på ansatshoppen varje fredag.',
];

export const mealNames = [
  'Frukost',
  'Mellanmål 1',
  'Lunch',
  'Pre-workout',
  'Middag / post-workout',
  'Kvällsmål',
];

export const times = ['07:30', '10:30', '13:00', '15:30', '18:30', '21:00'];

export const meals: string[][] = [
  [
    '2,5 dl havregryn (gröt) + 1 skopa vassleprotein + 1 banan + 1 msk jordnötssmör + 2 kokta ägg.',
    '250 g kvarg eller grekisk yoghurt (0–2 %) + 1 dl bär + 30 g valnötter/mandlar + 1 äpple.',
    '200 g kycklingfilé eller nötfärs (10 %) + 1,5 dl ris/pasta (torrvikt) + 2 dl grönsaker + 1 msk olivolja.',
    '2 riskakor eller 2 skivor surdegsbröd med 100 g kalkonpålägg + 1 frukt.',
    '220 g nötkött, kyckling eller fläskfilé + 350–400 g potatis/sötpotatis + stor sallad + ½ avokado.',
    '250 g keso eller kvarg + 1 dl havregryn/müsli eller 2 kokta ägg på knäckebröd.',
  ],
  [
    '2,5 dl havregryn (gröt) + 1 skopa vassleprotein + 1 banan + 1 msk jordnötssmör + 2 kokta ägg.',
    '250 g kvarg eller grekisk yoghurt + 1 dl bär + 30 g pumpakärnor/mandlar + 1 päron/äpple.',
    '200 g laxfilé (eller 220 g torsk/sej + 1 msk olivolja) + 1,5 dl ris/quinoa (torrvikt) + 2 dl grönsaker.',
    '2 skivor surdegsbröd med 3 ägg (eller 150 g räkor/tonfisk) + 1 banan.',
    '220 g torsk, sej, tonfisk eller räkor + 350–400 g potatis/sötpotatis + 1 dl edamamebönor + 1 msk olivolja.',
    '250 g keso eller kvarg + 1 dl bär + 2 skivor fullkornsknäckebröd med ost/avokado.',
  ],
];

export const tests = [
  'Morgonvikt (kg)',
  'Stående vertikalhopp (cm)',
  'Ansatshopp 1 ben – höjd / ring',
  'Ansatshopp 2 ben – höjd / ring',
  'Trap Bar / knäböj (3–5 reps, kg)',
  'Suicides / 17-linjers (sek)',
  'Vänster fotled & knä (1–10, 10 = smärtfri)',
];

export const days = ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'];

export function getDayInfo(state: AppState, d: string): DayInfo {
  const elapsed = diff(d, state.start);
  const week = Math.floor(elapsed / 7) + 1;
  const day = dow(d);
  return {
    elapsed,
    week,
    day,
    block: Math.min(3, Math.max(1, Math.ceil(week / 4))),
    active: elapsed >= 0 && elapsed < 84,
  };
}

export function getPhaseLabel(state: AppState, d: string): string {
  const i = getDayInfo(state, d);
  return i.active
    ? `VECKA ${i.week} / 12 · BLOCK ${i.block}`
    : i.elapsed < 0
      ? 'FÖRE PROGRAMSTART'
      : 'PROGRAMMET AVSLUTAT';
}

export function getPlan(state: AppState, d: string): ActivePlan | null {
  const i = getDayInfo(state, d);
  const choice = state.days[d]?.workoutChoice || '';
  const id = choice || schedule[i.day];
  if (!i.active && !choice) return null;

  const base = workouts[id] || workouts.custom;
  const p: ActivePlan = {
    ...JSON.parse(JSON.stringify(base)),
    id,
    scheduledId: schedule[i.day],
    overridden: Boolean(choice && choice !== schedule[i.day]),
    block: i.block,
  };

  if (i.active && i.block === 1) {
    p.phaseNote =
      'Vecka 1–4 · Stabilitet & senor: följ de angivna isometriska tiderna, prioritera kontroll och håll smärta på max 3/10.';
  }

  if (i.active && i.block === 2) {
    p.phaseNote =
      'Vecka 5–8 · Elastisk kraft: öka gradvis intensiteten i pogo-, skridsko- och boxhopp. Depth Drops från 30 cm med 2 sekunders fryst enbenslandning tillkommer i Pass 3.';
    if (id === 'p3') {
      for (const e of p.ex) {
        if (e.id === 'p3-skater' || e.id === 'p3-pogo') {
          e.desc += ' Öka intensiteten gradvis under detta block och behåll kontrollen.';
        }
      }
      p.ex.push(
        E(
          'p3-depth',
          'Depth Drops från 30 cm',
          'Kliv ner från 30 cm och frys landningen på ett ben i 2 sek',
          'Tillkommer vecka 5–8 som landnings- och decelerationsövning. Det nya schemat anger inte antal set eller repetitioner; fyll i egen dosering om du och din coach har bestämt den.',
        ),
      );
    }
    if (id === 'p4') {
      const box = p.ex.find((e) => e.id === 'p4-box');
      if (box) {
        box.desc += ' Under vecka 5–8: öka intensiteten gradvis med bibehållen landningskontroll.';
      }
    }
  }

  if (i.active && i.block === 3) {
    p.phaseNote =
      'Vecka 9–12 · Max spänst & matchflås: använd 3–5 sekunders maximal isometrisk anspänning före explosiva hopp. Ansatshoppen på fredagar görs med fokus på maxhöjd.';
    if (id === 'p4') {
      const pull = p.ex.find((e) => e.id === 'p4-midpull');
      if (pull) {
        pull.target = '4 × 3–5 sek';
        pull.desc =
          'Dra mot en fastlåst stång i rack med maximal kraft i 3–5 sekunder före de explosiva hoppen. Full vila, cirka 2 minuter mellan seten.';
      }
      const jump = p.ex.find((e) => e.id === 'p4-approach');
      if (jump) {
        jump.target = '6–8 maxförsök · maxhöjd';
        jump.desc += ' Under vecka 9–12: prioritera maximal höjd på varje ansatshopp.';
      }
    }
  }

  return p;
}
