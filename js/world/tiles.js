// Tile, object and structure definitions (DOM-free, shared by worldgen and renderer).

export const T = {
  DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, TALLGRASS: 4, FLOWERS: 5, HILL: 6, FOREST: 7,
  ROCK: 8, CLIFF: 9, PATH: 10, COBBLE: 11, RIVER: 12, LAKE: 13, BRIDGE: 14, MARSH: 15,
};

export const TILE_INFO = [
  { name: 'mare profondo', solid: true, water: true, map: '#24609a' },
  { name: 'mare', solid: true, water: true, map: '#3b8cc4' },
  { name: 'sabbia', map: '#e8d49c' },
  { name: 'prato', map: '#79b04e' },
  { name: 'erba alta', map: '#68a143' },
  { name: 'fiori', map: '#88ba57' },
  { name: 'collina', map: '#5d9341' },
  { name: 'bosco', map: '#3d7031' },
  { name: 'roccia', map: '#a39a8d' },
  { name: 'rupe', solid: true, map: '#706760' },
  { name: 'sentiero', map: '#d9b170' },
  { name: 'selciato', map: '#bdb3a6' },
  { name: 'fiume', solid: true, water: true, map: '#3f95c8' },
  { name: 'lago', solid: true, water: true, map: '#3a88bf' },
  { name: 'ponte', map: '#9b6b3d' },
  { name: 'stagno', solid: true, water: true, map: '#6aa9ad' },
];

export const O = { NONE: 0, OAK: 1, PINE: 2, CORK: 3, BUSH: 4, BOULDER: 5, PALM: 6, FLAMINGO: 7, OLIVE: 8, FICO: 9 };
export const O_NAME = Object.fromEntries(Object.entries(O).map(([k, v]) => [v, k]));
export const OBJ_INFO = [
  { name: '' },
  { name: 'leccio', solid: true },
  { name: 'pino', solid: true },
  { name: 'sughera', solid: true },
  { name: 'lentisco', solid: true },
  { name: 'granito', solid: true },
  { name: 'palma nana', solid: true },
  { name: 'fenicottero', solid: false },
  { name: 'olivo', solid: true },
  { name: 'fico d\'India', solid: true },
];

// Landmark footprints in tiles [w, h]: the solid base. Sprites extend upward from it.
export const LANDMARK_FOOT = {
  nuraghe: [3, 2], nuraghe_complex: [5, 3], nuraghe_red: [5, 3], pozzo: [3, 2], fonte: [3, 2],
  villaggio: [5, 3], tomba: [5, 2], altare: [4, 3], domus: [3, 2], grotta: [3, 2], rovine: [4, 2],
  terme: [4, 2], giganti: [3, 1], menhir: [4, 1], chiesa: [3, 3], rocce: [3, 2], maschera: [2, 1],
  murales: [3, 1], gola: [4, 2], vetta: [2, 1], sorgente: [3, 2], spiaggia: [1, 1],
  castello: [5, 3], torre: [2, 2], miniera: [4, 2],
};
