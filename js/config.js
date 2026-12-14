// Global constants and the lon/lat -> tile projection.
export const TILE = 16;            // pixels per tile (art resolution)
export const KM_PER_TILE = 0.4;    // world scale (v0.5: was 0.8 -> the island is twice as big)
export const SCALE = 0.8 / KM_PER_TILE; // multiplier for tile-based distances tuned at the old scale
export const SEED = 1977;

export const GEO = { lonMin: 8.0, lonMax: 9.95, latMin: 38.80, latMax: 41.33 };
const REF_LAT = 40.1;
const KM_LON = 111.32 * Math.cos((REF_LAT * Math.PI) / 180);
const KM_LAT = 110.57;

export const COLS = Math.ceil(((GEO.lonMax - GEO.lonMin) * KM_LON) / KM_PER_TILE);
export const ROWS = Math.ceil(((GEO.latMax - GEO.latMin) * KM_LAT) / KM_PER_TILE);

export const lonToX = (lon) => ((lon - GEO.lonMin) * KM_LON) / KM_PER_TILE;
export const latToY = (lat) => ((GEO.latMax - lat) * KM_LAT) / KM_PER_TILE;
export const kmToTiles = (km) => km / KM_PER_TILE;

// movement, tiles per second
export const WALK_SPEED = 4.6;
export const RUN_SPEED = 8.5;
export const DASH_SPEED = 13;
