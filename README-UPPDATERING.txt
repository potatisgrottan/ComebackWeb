COMEBACK / OLHEIM 50 — UPPDATERING AV BEFINTLIG VERCEL-SIDA

ZIP-filen innehåller:
- index.html: den uppdaterade sidan (lägg i projektets rot och ersätt den befintliga index.html)
- assets/olheim-50.webp: samma spelarbild som den befintliga sidan använder (inkluderad så att bildsökvägen säkert finns kvar)

SÅ UPPDATERAR DU DIN BEFINTLIGA VERCEL-SIDA
1. Ladda ner och packa upp ZIP-filen på datorn.
2. Öppna den befintliga projektmappen som är kopplad till Vercel/GitHub.
3. Ersätt projektets index.html med den nya index.html från ZIP-filen.
4. Kopiera även mappen assets/olheim-50.webp till projektets assets-mapp. Om filen redan finns ersätter den samma bild med en identisk kopia.
5. Spara/committa ändringen och pusha till GitHub. Vercel deployar automatiskt som tidigare.

VIKTIGT OM DIN SPARADE HISTORIK
- Webbplatsen använder samma localStorage-nyckel som tidigare: comeback-olle-v1.
- Befintliga inställningar, matloggar, dagliga anteckningar och historik ska därför ligga kvar i samma webbläsare på samma domän.
- Nya träningsövningar får nya ID:n. Gamla övningsloggar raderas inte, men gamla övningsvärden kopplas inte automatiskt till de nya övningarna.
- Exportera gärna en JSON-backup från fliken Mer före uppdateringen.
- ZIP-filen innehåller inte din personliga träningshistorik. Den finns i webbläsarens lokala lagring.

NYTT I DENNA VERSION
- Uppdaterat träningsschema för Pass 1–5, aktiv vila torsdag och full vila söndag.
- Progression för vecka 1–4, 5–8 och 9–12 enligt det nya underlaget.
- Välj vilket pass du faktiskt genomförde för varje datum, även om du flyttat om i veckans schema.
- Välj även aktiv vila, full vila, Korpen 3x3 eller eget pass.
- Valet sparas per datum och visas i kalenderremsan och historiken.
- Kostschema, design, spelarbild, utvecklingsvy och övriga funktioner behålls.
