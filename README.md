# SARDIGNA — Terra de Nuraghes

Un gioco di esplorazione in pixel art, con visuale dall'alto in stile RPG classico, ambientato in tutta la Sardegna.
Si cammina per l'isola, si scoprono nuraghi, pozzi sacri, tombe dei giganti, domus de janas e città fenicie, e si
impara la storia sarda attraverso le missioni.

**Gioca:** https://alefenu.com/sardegna/

## Caratteristiche

- **Una vera Sardegna**: la mappa è generata dalla costa reale (lon/lat), con montagne, stagni, laghi, fiumi
  e le regioni storiche (Gallura, Barbagia, Campidano, Marmilla...). Scala: 1 casella ≈ 0,4 km (circa 416×700 caselle).
- **44 luoghi storici e magici**, ognuno con il suo sprite e una breve storia: Su Nuraxi, Santu Antine,
  Santa Cristina, Coddu Vecchiu, Monte d'Accoddi, Tharros, Nora, i Giganti di Mont'e Prama, Tiscali, Gorropu, il Tempio di Antas,
  i castelli di Castelsardo e Acquafredda, le miniere di Montevecchio e dell'Argentiera...
- **Sentieri** che collegano 14 città, 29 paesi e tutti i siti.
- **Paesi** (Aritzo, Fonni, Tonara, Sedilo, San Sperate, Posada...) con il cartello da leggere, il forno,
  l'emporio e la Casa dei Mestieri. Per strada si incontrano paesani, viandanti, pastori e pescatori.
- **Personaggio nuragico** personalizzabile (elmo cornuto, berritta, mantello di orbace...) con tre archetipi:
  Guerriero/a (Scatto), Arciere/a (Occhio di Falco), Veggente (Richiamo delle Janas).
- **Mappa dell'isola** (tasto M) con viaggio rapido verso le città.
- **70 missioni di storia**, dai menhir del Neolitico ai murales del Novecento: vai al sito, leggi la nota,
  torna e rispondi alla domanda. Ogni personaggio ha una catena di missioni: finita una, ne racconta un'altra.
- **Fame e monete**: la sazietà cala camminando. Nelle città ci sono panetterie, trattorie, pasticcerie e
  botteghe con cibo tipico (pane carasau, seadas, culurgiones, porceddu...). Le monete si guadagnano
  esplorando, completando missioni e un po' alla volta lungo il cammino. Non si muore mai: se la fame arriva
  a zero bisogna scegliere una città dove andare a mangiare.
- **Una casa tutta tua**: all'inizio gli anziani di un paese ti regalano una casa, con la cassapanca dove
  lasciare i raccolti. Si può viaggiare a casa dalla mappa, e comprare altre case libere nei paesi.
- **Mestieri**: nella Casa dei Mestieri scegli (e cambi quando vuoi) cosa esplorare: gli **alberi**
  (ghiande, sughero, pinoli, mirto, corbezzoli, olive, fichi d'India...), le **rocce** (granito, basalto,
  trachite, calcare, e più rari ossidiana del Monte Arci, galena e argento vicino alle miniere) o gli
  **animali** (lana, latte di capra, uova). Ricevi gli attrezzi giusti e vendi i raccolti all'emporio.
- **Animali in libertà**: pecore e capre, galline e asinelli nei paesi, e poi lepri, pernici sarde,
  cinghiali, mufloni, cervi sardi e i cavallini della Giara. Quelli selvatici scappano se corri:
  avvicinati piano per osservarli. Tutto finisce nel diario, sezione Natura.

Tutta la grafica è disegnata via codice (nessuna immagine esterna, nessuna libreria).

## Comandi

| Tasto | Azione |
| --- | --- |
| Frecce / WASD | muoviti (tocca per girarti) |
| Shift | corri |
| E / Spazio / Invio | interagisci |
| Q | abilità |
| M | mappa e viaggio rapido |
| J | diario: siti, missioni e natura |
| F | mangia dalla bisaccia |
| I | zaino: raccolti e mestiere |
| Esc | menu |

Su smartphone e tablet compaiono i comandi a schermo.

## Avvio in locale

Nessuna build: servono solo i file statici e un server HTTP (i moduli ES non funzionano da `file://`).

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

Parametri di debug: `?quick=1` salta titolo e creazione del personaggio, `&fresh=1` ignora il salvataggio,
`&at=cagliari` (id di città, paese o sito) parte da lì, `&reveal=1` scopre tutti i siti, `&ui=map|journal|menu`.

## Struttura

```
index.html, css/style.css
js/main.js              avvio
js/config.js            scala, proiezione lon/lat, velocità
js/data/                geografia, città, paesi e siti, archetipi, cibi e botteghe, missioni, mestieri e raccolti, persone
js/world/               definizione delle caselle e generazione del mondo (senza DOM, gira anche in Node)
js/gfx/                 pixel art procedurale: caselle, personaggi, animali, oggetti, monumenti, icone, interni
js/game/                logica di gioco e input
js/ui/                  HUD, dialoghi, mappa, negozio, zaino/casa/emporio, diario, schermate
tools/                  mapdump.mjs (rende la mappa in PNG), playtest*.mjs (test automatici con Chrome headless)
```

Il deploy su GitHub Pages avviene automaticamente a ogni push su `main` (`.github/workflows/pages.yml`).

## Idee per il futuro

Barche per le isole (Asinara, La Maddalena, San Pietro), interni da esplorare, artigianato con i raccolti, nuove abilità,
leggende e personaggi, giorno/notte e maestrale, feste (Sartiglia, Candelieri), musica ispirata alle launeddas.
