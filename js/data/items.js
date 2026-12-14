// Secondary activities (mestieri), the goods they gather, tools, wild animals and the emporio.
// Items live in the zaino (pack) or in the cassapanca of a house; they are sold at the emporio of a village.
// price = what the emporio pays, food = sazietà if it can be eaten raw (optional).

export const ITEMS = {
  // ---- trees and bushes (Raccoglitore)
  ghiande: { name: 'Ghiande', icon: 'acorn', price: 2, cat: 'alberi',
    desc: 'Frutti del leccio. Ingrassavano i maiali; in Ogliastra, nei tempi di fame, se ne faceva perfino un pane con l\'argilla.' },
  funghi: { name: 'Funghi porcini', icon: 'mushroom', price: 7, cat: 'alberi',
    desc: 'Crescono all\'ombra dei boschi dopo le prime piogge d\'autunno.' },
  sughero: { name: 'Sughero', icon: 'cork', price: 5, cat: 'alberi',
    desc: 'Si toglie dalla sughera ogni 9-10 anni, senza abbatterla. Diventa tappi, pannelli e oggetti d\'artigianato.' },
  pinoli: { name: 'Pigne con pinoli', icon: 'pinecone', price: 4, food: 6, cat: 'alberi',
    desc: 'Le pigne del pino domestico: dentro ci sono i pinoli.' },
  palma: { name: 'Foglie di palma nana', icon: 'leaf', price: 3, cat: 'alberi',
    desc: 'La palma nana è una delle sole due palme spontanee d\'Europa. Le sue foglie si intrecciano per fare cestini.' },
  mirto: { name: 'Bacche di mirto', icon: 'berries_blue', price: 4, food: 5, cat: 'alberi',
    desc: 'Con queste bacche si fa il liquore di mirto, il più famoso dell\'isola.' },
  corbezzoli: { name: 'Corbezzoli', icon: 'berries_red', price: 4, food: 6, cat: 'alberi',
    desc: 'Frutti rossi della macchia. Dai fiori del corbezzolo le api fanno un miele amaro e prezioso.' },
  lentisco: { name: 'Bacche di lentisco', icon: 'berries_dark', price: 2, cat: 'alberi',
    desc: 'Un tempo dalle bacche di lentisco si ricavava un olio per le lampade e per la cucina.' },
  olive: { name: 'Olive', icon: 'olive', price: 4, cat: 'alberi',
    desc: 'Per l\'olio extravergine. In Sardegna vivono olivastri di oltre mille anni, come quelli di Luras.' },
  fichi: { name: 'Fichi d\'India', icon: 'fig', price: 3, food: 8, cat: 'alberi',
    desc: 'Dolci e pieni di semi. Le piante di fico d\'India fanno da siepe intorno ai paesi. Attento alle spine!' },
  // ---- rocks (Cercatore di pietre)
  granito: { name: 'Granito', icon: 'stone_granite', price: 3, cat: 'rocce',
    desc: 'La pietra della Gallura e delle montagne dell\'est. A Capo Testa la cavavano già i Romani.' },
  basalto: { name: 'Basalto', icon: 'stone_basalt', price: 3, cat: 'rocce',
    desc: 'Pietra vulcanica scura. Con il basalto è costruito il Nuraghe Losa.' },
  trachite: { name: 'Trachite', icon: 'stone_trachyte', price: 4, cat: 'rocce',
    desc: 'Pietra vulcanica facile da lavorare. Il Nuraghe Arrubiu è fatto di trachite, rossa per i licheni.' },
  calcare: { name: 'Calcare', icon: 'stone_lime', price: 2, cat: 'rocce',
    desc: 'La pietra bianca del Supramonte e dei Tacchi: l\'acqua la scioglie e ci scava grotte.' },
  ossidiana: { name: 'Ossidiana', icon: 'obsidian', price: 12, cat: 'rocce',
    desc: 'Il vetro nero del Monte Arci. Nel Neolitico si scambiava in tutto il Mediterraneo occidentale.' },
  galena: { name: 'Galena', icon: 'galena', price: 10, cat: 'rocce',
    desc: 'Minerale di piombo che contiene anche argento: per secoli si è scavato nelle miniere dell\'Iglesiente.' },
  argento: { name: 'Minerale d\'argento', icon: 'silver', price: 20, cat: 'rocce',
    desc: 'Un frammento ricco d\'argento. Fenici, Romani e Pisani venivano in Sardegna anche per questo.' },
  quarzo: { name: 'Cristallo di quarzo', icon: 'quartz', price: 8, cat: 'rocce',
    desc: 'Trasparente come il ghiaccio. Si trova, raro, nelle vene delle rocce.' },
  // ---- animals (Pastore)
  lana: { name: 'Lana di pecora', icon: 'wool', price: 5, cat: 'animali',
    desc: 'Si fila e si tesse al telaio: diventa tappeti e coperte, come a Samugheo.' },
  latte: { name: 'Latte di capra', icon: 'milk', price: 4, food: 10, cat: 'animali',
    desc: 'Appena munto. Si beve, oppure diventa formaggio.' },
  uovo: { name: 'Uova fresche', icon: 'egg', price: 3, cat: 'animali',
    desc: 'Uova di gallina, raccolte nei cortili dei paesi.' },
};

export const TOOLS = {
  cestino: { name: 'Cestino intrecciato', icon: 'basket', desc: 'Come quelli delle cestinaie di Castelsardo e di Sinnai.' },
  roncola: { name: 'Roncola', icon: 'billhook', desc: 'Per tagliare i rami e raccogliere i frutti.' },
  piccone: { name: 'Piccone', icon: 'pick', desc: 'Un piccolo piccone da cercatore.' },
  martello: { name: 'Martello da scalpellino', icon: 'hammer', desc: 'Per staccare le pietre senza romperle.' },
  forbici: { name: 'Forbici da tosa', icon: 'shears', desc: 'La tosatura si fa a fine primavera.' },
  secchio: { name: 'Secchio di legno', icon: 'bucket', desc: 'Per la mungitura.' },
};

// The three secondary activities offered by the Casa dei Mestieri.
export const MESTIERI = {
  alberi: { name: 'Raccoglitore', title: 'Esplorare gli alberi', tools: ['cestino', 'roncola'], icon: 'basket',
    desc: 'Raccogli frutti, bacche, sughero e olive da alberi e cespugli.',
    how: 'Mettiti davanti a un albero o a un cespuglio e premi E. Ogni pianta dà frutti diversi: lecci, sughere, pini, olivi, fichi d\'India, mirto...' },
  rocce: { name: 'Cercatore di pietre', title: 'Esplorare le rocce', tools: ['piccone', 'martello'], icon: 'pick',
    desc: 'Stacca pietre e minerali da massi e rupi. Ogni zona dell\'isola ha le sue pietre.',
    how: 'Mettiti davanti a un masso o a una rupe e premi E. Granito a est, basalto e trachite nelle terre dei vulcani, ossidiana sul Monte Arci, galena vicino alle miniere...' },
  animali: { name: 'Pastore', title: 'Esplorare gli animali', tools: ['forbici', 'secchio'], icon: 'shears',
    desc: 'Tosa le pecore, mungi le capre, raccogli le uova. E osserva la fauna selvatica.',
    how: 'Mettiti davanti a una pecora, una capra o una gallina e premi E. Gli animali selvatici si possono solo osservare: ognuno ha una storia.' },
};

// Roaming animals. product: what a Pastore gets; wild ones can only be observed.
export const FAUNA = {
  pecora: { name: 'Pecora sarda', product: 'lana', fact: 'In Sardegna vivono circa tre milioni di pecore: più di un terzo di tutte quelle d\'Italia.' },
  capra: { name: 'Capra sarda', product: 'latte', fact: 'Agile e resistente, pascola sulle rocce più ripide, dove le pecore non arrivano.' },
  gallina: { name: 'Gallina', product: 'uovo', fact: 'In ogni cortile di paese razzolano le galline.' },
  asino: { name: 'Asinello sardo', fact: 'Piccolo e robusto, per secoli ha girato le macine del grano. All\'Asinara vive una razza di asini bianchi.' },
  lepre: { name: 'Lepre sarda', wild: true, fact: 'È più piccola della lepre europea: è parente delle lepri del Nord Africa.' },
  pernice: { name: 'Pernice sarda', wild: true, fact: 'In Italia vive solo in Sardegna: è arrivata dal Nord Africa.' },
  cinghiale: { name: 'Cinghiale sardo', wild: true, fact: 'Più piccolo del cinghiale del continente, vive nei boschi e nella macchia.' },
  muflone: { name: 'Muflone', wild: true, fact: 'Vive sulle montagne del Gennargentu e del Supramonte. I maschi hanno grandi corna ricurve.' },
  cervo: { name: 'Cervo sardo', wild: true, fact: 'Negli anni Settanta era quasi scomparso: oggi è salvo grazie alle oasi di Monte Arcosu e dei Sette Fratelli.' },
  cavallino: { name: 'Cavallino della Giara', wild: true, fact: 'Vive libero sull\'altopiano della Giara di Gesturi. Piccolo e robusto: si dice che arrivò con i Fenici o con i Greci.' },
};

// What a tree / bush gives (by object name in tiles.js O); pick() gets a 0..1 number stable per plant.
export const TREE_YIELD = {
  OAK: (r) => (r < 0.8 ? 'ghiande' : 'funghi'),
  CORK: () => 'sughero',
  PINE: () => 'pinoli',
  PALM: () => 'palma',
  BUSH: (r) => (r < 0.4 ? 'mirto' : r < 0.75 ? 'corbezzoli' : 'lentisco'),
  OLIVE: () => 'olive',
  FICO: () => 'fichi',
};

// Common stone by historical region (geology simplified), plus rare finds near special places.
export const REGION_STONE = {
  Gallura: 'granito', Baronia: 'granito', Nuorese: 'granito', 'Barbagia di Ollolai': 'granito', Sarrabus: 'granito',
  Ogliastra: 'granito', Goceano: 'granito', Mandrolisai: 'granito', Gerrei: 'granito',
  Marghine: 'basalto', Montiferru: 'basalto', Planargia: 'basalto', Meilogu: 'basalto', Marmilla: 'basalto', Barigadu: 'basalto', Arborea: 'basalto',
  Anglona: 'trachite', Logudoro: 'trachite', Sulcis: 'trachite',
  Supramonte: 'calcare', Nurra: 'calcare', Romangia: 'calcare', Sinis: 'calcare', Trexenta: 'calcare', Campidano: 'calcare',
  Iglesiente: 'calcare', Sarcidano: 'calcare',
};
export const RARE_STONES = [
  { item: 'ossidiana', lon: 8.75, lat: 39.75, km: 14, p: 0.35 }, // Monte Arci
  { item: 'galena', lon: 8.53, lat: 39.36, km: 22, p: 0.3 },     // Iglesiente
  { item: 'galena', lon: 8.57, lat: 39.555, km: 8, p: 0.35 },    // Montevecchio
  { item: 'argento', lon: 8.15, lat: 40.74, km: 8, p: 0.25 },    // Argentiera
  { item: 'argento', lon: 8.53, lat: 39.36, km: 22, p: 0.06 },
];
export const QUARTZ_CHANCE = 0.05;

// Seconds before a harvested plant / rock / animal gives again.
export const REGROW = { alberi: 150, rocce: 200, animali: 120 };

// Emporio: upgrades for sale.
export const UPGRADES = {
  zaino: { name: 'Zaino di pelle', icon: 'pack', price: 120, desc: 'Uno zaino più grande: +16 posti per i tuoi raccolti.', apply: (g) => { g.packMax += 16; } },
  bisaccia: { name: 'Bisaccia grande', icon: 'bag', price: 90, desc: 'Una bisaccia di lana più capiente: +3 cibi da portare in viaggio.', apply: (g) => { g.bagMax += 3; } },
};
export const PACK_START = 20;
export const HOUSE_PRICE = 300;
export const DEMAND_BONUS = 1.5; // an emporio pays more for the goods its village needs

export const itemInfo = (id) => ITEMS[id] || TOOLS[id] || null;

// The two goods an emporio pays more for (stable per village).
export function demandOf(placeId) {
  let h = 2166136261;
  for (let i = 0; i < placeId.length; i++) h = Math.imul(h ^ placeId.charCodeAt(i), 16777619);
  const ids = Object.keys(ITEMS);
  const a = (h >>> 0) % ids.length;
  let b = ((h >>> 8) >>> 0) % ids.length;
  if (b === a) b = (b + 7) % ids.length;
  return [ids[a], ids[b]];
}
