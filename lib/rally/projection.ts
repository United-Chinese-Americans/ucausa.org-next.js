import { geoAlbers, geoAlbersUsa } from "d3-geo";

// The state outlines in lib/data/chapters.ts are an Albers USA projection. These
// constants were fitted by least squares to the corner vertices of Colorado and
// Wyoming in those paths (max error ~0.1 units), so dots line up with the outlines.
const projection = geoAlbersUsa().scale(1299.92).translate([487.461, 305.034]);
// The lower-48 part of that projection on its own, which also covers Canada (geoAlbersUsa
// returns nothing outside the US), so Canadian cities land in their real place up north.
const lower48 = geoAlbers().scale(1299.92).translate([487.461, 305.034]);

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Longitude/latitude → coordinates in the statePaths viewBox (Alaska and Hawaii in their
 * usual insets, anywhere else such as Canada as on the lower-48 map), rounded to hundredths
 * so server and browser math produce identical SVG attributes.
 */
export function project(lng: number, lat: number): [number, number] {
  const p = projection([lng, lat]) ?? lower48([lng, lat]);
  if (!p) throw new Error(`Outside the map: ${lat},${lng}`);
  return [round(p[0]), round(p[1])];
}

/** Like project, but always on the lower-48 map: for Canada, so the Yukon isn't put in Alaska's inset. */
export function projectLower48(lng: number, lat: number): [number, number] {
  const p = lower48([lng, lat]);
  if (!p) throw new Error(`Outside the map: ${lat},${lng}`);
  return [round(p[0]), round(p[1])];
}
