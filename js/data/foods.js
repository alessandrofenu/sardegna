// Typical Sardinian food, shops and town specialties.
// price in monete, food = sazietà restored (0..100), icon = category for the pixel icon,
// portable = can be kept in the bisaccia (bag).

export const FOODS = {
  carasau: { name: 'Pane carasau', price: 3, food: 18, icon: 'carasau', portable: true,
    desc: 'Sottile e croccante, detto "carta da musica". I pastori lo portavano con sé per mesi durante la transumanza.' },
  guttiau: { name: 'Pane guttiau', price: 5, food: 25, icon: 'carasau', portable: true,
    desc: 'Pane carasau condito con olio d\'oliva e sale, poi ripassato in forno.' },
  coccoi: { name: 'Coccoi', price: 6, food: 30, icon: 'pane', portable: true,
    desc: 'Pane di semola decorato con tagli e intrecci: nelle feste diventa una piccola scultura.' },
  seadas: { name: 'Seadas', price: 8, food: 40, icon: 'dolce',
    desc: 'Un disco di pasta ripieno di formaggio fresco, fritto e coperto di miele.' },
  pardulas: { name: 'Pardulas', price: 5, food: 22, icon: 'dolce', portable: true,
    desc: 'Cestini di pasta ripieni di ricotta o formaggio e zafferano, tipici della Pasqua.' },
  papassinos: { name: 'Papassinos', price: 4, food: 18, icon: 'biscotto', portable: true,
    desc: 'Biscotti con uva passa (sa papassa), noci e mandorle.' },
  amaretti: { name: 'Amaretti', price: 4, food: 16, icon: 'biscotto', portable: true,
    desc: 'Biscotti morbidi di mandorle, offerti a matrimoni e feste di paese.' },
  aranzada: { name: 'Aranzada', price: 7, food: 28, icon: 'dolce', portable: true,
    desc: 'Specialità di Nuoro: scorze d\'arancia candite nel miele, con mandorle.' },
  pecorino: { name: 'Pecorino sardo', price: 7, food: 32, icon: 'formaggio', portable: true,
    desc: 'Formaggio di latte di pecora. In Sardegna ci sono più pecore che abitanti!' },
  fiore: { name: 'Fiore sardo', price: 8, food: 35, icon: 'formaggio', portable: true,
    desc: 'Antico pecorino a pasta dura e leggermente affumicato, fatto ancora a mano in Barbagia.' },
  salsiccia: { name: 'Salsiccia sarda', price: 6, food: 28, icon: 'salume', portable: true,
    desc: 'Salsiccia stagionata, profumata di pepe, aglio e semi di finocchio.' },
  bottarga: { name: 'Bottarga di muggine', price: 12, food: 40, icon: 'pesce', portable: true,
    desc: 'Uova di muggine salate ed essiccate: l\'"oro" degli stagni di Cabras.' },
  arance: { name: 'Arance del Sarrabus', price: 3, food: 15, icon: 'frutta', portable: true,
    desc: 'Le campagne di Muravera sono famose per i loro agrumi.' },
  malloreddus: { name: 'Malloreddus alla campidanese', price: 10, food: 50, icon: 'piatto',
    desc: 'Gnocchetti di semola allo zafferano con sugo di salsiccia.' },
  culurgiones: { name: 'Culurgiones', price: 12, food: 60, icon: 'piatto',
    desc: 'Ravioli di patate, pecorino e menta, chiusi a forma di spiga. Tipici dell\'Ogliastra.' },
  porceddu: { name: 'Porceddu', price: 18, food: 100, icon: 'arrosto',
    desc: 'Maialino arrostito lentamente allo spiedo, sopra legna profumata e foglie di mirto.' },
  cappotto: { name: 'Pecora in cappotto', price: 13, food: 65, icon: 'piatto',
    desc: 'Pecora bollita con patate e cipolle: il piatto dei pastori della Barbagia.' },
  fregula: { name: 'Fregula con arselle', price: 12, food: 55, icon: 'piatto',
    desc: 'Palline di semola tostata cotte con le arselle, piccole vongole del Golfo di Cagliari.' },
  zuppa: { name: 'Zuppa gallurese', price: 11, food: 60, icon: 'piatto',
    desc: 'Pane raffermo, formaggio e brodo di carne, cotti in forno finché diventano dorati.' },
  faine: { name: 'Fainè', price: 6, food: 30, icon: 'pane',
    desc: 'Sottile torta di farina di ceci: arrivò a Sassari dalla Liguria.' },
  aragosta: { name: 'Aragosta alla catalana', price: 20, food: 90, icon: 'pesce',
    desc: 'Ad Alghero si cucina con pomodoro e cipolla, come in Catalogna.' },
  cozze: { name: 'Cozze di Olbia', price: 9, food: 40, icon: 'pesce',
    desc: 'Il golfo di Olbia è famoso per l\'allevamento delle cozze.' },
  filindeu: { name: 'Su filindeu', price: 15, food: 70, icon: 'piatto',
    desc: 'Pasta finissima intrecciata a mano come un tessuto: pochissime persone a Nuoro ne conoscono il segreto.' },
};

export const SHOP_TYPES = {
  forru: { name: 'Su forru', sub: 'Panetteria', icon: 'pane', awning: ['#c8913a', '#f3e6c4'], menu: ['carasau', 'guttiau', 'coccoi'] },
  zilleri: { name: 'Su zilleri', sub: 'Trattoria', icon: 'piatto', awning: ['#8a2e24', '#f3e6c4'], menu: ['malloreddus', 'culurgiones', 'cappotto', 'porceddu'] },
  pasticceria: { name: 'Pasticceria', sub: 'Dolci sardi', icon: 'dolce', awning: ['#d87a9a', '#fff4e8'], menu: ['papassinos', 'amaretti', 'pardulas', 'seadas'] },
  bottega: { name: 'Sa buttega', sub: 'Formaggi e salumi', icon: 'formaggio', awning: ['#3f6b3a', '#f3e6c4'], menu: ['pecorino', 'fiore', 'salsiccia'] },
};

// Order in which shops are placed in a town (small towns get the first ones).
export const SHOP_ORDER = ['forru', 'zilleri', 'pasticceria', 'bottega'];

// Town specialties appended to a shop's menu.
export const SPECIALTIES = {
  sassari: { zilleri: ['faine'] },
  oristano: { bottega: ['bottarga'] },
  muravera: { bottega: ['arance'], forru: ['arance'] },
  alghero: { zilleri: ['aragosta'] },
  olbia: { zilleri: ['cozze', 'zuppa'] },
  tempio: { zilleri: ['zuppa'] },
  santateresa: { zilleri: ['zuppa'] },
  nuoro: { zilleri: ['filindeu'], pasticceria: ['aranzada'] },
  cagliari: { zilleri: ['fregula'] },
  carbonia: { zilleri: ['fregula'] },
};

export function shopMenu(type, townId) {
  return [...SHOP_TYPES[type].menu, ...((SPECIALTIES[townId] || {})[type] || [])];
}

export const CHEAPEST_FOOD = Math.min(...Object.values(FOODS).map((f) => f.price));
