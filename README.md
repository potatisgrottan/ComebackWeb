# COMEBACK — personlig träningsportal (OLHEIM 50)

Mobilanpassad träningslogg byggd med **Vite + React + TypeScript**, med lokal lagring i webbläsaren (`localStorage`) och valfri privat molnsynk via **Supabase** (magic link + Row-Level Security).

## Lokal utveckling
```bash
npm install
npm run dev
```
Öppna `http://localhost:5173`. Appen fungerar helt lokalt och offline även utan Supabase-konfiguration.

## Bygga & publicera på Vercel
`vercel.json` är konfigurerat för **Vite**:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Framework Preset:** `Vite`

För att aktivera molnsynk i produktion: följ guiden i [supabase/README.md](supabase/README.md), kör SQL-filen [supabase/migrations/0001_init.sql](supabase/migrations/0001_init.sql) i Supabase och lägg till `VITE_SUPABASE_URL` och `VITE_SUPABASE_ANON_KEY` i Vercel → **Settings → Environment Variables**.

## Lagring, migrering & integritet
- Primär lokal nyckel: `comeback-olle-v1` (oförändrat `version: 1`-format — kompatibelt med tidigare versioner).
- Säkerhetskopia före import, rensning, migrering eller konfliktval: `comeback-olle-v1-safety-backup`.
- Synkmetadata (enhets-ID, väntande ändringar, senaste synktidpunkt): `comeback-olle-v1-sync`.
- Inloggning sker via e-post (magic link). Lokal data laddas **inte** upp förrän du aktivt bekräftar migreringen under **Mer → Konto & molnsynk**, och den lokala kopian behålls.
- Appen fungerar offline: ändringar sparas lokalt direkt och synkas när anslutningen kommer tillbaka. Vid ändringar från två enheter samtidigt visas en konfliktvy så att inget skrivs över tyst.
- Skrivskydd om befintlig `localStorage`-data inte kan läsas, så att originalet inte skrivs över automatiskt.

## Programlogik
- Utgår som standard från måndagen i innevarande vecka. Svensk tidszon (`Europe/Stockholm`) styr dagens datum.
- Veckoschema: Pass 1 (mån), Pass 2 (tis), Pass 3 (ons), Aktiv vila / rörlighet & rehab (tor), Pass 4 (fre), Pass 5 (lör) och Full vila (sön). Korpen 3x3 och eget pass kan väljas för valfritt datum under **Träning**.
- Veckorna 1–4 (**Stabilitet & senor**), 5–8 (**Elastisk kraft**) och 9–12 (**Max spänst & matchflås**) byter automatiskt träningsblock:
  - Block 2 lägger till *Depth Drops från 30 cm* i Pass 3 samt progressiv intensitetstext i Pass 3 och Pass 4.
  - Block 3 justerar *Isometrisk Mid-Thigh Pull* (`4 × 3–5 sek`) och *Enbens ansatshopp* (`6–8 maxförsök · maxhöjd`) i Pass 4.
- **Säkerhetsregel:** Vid fotleds- eller knäsmärta på minst 4/10 (dvs. över 3/10) visas en varning om att avstå från provocerande hopp och tung belastning.
- Provträningsdatum sparas som referens under **Mer** men ändrar inte automatiskt träningsschemat.
- Måltiderna är sex exempel per dag (två kostalternativ: A · Kött / fågel och B · Pescetariskt) med övergripande riktvärden (`3 100–3 300` kcal träningsdag, `2 700–2 900` kcal vilodag).
- Tillskott (kreatin, kollagen / C-vitamin) och vätska är helt frivilliga loggfält utan automatisk koppling till specifika pass.
- Smärtskalor i nuvarande version:
  - Daglig check-in och efter passet: `0–10` (0 = ingen smärta, 10 = värsta smärta).
  - Testlogg och veckologg: `1–10` (10 = smärtfri).
- Datumloggar sparas per datum; om startdatum ändras flyttas planens veckor/block, men sparade dagposter behålls.

## Funktioner
- **Idag:** spelarbild, vecka/block, dag x av 84, datumväljare, veckoremsa, dagens pass, måltidsöversikt och daglig check-in.
- **Träning:** passval per datum, övningar med set/vikt/reps, faktisk tid, RPE, smärta, mentalt läge, kommentar, klart/avstått.
- **Mat:** makromål, sex måltider med avbockning, kostval per dag/måltid, frivilliga tillskott och vätska.
- **Utveckling:** trendgrafer (morgonvikt, stående vertikalhopp), testlogg (baslinje, vecka 6, vecka 12), veckologg (1–12) och historik.
- **Mer:** programinställningar, arbetsveckor, veckostruktur, progression, coach-regler samt backup/återställning:
  - Exportera JSON-fil, kopiera JSON till urklipp eller visa/markera rå JSON manuellt.
  - Importera via fil **eller inklistrad JSON** med validering och förhandsgranskning före bekräftelse.
  - Automatisk säkerhetskopia (`comeback-olle-v1-safety-backup`) före import eller rensning, med möjlighet att återställa, exportera eller ta bort den.
  - Skrivskydd om befintlig `localStorage`-data inte kan läsas, så att originalet inte skrivs över automatiskt.
