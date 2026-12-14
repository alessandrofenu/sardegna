// Real-world geography of Sardinia, as [lon, lat] pairs. Approximate but recognizable.

// Main island, clockwise starting from Capo del Falcone (NW).
export const COAST = [
  [8.21, 40.97], [8.23, 40.93], [8.28, 40.88], [8.34, 40.85], [8.40, 40.835], [8.47, 40.83],
  [8.55, 40.84], [8.62, 40.87], [8.68, 40.90], [8.72, 40.915], [8.80, 40.93], [8.86, 40.975],
  [8.91, 41.01], [8.98, 41.05], [9.05, 41.11], [9.10, 41.17], [9.14, 41.235], [9.19, 41.245],
  [9.22, 41.255], [9.27, 41.23], [9.32, 41.21], [9.38, 41.18], [9.42, 41.16], [9.44, 41.10],
  [9.47, 41.10], [9.50, 41.13], [9.55, 41.14], [9.57, 41.10], [9.58, 41.05], [9.62, 41.02],
  [9.66, 41.00], [9.62, 40.955], [9.56, 40.935], [9.515, 40.92], [9.58, 40.90], [9.64, 40.885],
  [9.68, 40.865], [9.73, 40.84], [9.69, 40.79], [9.70, 40.72], [9.73, 40.64], [9.76, 40.59],
  [9.82, 40.53], [9.79, 40.47], [9.74, 40.40], [9.70, 40.33], [9.645, 40.285], [9.625, 40.225],
  [9.635, 40.17], [9.67, 40.12], [9.73, 40.085], [9.69, 40.00], [9.72, 39.94], [9.67, 39.86],
  [9.685, 39.77], [9.665, 39.68], [9.645, 39.58], [9.63, 39.48], [9.62, 39.40], [9.615, 39.35],
  [9.635, 39.30], [9.585, 39.25], [9.57, 39.18], [9.56, 39.13], [9.52, 39.10], [9.46, 39.13],
  [9.38, 39.155], [9.30, 39.195], [9.20, 39.21], [9.12, 39.205], [9.05, 39.195], [9.00, 39.16],
  [9.02, 39.07], [9.01, 38.985], [8.94, 38.925], [8.88, 38.895], [8.84, 38.87], [8.75, 38.89],
  [8.64, 38.86], [8.62, 38.92], [8.59, 38.965], [8.55, 39.00], [8.50, 39.04], [8.50, 38.99],
  [8.45, 38.95], [8.39, 38.955], [8.36, 39.00], [8.37, 39.07], [8.40, 39.11], [8.45, 39.10],
  [8.48, 39.09], [8.48, 39.13], [8.45, 39.17], [8.38, 39.21], [8.40, 39.29], [8.42, 39.32],
  [8.41, 39.35], [8.40, 39.40], [8.39, 39.45], [8.40, 39.50], [8.45, 39.55], [8.45, 39.67],
  [8.45, 39.765], [8.49, 39.73], [8.53, 39.72], [8.56, 39.78], [8.565, 39.84], [8.55, 39.88],
  [8.52, 39.905], [8.48, 39.89], [8.44, 39.885], [8.43, 39.86], [8.41, 39.90], [8.40, 39.96],
  [8.38, 40.04], [8.41, 40.045], [8.46, 40.07], [8.49, 40.085], [8.48, 40.11], [8.46, 40.17],
  [8.46, 40.24], [8.47, 40.29], [8.43, 40.32], [8.38, 40.33], [8.37, 40.39], [8.34, 40.45],
  [8.31, 40.51], [8.31, 40.56], [8.29, 40.59], [8.21, 40.565], [8.205, 40.60], [8.185, 40.59],
  [8.16, 40.56], [8.155, 40.58], [8.17, 40.63], [8.20, 40.68], [8.15, 40.72], [8.13, 40.75],
  [8.14, 40.80], [8.18, 40.86], [8.20, 40.92],
];

export const ISLANDS = [
  { name: 'Asinara', poly: [[8.22, 40.995], [8.26, 41.03], [8.32, 41.06], [8.30, 41.09], [8.25, 41.10], [8.21, 41.08], [8.24, 41.05], [8.21, 41.015]] },
  { name: 'La Maddalena', poly: [[9.37, 41.215], [9.43, 41.205], [9.445, 41.24], [9.40, 41.26], [9.37, 41.245]] },
  { name: 'Caprera', poly: [[9.455, 41.19], [9.49, 41.195], [9.49, 41.235], [9.46, 41.235]] },
  { name: 'San Pietro', poly: [[8.23, 39.11], [8.31, 39.115], [8.33, 39.16], [8.28, 39.20], [8.22, 39.175]] },
  { name: 'Tavolara', poly: [[9.665, 40.905], [9.73, 40.91], [9.735, 40.925], [9.67, 40.922]] },
];

// Elevation bumps: lon, lat, radius km, height (0..1)
export const MOUNTAINS = [
  { name: 'Gennargentu', lon: 9.32, lat: 39.99, r: 20, h: 0.62 },
  { name: 'Supramonte', lon: 9.47, lat: 40.20, r: 12, h: 0.55 },
  { name: 'Tacchi d\'Ogliastra', lon: 9.45, lat: 39.82, r: 9, h: 0.4 },
  { name: 'Monte Albo', lon: 9.58, lat: 40.53, r: 7, h: 0.42 },
  { name: 'Monte Albo E', lon: 9.68, lat: 40.58, r: 6, h: 0.35 },
  { name: 'Limbara', lon: 9.17, lat: 40.85, r: 10, h: 0.55 },
  { name: 'Gallura', lon: 9.35, lat: 40.95, r: 25, h: 0.25 },
  { name: 'Sette Fratelli', lon: 9.42, lat: 39.30, r: 13, h: 0.55 },
  { name: 'Monte Linas', lon: 8.62, lat: 39.45, r: 12, h: 0.55 },
  { name: 'Sulcis', lon: 8.80, lat: 39.08, r: 15, h: 0.5 },
  { name: 'Montiferru', lon: 8.58, lat: 40.15, r: 10, h: 0.45 },
  { name: 'Marghine', lon: 8.95, lat: 40.33, r: 12, h: 0.33 },
  { name: 'Goceano', lon: 9.05, lat: 40.48, r: 14, h: 0.4 },
  { name: 'Barbagia', lon: 9.15, lat: 40.10, r: 30, h: 0.3 },
  { name: 'Monte Arci', lon: 8.75, lat: 39.78, r: 6, h: 0.35 },
  { name: 'Iglesiente', lon: 8.50, lat: 39.32, r: 12, h: 0.35 },
  { name: 'Sarrabus-Gerrei', lon: 9.35, lat: 39.50, r: 20, h: 0.35 },
  { name: 'Nuorese', lon: 9.32, lat: 40.35, r: 15, h: 0.3 },
];

// Lowland corridors: segment a->b, width km, depth
export const LOWLANDS = [
  { name: 'Campidano', a: [9.05, 39.25], b: [8.62, 39.85], w: 14, d: 0.55 },
  { name: 'Nurra', a: [8.30, 40.62], b: [8.45, 40.80], w: 12, d: 0.35 },
  { name: 'Valle del Tirso', a: [8.62, 39.92], b: [8.90, 40.05], w: 7, d: 0.3 },
  { name: 'Piana di Orosei', a: [9.62, 40.38], b: [9.72, 40.45], w: 5, d: 0.2 },
  { name: 'Piana di Olbia', a: [9.40, 40.90], b: [9.52, 40.93], w: 6, d: 0.2 },
];

// Lakes and coastal lagoons (stagni): ellipse rx/ry in km, angle in degrees
export const LAKES = [
  { name: 'Lago Omodeo', lon: 8.93, lat: 40.12, rx: 7, ry: 2, angle: -60, kind: 'lake' },
  { name: 'Lago del Coghinas', lon: 9.06, lat: 40.78, rx: 4, ry: 1.3, angle: 20, kind: 'lake' },
  { name: 'Lago del Liscia', lon: 9.30, lat: 40.99, rx: 3, ry: 1.1, angle: 0, kind: 'lake' },
  { name: 'Lago Mulargia', lon: 9.25, lat: 39.62, rx: 3.5, ry: 1.2, angle: -40, kind: 'lake' },
  { name: 'Lago Alto Flumendosa', lon: 9.42, lat: 39.95, rx: 2.5, ry: 0.8, angle: -60, kind: 'lake' },
  { name: 'Lago di Gusana', lon: 9.20, lat: 40.14, rx: 2.5, ry: 0.9, angle: 30, kind: 'lake' },
  { name: 'Stagno di Cabras', lon: 8.515, lat: 39.945, rx: 3.2, ry: 2.4, angle: 0, kind: 'marsh' },
  { name: 'Stagno di Santa Gilla', lon: 9.06, lat: 39.235, rx: 3.5, ry: 2.2, angle: 0, kind: 'marsh' },
  { name: 'Molentargius', lon: 9.155, lat: 39.235, rx: 1.8, ry: 1.1, angle: 0, kind: 'marsh' },
  { name: 'Stagno di Sale Porcus', lon: 8.45, lat: 40.02, rx: 1.6, ry: 1.0, angle: 0, kind: 'marsh' },
  { name: 'Stagno di Marceddì', lon: 8.53, lat: 39.735, rx: 2.0, ry: 1.3, angle: 0, kind: 'marsh' },
  { name: 'Stagno del Calich', lon: 8.29, lat: 40.60, rx: 1.4, ry: 0.8, angle: 0, kind: 'marsh' },
];

export const RIVERS = [
  { name: 'Tirso', pts: [[9.33, 40.55], [9.15, 40.45], [9.02, 40.30], [8.97, 40.20], [8.93, 40.12], [8.85, 40.03], [8.80, 39.99], [8.70, 39.93], [8.60, 39.895], [8.545, 39.88]] },
  { name: 'Flumendosa', pts: [[9.32, 40.02], [9.40, 39.94], [9.36, 39.80], [9.28, 39.70], [9.27, 39.62], [9.42, 39.52], [9.55, 39.45], [9.63, 39.40]] },
  { name: 'Coghinas', pts: [[9.20, 40.65], [9.10, 40.74], [9.05, 40.78], [8.98, 40.84], [8.90, 40.89], [8.83, 40.94]] },
  { name: 'Cedrino', pts: [[9.38, 40.28], [9.48, 40.30], [9.58, 40.34], [9.66, 40.38], [9.75, 40.40]] },
  { name: 'Flumini Mannu', pts: [[8.92, 39.75], [8.95, 39.60], [8.98, 39.45], [9.02, 39.32], [9.05, 39.25]] },
  { name: 'Temo', pts: [[8.66, 40.40], [8.56, 40.33], [8.50, 40.30], [8.46, 40.29]] },
  { name: 'Posada', pts: [[9.50, 40.62], [9.62, 40.63], [9.735, 40.635]] },
  { name: 'Liscia', pts: [[9.30, 40.99], [9.32, 41.06], [9.36, 41.13], [9.43, 41.13]] },
];

// Historical sub-regions (nearest-center lookup)
export const REGIONS = [
  { name: 'Gallura', lon: 9.35, lat: 40.98 },
  { name: 'Anglona', lon: 8.85, lat: 40.85 },
  { name: 'Nurra', lon: 8.30, lat: 40.75 },
  { name: 'Romangia', lon: 8.60, lat: 40.76 },
  { name: 'Logudoro', lon: 8.85, lat: 40.62 },
  { name: 'Meilogu', lon: 8.72, lat: 40.46 },
  { name: 'Goceano', lon: 9.05, lat: 40.45 },
  { name: 'Baronia', lon: 9.65, lat: 40.52 },
  { name: 'Nuorese', lon: 9.33, lat: 40.36 },
  { name: 'Barbagia di Ollolai', lon: 9.18, lat: 40.15 },
  { name: 'Supramonte', lon: 9.47, lat: 40.22 },
  { name: 'Ogliastra', lon: 9.58, lat: 39.86 },
  { name: 'Mandrolisai', lon: 9.05, lat: 39.98 },
  { name: 'Barigadu', lon: 8.90, lat: 40.07 },
  { name: 'Montiferru', lon: 8.58, lat: 40.16 },
  { name: 'Planargia', lon: 8.55, lat: 40.30 },
  { name: 'Marghine', lon: 8.86, lat: 40.29 },
  { name: 'Sinis', lon: 8.45, lat: 39.96 },
  { name: 'Arborea', lon: 8.68, lat: 39.84 },
  { name: 'Marmilla', lon: 8.95, lat: 39.70 },
  { name: 'Sarcidano', lon: 9.17, lat: 39.80 },
  { name: 'Trexenta', lon: 9.10, lat: 39.55 },
  { name: 'Gerrei', lon: 9.35, lat: 39.50 },
  { name: 'Sarrabus', lon: 9.50, lat: 39.30 },
  { name: 'Campidano', lon: 8.95, lat: 39.38 },
  { name: 'Sulcis', lon: 8.62, lat: 39.05 },
  { name: 'Iglesiente', lon: 8.55, lat: 39.38 },
];
