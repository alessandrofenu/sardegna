// What the ambient people say. Each line is one dialog page; one is picked at random.
export const PEOPLE = {
  paesano: { name: 'Paesano', lines: [
    'Salude! Bella giornata, eh?',
    'Mia nonna dice che il maestrale pulisce il cielo e i pensieri.',
    'Hai assaggiato il pane del forno? Esce caldo ogni mattina.',
    'Alla festa del santo patrono si balla su ballu tundu, tutti in cerchio.',
    'Se cerchi lavoro, vai alla Casa dei Mestieri: ti insegnano a raccogliere e a cercare.',
    'All\'emporio comprano di tutto: lana, sughero, pietre, frutti...',
    'A chent\'annos! Che tu possa vivere cent\'anni.',
  ] },
  viandante: { name: 'Viandante', lines: [
    'Cammino da giorni. Le strade di Sardegna non finiscono mai!',
    'Occhio ai sentieri di montagna: d\'inverno nevica, sul Gennargentu.',
    'Ho dormito in un ovile, stanotte. Il pastore mi ha offerto ricotta calda.',
    'Ogni paese ha il suo pane, il suo dolce e il suo modo di parlare.',
    'Se hai fame e non trovi una città, cerca un paese: un forno c\'è sempre.',
  ] },
  pastore: { name: 'Pastore', lines: [
    'Le mie pecore conoscono la strada meglio di me.',
    'D\'inverno scendiamo verso la pianura: è la transumanza.',
    'Il formaggio buono vuole pazienza. E latte buono.',
    'Vedi quei cani? Senza di loro il gregge sarebbe già a Cagliari.',
    'Vuoi tosare le pecore? Prima impara il mestiere di pastore, in un paese.',
  ] },
  pescatore: { name: 'Pescatore', lines: [
    'Oggi il mare è calmo. I pesci, invece, sono furbi.',
    'Il maestrale alza onde alte come case. Oggi no, per fortuna.',
    'Mio padre pescava il tonno nella tonnara. Ora pesco con la lenza.',
    'Più al largo ci sono isole dove un giorno arriverai con una barca.',
  ] },
  pellegrino: { name: 'Pellegrino', lines: [
    'Sono venuto fin qui a piedi per vedere questo luogo.',
    'Le pietre antiche parlano, se sai ascoltare.',
    'Si dice che di notte qui danzino le janas.',
    'Ogni nuraghe ha una sua storia. Questo ne ha tante.',
  ] },
};

// When an ambient person does not want to chat.
export const BUSY = [
  'Ti saluta con un cenno della mano e tira dritto.',
  '"Deus ti salvet!" ti dice, e torna ai suoi pensieri.',
  'Sembra molto occupato. Ti sorride e basta.',
];

// What the families inside the other houses say when you knock.
export const FAMILY = [
  'Ti apre una nonna: "Entra, entra! Un caffè?" Poi ti racconta di quando il paese era pieno di bambini.',
  'Una famiglia sta impastando il pane. Ti salutano con le mani piene di farina.',
  'Dentro qualcuno suona le launeddas. Ti fanno cenno di ascoltare in silenzio.',
  'Un vecchio pastore ti mostra il suo coltello, passato di padre in figlio.',
  'Due bambini ti chiedono se hai mai visto un nuraghe da vicino. Tu sorridi.',
];
