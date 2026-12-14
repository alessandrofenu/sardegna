# SARDIGNA — Terra de Nuraghes

Un gioco di esplorazione in pixel art, con visuale dall'alto in stile RPG classico, ambientato in tutta la Sardegna.
Si cammina per l'isola, si scoprono nuraghi, pozzi sacri, tombe dei giganti, domus de janas e città fenicie, e si
impara la storia sarda attraverso le missioni.

**Gioca:** https://alefenu.com/sardegna/

## Caratteristiche

- **Una vera Sardegna**: la mappa è generata dalla costa reale (lon/lat), con montagne, stagni, laghi, fiumi
  e le regioni storiche (Gallura, Barbagia, Campidano, Marmilla...). Scala: 1 casella ≈ 0,8 km.
- **37 luoghi storici e magici**, ognuno con il suo sprite e una breve storia: Su Nuraxi, Santu Antine,
  Santa Cristina, Coddu Vecchiu, Monte d'Accoddi, Tharros, Nora, i Giganti di Mont'e Prama, Tiscali, Gorropu, il Tempio di Antas...
- **Sentieri** che collegano 14 città e tutti i siti.
- **Personaggio nuragico** personalizzabile (elmo cornuto, berritta, mantello di orbace...) con tre archetipi:
  Guerriero/a (Scatto), Arciere/a (Occhio di Falco), Veggente (Richiamo delle Janas).
- **Mappa dell'isola** (tasto M) con viaggio rapido verso le città.
- **49 missioni di storia**, dai menhir del Neolitico ai murales del Novecento: vai al sito, leggi la nota,
  torna e rispondi alla domanda. Ogni personaggio ha una catena di missioni: finita una, ne racconta un'altra.
- **Fame e monete**: la sazietà cala camminando. Nelle città ci sono panetterie, trattorie, pasticcerie e
  botteghe con cibo tipico (pane carasau, seadas, culurgiones, porceddu...). Le monete si guadagnano
  esplorando, completando missioni e un po' alla volta lungo il cammino. Non si muore mai: se la fame arriva
  a zero bisogna scegliere una città dove andare a mangiare.

Tutta la grafica è disegnata via codice (nessuna immagine esterna, nessuna libreria).

## Comandi

| Tasto | Azione |
| --- | --- |
| Frecce / WASD | muoviti (tocca per girarti) |
| Shift | corri |
| E / Spazio / Invio | interagisci |
| Q | abilità |
| M | mappa e viaggio rapido |
| J | diario: siti e missioni |
| F | mangia dalla bisaccia |
| Esc | menu |

Su smartphone e tablet compaiono i comandi a schermo.

## Avvio in locale

Nessuna build: servono solo i file statici e un server HTTP (i moduli ES non funzionano da `file://`).

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

Parametri di debug: `?quick=1` salta titolo e creazione del personaggio, `&fresh=1` ignora il salvataggio,
`&at=cagliari` (id di città o sito) parte da lì, `&reveal=1` scopre tutti i siti, `&ui=map|journal|menu`.

## Struttura

```
index.html, css/style.css
js/main.js              avvio
js/config.js            scala, proiezione lon/lat, velocità
js/data/                geografia, città e siti, archetipi, cibi e botteghe, missioni
js/world/               definizione delle caselle e generazione del mondo (senza DOM, gira anche in Node)
js/gfx/                 pixel art procedurale: caselle, personaggi, oggetti, monumenti, icone
js/game/                logica di gioco e input
js/ui/                  HUD, dialoghi, mappa, negozio, diario, schermate
tools/                  mapdump.mjs (rende la mappa in PNG), playtest*.mjs (test automatici con Chrome headless)
```

Il deploy su GitHub Pages avviene automaticamente a ogni push su `main` (`.github/workflows/pages.yml`).

## Idee per il futuro

Barche per le isole (Asinara, La Maddalena, San Pietro), interni, villaggi lungo le strade, nuove abilità,
leggende e personaggi, giorno/notte e maestrale, feste (Sartiglia, Candelieri), musica ispirata alle launeddas.
