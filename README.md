# COMEBACK — personlig träningsportal (OLHEIM 50)

En fristående mobilanpassad webbplats i HTML, CSS och JavaScript (`index.html` + `assets/olheim-50.webp`). Inga externa paket, API-nycklar eller databaser krävs ännu.

## Starta
Öppna `index.html` i en vanlig webbläsare, eller kör `python -m http.server 8000` i denna mapp och öppna `http://localhost:8000`. För stabil lokal lagring rekommenderas HTTPS (t.ex. via Vercel).

## Publicera på Vercel via GitHub
1. Importera repositoryt som ett Vercel-projekt.
2. Välj **Framework Preset: Other**, ingen build command och output directory `.`.
3. Deploya och se till att hela mappen inklusive `assets/olheim-50.webp` följer med.
4. Gå till **Mer** och välj en måndag som startdatum, standardkost och eventuellt provträningsdatum.

Observera: ett privat GitHub-repository gör inte automatiskt själva Vercel-sidan privat. Träningsloggar ligger i webbläsarens `localStorage` under nyckeln `comeback-olle-v1` (inte hos Vercel) och synkas inte automatiskt mellan enheter eller domäner. Exportera backup innan du byter enhet, domän eller rensar webbläsardata.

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
