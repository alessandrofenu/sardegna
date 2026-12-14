// Character archetypes (inspired by nuragic bronze statuettes) and appearance options.

export const ARCHETYPES = [
  {
    id: 'guerriero', name: 'Guerriero/a', item: 'sword',
    desc: 'Spada e scudo rotondo, come i bronzetti dei guerrieri.',
    ability: { id: 'dash', name: 'Scatto', desc: 'Corri velocissimo per qualche secondo.', duration: 4, cooldown: 12 },
  },
  {
    id: 'arciere', name: 'Arciere/a', item: 'bow',
    desc: 'Occhi acuti come gli arcieri di Mont\'e Prama. Scopre i siti da più lontano.',
    ability: { id: 'eagle', name: 'Occhio di Falco', desc: 'Vedi molto più lontano per qualche secondo.', duration: 7, cooldown: 14 },
  },
  {
    id: 'veggente', name: 'Veggente', item: 'staff',
    desc: 'Custode dei pozzi sacri, parla con le janas.',
    ability: { id: 'janas', name: 'Richiamo delle Janas', desc: 'Una jana ti indica il sito sacro più vicino ancora da scoprire.', duration: 8, cooldown: 15 },
  },
];

export const APPEARANCE = {
  skin: [
    { name: 'Chiara', c: '#f1c9a5' }, { name: 'Dorata', c: '#e2ae80' }, { name: 'Olivastra', c: '#c68a5a' },
    { name: 'Bruna', c: '#9b6640' }, { name: 'Scura', c: '#6e4529' },
  ],
  hairStyle: [
    { id: 'corti', name: 'Corti' }, { id: 'lunghi', name: 'Lunghi' }, { id: 'treccia', name: 'Treccia' }, { id: 'rasati', name: 'Rasati' },
  ],
  hairColor: [
    { name: 'Nero', c: '#241912' }, { name: 'Castano', c: '#4f3019' }, { name: 'Nocciola', c: '#8a5a2b' },
    { name: 'Biondo', c: '#c99c4a' }, { name: 'Rosso', c: '#8c321c' }, { name: 'Grigio', c: '#c9c2b6' },
  ],
  tunic: [
    { name: 'Ocra', c: '#b8893b' }, { name: 'Orbace rosso', c: '#9a2e24' }, { name: 'Orbace nero', c: '#35302c' },
    { name: 'Lana grezza', c: '#e3d7bd' }, { name: 'Blu', c: '#2f4f7a' }, { name: 'Verde', c: '#4f6b33' },
  ],
  cloak: [
    { name: 'Nessuno', c: null }, { name: 'Orbace nero', c: '#2a2622' }, { name: 'Rosso', c: '#7e2a20' },
    { name: 'Marrone', c: '#6a4a2c' }, { name: 'Blu notte', c: '#283a5a' },
  ],
  headgear: [
    { id: 'elmo', name: 'Elmo cornuto' }, { id: 'nessuno', name: 'Nessuno' }, { id: 'cappuccio', name: 'Cappuccio' },
    { id: 'berritta', name: 'Berritta' }, { id: 'fascia', name: 'Fascia' },
  ],
};

export function defaultCharacter() {
  return { name: 'Nurak', archetype: 0, skin: 2, hairStyle: 0, hairColor: 0, tunic: 0, cloak: 1, headgear: 0 };
}

export function randomCharacter(rng = Math.random) {
  const pick = (arr) => Math.floor(rng() * arr.length);
  return {
    name: '', archetype: pick(ARCHETYPES), skin: pick(APPEARANCE.skin), hairStyle: pick(APPEARANCE.hairStyle),
    hairColor: pick(APPEARANCE.hairColor), tunic: pick(APPEARANCE.tunic), cloak: pick(APPEARANCE.cloak),
    headgear: pick(APPEARANCE.headgear),
  };
}
