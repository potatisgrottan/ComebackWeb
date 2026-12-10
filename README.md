# OLHEIM 50 – visuell uppdatering

Originalbilden finns i `assets/olheim-50.webp`. Publicera hela mappen inklusive assets. Samma localStorage-nyckel som tidigare.

# COMEBACK — personlig träningsportal

En fristående mobilanpassad webbplats i HTML, CSS och JavaScript. Inga externa paket, API-nycklar eller databaser krävs.

## Starta
Öppna `index.html` i en vanlig webbläsare. För stabil lokal lagring rekommenderas en vanlig HTTPS-adress, exempelvis efter publicering på Vercel. Lokalt kan du också köra `python -m http.server 8000` i denna mapp och öppna `http://localhost:8000`.

## Publicera på Vercel via GitHub
1. Skapa ett nytt GitHub-repository och lägg `index.html` och `README.md` i roten. Ett privat repository är lämpligt eftersom programmet är personligt.
2. Importera repositoryt som ett nytt Vercel-projekt. Välj Framework Preset **Other**, ingen build command och använd projektroten som output directory (om inställningen krävs, ange `.`).
3. Deploy. Öppna den tilldelade adressen i mobilen. Lägg gärna till sidan på hemskärmen via webbläsarens meny.
4. Gå till Mer och välj en måndag som startdatum, standardkost och eventuellt provträningsdatum.

Observera: ett privat GitHub-repository gör inte automatiskt själva Vercel-sidan privat. Koden innehåller ditt personliga träningsprogram men ingen träningshistorik. Om sidan ska vara privat behöver du skydda åtkomsten i hostingen eller använda den lokalt. Loggar ligger i webbläsarens localStorage, inte hos Vercel, och är inte automatiskt synkade mellan enheter/domäner. Exportera backup innan du byter enhet, domän, startdatum eller rensar webbläsardata. Import ersätter befintlig logg.

## Programlogik
- Utgår som standard från måndagen i innevarande vecka. Svensk tidszon styr dagens datum.
- Veckorna 1–4, 5–8, 9–12 byter automatiskt träningsblock. Block 2-justeringar kvarstår i block 3 där inget annat anges. Fredag i block 3 visas som maxdunk, pogo och ospecificerad lätt gymkomplettering.
- Vecka 12 visar instruktion om cirka 40 % mindre styrkevolym, inte automatiskt beräknade set. Helvila inför angiven provträning visas när vilodagarna ligger i vecka 12.
- Måltider är planexempel från underlaget, inte beräknade kalorier. Separata portionsstorlekar för vilodagar saknas i underlaget, så de har inte hittats på.
- Datumloggar sparas som datum; om startdatum ändras kan den visade träningsplanen för historiska datum ändras. Originalvärden ligger kvar i backupen.
- Belastning ska anpassas efter tolerans, inte automatiskt höjas för att kalendern byter block.

## Funktioner
Idag, Träning, Mat, Utveckling och Mer. Daglig check-in, övnings- och setlogg, passstatus, matval per måltid, måltidslogg, veckologg, tester vid start/6/12, enkla trendgrafer, export/import av JSON, arbetsveckor och valfritt provträningsdatum.
