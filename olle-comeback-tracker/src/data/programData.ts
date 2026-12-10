export interface Exercise {
  name: string;
  setsReps: string;
  note?: string;
}


export interface WorkoutSession {
  id: string;
  day: string;
  title: string;
  focus: string;
  duration: string;
  mentalMode: 'THE KILLING MACHINE' | 'KOMPASS' | 'HYBRID';
  exercises: Exercise[];
  block2Adjustment: string;
  block3Adjustment: string;
}

export interface BaselineMetric {
  id: string;
  label: string;
  unit: string;
  week0: string;
  week6: string;
  week12: string;
  notes: string;
}

export interface WeekLog {
  week: number;
  weight: string;
  trapBarOrSquat: string;
  benchOrChins: string;
  jumpDunkStatus: string;
  ankleKneeScore: string;
  mentalComment: string;
  completedSessions: string[];
}

export interface Meal {
  id: number;
  name: string;
  time: string;
  meatOption: string;
  pescatarianOption: string;
}

export const INITIAL_BASELINE: BaselineMetric[] = [
  { id: 'weight', label: 'Morgonvikt', unit: 'kg', week0: '', week6: '', week12: '', notes: 'Start: ~95-102 kg | Mål: 94-96 kg' },
  { id: 'vert', label: 'Stående vertikalhopp', unit: 'cm', week0: '', week6: '', week12: '', notes: '' },
  { id: 'approach1', label: 'Ansatshopp 1 ben', unit: 'höjd på ring/planka', week0: '', week6: '', week12: '', notes: '' },
  { id: 'approach2', label: 'Ansatshopp 2 ben', unit: 'höjd på ring/planka', week0: '', week6: '', week12: '', notes: '' },
  { id: 'trapbar', label: 'Trap Bar Marklyft / Knäböj', unit: '3-5 reps, kg', week0: '', week6: '', week12: '', notes: '' },
  { id: 'suicides', label: 'Suicides / 17-linjers', unit: 'sek', week0: '', week6: '', week12: '', notes: '' },
  { id: 'joint', label: 'Vänster fotled & knä', unit: '1-10 (10 = smärtfri)', week0: '', week6: '', week12: '', notes: 'Förebyggande fokus' },
];

export const WORKOUT_SESSIONS: WorkoutSession[] = [
  {
    id: 'pass-a',
    day: 'Måndag',
    title: 'Pass A: Underkropp Styrka + Skadeprevention',
    focus: 'Maxstyrka, knä- & fotledsstyvhet (+ SBBK Coachning 17:00)',
    duration: '60 min (40–45 min IUG-veckor)',
    mentalMode: 'THE KILLING MACHINE',
    exercises: [
      { name: '1. Uppvärmning & Fotled/Knä (10 min)', setsReps: 'Tibialis raises 2x20, Spanish squat håll 3x30s, enbensbalans blundande 2x30s/ben' },
      { name: '2. Trap Bar Marklyft (alt. Knäböj)', setsReps: '4 set x 6 reps', note: 'Kontrollerad sänkning 3 sek, explosivt upp' },
      { name: '3. Bulgariska utfall (hantlar)', setsReps: '3 set x 8 reps/ben', note: 'Fokus på knäkontroll över tårna' },
      { name: '4. Nordic Hamstring (alt. Lårcurl)', setsReps: '3 set x 6–8 reps', note: '3–4 sek bromsfas – skyddar baksida lår' },
      { name: '5. Vadpress med rakt knä (hälsena)', setsReps: '3 set x 12 reps', note: '2 sek stopp i botten, 2 sek i toppen' },
      { name: '6. Sittande vadpress (soleus)', setsReps: '3 set x 15 reps', note: 'Viktigt för fotledsstabilitet' },
    ],
    block2Adjustment: 'Öka vikt i Trap Bar/Knäböj till 4 set x 4–5 reps (tyngre, men lika explosivt upp). Lägg till Step-ups med knälyft (hantlar) 3x6/ben.',
    block3Adjustment: 'Kontrastträning (PAP): Superset 1 (4 varv, 3 min vila): Trap Bar 3 reps (85%) -> vila 15s -> 3 max Vertikalhopp. Superset 2 (3 varv): Bulgariska utfall 5 reps/ben -> vila 15s -> 3 explosiva Saxhopp/ben.'
  },
  {
    id: 'pass-b',
    day: 'Tisdag',
    title: 'Pass B: Guard-bollkontroll, Snabb Release & Intervaller',
    focus: 'Bollkänsla, 0.6s skotthastighet, back-/löpbandflås',
    duration: '60–75 min',
    mentalMode: 'HYBRID',
    exercises: [
      { name: '1. Bollhantering (20 min)', setsReps: '30 sek jobb / 15 sek vila', note: 'Låga snabba pound-dribbles, in-and-out, crossover, behind-the-back & retreat-dribble under press' },
      { name: '2. Skotteknik – "0.6-sekunders release" (15 min)', setsReps: '50–80 lugna tekniska skott nära korgen', note: 'Hoppa och släpp bollen på vägen upp istället för att hänga i toppen' },
      { name: '3. Backintervaller / Löpband 6–8 % lutning (20 min)', setsReps: '8–10 x 15 sek sprint på 85 % fart', note: 'Gå ner som vila (skonsamt för knän/hälsenor, grymt för flåset)' },
    ],
    block2Adjustment: 'Öka backintervaller till 10–12 x 15 sek på 90–95 % fart. I bollkontrollen: träna på att skydda bollen med kroppen och attackera direkt efter crossover.',
    block3Adjustment: 'Behåll hög fart i bollkontroll och release; håll intervallerna skarpa utan att slita ut benen inför provträning.'
  },
  {
    id: 'pass-c',
    day: 'Onsdag',
    title: 'Pass C: Överkropp Power, Kampstyrka & Bål',
    focus: 'Box-out-styrka, post/drive-kraft & kontaktstabilitet',
    duration: '50–60 min (40 min IUG-veckor)',
    mentalMode: 'THE KILLING MACHINE',
    exercises: [
      { name: '1. Medicinboll Bröstkast mot vägg', setsReps: '3 set x 6 kast', note: 'Explosivt' },
      { name: '2. Bänkpress eller Hantelpress', setsReps: '4 set x 6–8 reps' },
      { name: '3. Chins / Latsdrag', setsReps: '4 set x 6–10 reps' },
      { name: '4. Enarms Hantelrodd', setsReps: '3 set x 8–10 reps/arm' },
      { name: '5. Bål (Anti-rotation & Kontaktstyrka)', setsReps: 'Pallof press 3x12/sida + Hängande benlyft 3x10' },
    ],
    block2Adjustment: 'Fortsatt progressiv överbelastning i press och drag med explosiv koncentrisk fas.',
    block3Adjustment: 'Vecka 12 Tapering: Sänk styrkevolymen med 40 % måndag–onsdag, behåll farten.'
  },
  {
    id: 'pass-d',
    day: 'Torsdag',
    title: 'Pass D: Fotarbete, Deceleration & Guard-skills',
    focus: 'Riktningsbyten, steals & vänster fotledskontroll',
    duration: '60 min',
    mentalMode: 'KOMPASS',
    exercises: [
      { name: '1. Pogo-hopp (små snabba studsar på framfoten)', setsReps: '3 set x 15 sek', note: 'Bygg fotledsstyvhet' },
      { name: '2. Lateral Shuffle & Stopp (Defensive slides)', setsReps: '4 set x 20 sek', note: 'Låg tyngdpunkt, händerna aktiva för steals' },
      { name: '3. Sprint 5m -> Tvärstopp på ett ben (2s balans)', setsReps: '4 reps per ben', note: 'Tränar vänster fotled och knä att bromsa säkert' },
      { name: '4. Dribbling i rörelse + snabb riktningsförändring', setsReps: '15 min', note: 'Attackera koner/linjer med explosivt första steg' },
    ],
    block2Adjustment: 'Byt pogo-hopp mot Enbens pogo-hopp (3x10 sek/ben) och Lateral skridskohopp med 2 sek stopp (3x6/ben – nyckelövning för fotledsstabilitet i sidled).',
    block3Adjustment: 'Fokus på reaktivitet, snabba fötter och helt smärtfria inbromsningar.'
  },
  {
    id: 'pass-e',
    day: 'Fredag',
    title: 'Pass E: Explosiv Underkropp, Plyometrik & Dunkansats',
    focus: 'Maxspänst, reaktivitet & 1-/2-fots dunkteknik',
    duration: '60 min',
    mentalMode: 'THE KILLING MACHINE',
    exercises: [
      { name: '1. Box Jump (mjuk, tyst landning)', setsReps: '4 set x 4 hopp', note: 'Kliv ner, hoppa inte ner' },
      { name: '2. Trap Bar Jump (lätt vikt, 20–30 % kroppsvikt)', setsReps: '4 set x 4 hopp', note: 'Full vila 2 min mellan set' },
      { name: '3. Ansatshopp utan boll (teknik & rytm)', setsReps: '5 hopp 1 ben + 5 hopp 2 ben (85–90 % kraft)', note: 'Fokus på sista två stegen och armsving' },
      { name: '4. Kettlebell Swing eller Höftlyft med skivstång', setsReps: '3 set x 10 reps', note: 'Explosiv höftsträckning' },
    ],
    block2Adjustment: 'Lägg till Depth Jumps (30–40 cm låda -> studsa direkt upp så högt som möjligt): 4 set x 3 hopp (2–3 min vila). Kör Dunkförsök med tennisboll / liten boll / vanlig boll (6–8 maxförsök på fräscha ben).',
    block3Adjustment: 'Sänk gymvolymen något så benen är pigga. Maximala dunkförsök (10–12 hopp med full vila emellan) + Lätta pogo-hopp (3x10 sek).'
  },
  {
    id: 'pass-f',
    day: 'Lördag',
    title: 'Pass F: Basketkondition & Skyttevolym',
    focus: 'Matchuthållighet & frikast under hög puls',
    duration: '60 min',
    mentalMode: 'HYBRID',
    exercises: [
      { name: '1. Basketspecifika intervaller', setsReps: '6 x "17-linjers" eller 30s sidled+sprint / 30s vila' },
      { name: '2. Skott & Frikast under trötthet', setsReps: '100 skott + 20 frikast i slutet när pulsen är hög' },
    ],
    block2Adjustment: 'Lägg till spelmoment eller 1-mot-1 / skott med förflyttning efter utkast till dig själv (spin-out passes).',
    block3Adjustment: 'Matchsimulering: 4 block á 4 minuter med 15 sek maxarbete / 15 sek jogg, 2 min vila mellan blocken + skott direkt i varje paus.'
  },
  {
    id: 'pass-g',
    day: 'Söndag',
    title: 'Aktiv Vila & Rörlighet',
    focus: 'Fotleder, höfter, bröstrygg & sömnåterhämtning',
    duration: '20–30 min',
    mentalMode: 'KOMPASS',
    exercises: [
      { name: '1. Fotledsrörlighet (Knee-to-wall)', setsReps: '3 x 10 reps/sida' },
      { name: '2. Höftöppnare (90/90 & Couch stretch)', setsReps: '2 x 45 sek/sida' },
      { name: '3. Bröstryggsrotationer (Open books)', setsReps: '2 x 8/sida' },
    ],
    block2Adjustment: 'Fortsatt fokus på vävnadskvalitet, sömn och 3–3,5 L vatten.',
    block3Adjustment: 'Vecka 12: Vila helt 2 dagar före provträningen så att kroppen studsar som en fjäder.'
  }
];

export const MEAL_PLAN: Meal[] = [
  {
    id: 1,
    name: 'Frukost',
    time: '07:30',
    meatOption: '2,5 dl havregryn (kokt till gröt) + 1 skopa vassleprotein + 1 banan + 1 msk jordnötssmör + 2 kokta ägg.',
    pescatarianOption: '2,5 dl havregryn (gröt) + 1 skopa vassleprotein + 1 banan + 1 msk jordnötssmör + 2 kokta ägg.'
  },
  {
    id: 2,
    name: 'Mellanmål 1',
    time: '10:30',
    meatOption: '250 g kvarg eller grekisk yoghurt (0–2 %) + 1 dl bär + 30 g valnötter/mandlar + 1 äpple.',
    pescatarianOption: '250 g kvarg eller grekisk yoghurt + 1 dl bär + 30 g pumpakärnor/mandlar + 1 päron/äpple.'
  },
  {
    id: 3,
    name: 'Lunch',
    time: '13:00',
    meatOption: '200 g kycklingfilé eller nötfärs (10 %) + 1,5 dl ris/pasta (torrvikt) + 2 dl grönsaker (broccoli/paprika) + 1 msk olivolja.',
    pescatarianOption: '200 g laxfilé (eller 220 g torsk/sej + 1 msk olivolja) + 1,5 dl ris/quinoa (torrvikt) + 2 dl grönsaker.'
  },
  {
    id: 4,
    name: 'Pre-workout (60 min före pass)',
    time: '15:30',
    meatOption: '2 riskakor eller 2 skivor surdegsbröd med 100 g kalkonpålägg + 1 frukt + (15 g kollagen + 50–100 mg C-vitamin).',
    pescatarianOption: '2 skivor surdegsbröd med 3 ägg (eller 150 g räkor/tonfisk) + 1 banan + (15 g kollagen + C-vitamin + 5 g kreatin).'
  },
  {
    id: 5,
    name: 'Middag (Post-workout)',
    time: '18:30',
    meatOption: '220 g nötkött, kyckling eller fläskfilé + 350–400 g potatis/sötpotatis + stor sallad + 1/2 avokado.',
    pescatarianOption: '220 g torsk, sej, tonfisk eller räkor + 350–400 g potatis/sötpotatis + 1 dl edamamebönor + 1 msk olivolja.'
  },
  {
    id: 6,
    name: 'Kvällsmål',
    time: '21:00',
    meatOption: '250 g keso eller kvarg + 1 dl havregryn/müsli eller 2 kokta ägg på knäckebröd.',
    pescatarianOption: '250 g keso eller kvarg + 1 dl bär + 2 skivor fullkornsknäckebröd med ost/avokado.'
  }
];

export const INITIAL_WEEK_LOGS: WeekLog[] = Array.from({ length: 12 }, (_, idx) => ({
  week: idx + 1,
  weight: '',
  trapBarOrSquat: '',
  benchOrChins: '',
  jumpDunkStatus: '',
  ankleKneeScore: '',
  mentalComment: '',
  completedSessions: [],
}));
