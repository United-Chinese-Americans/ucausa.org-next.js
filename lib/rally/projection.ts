import { geoAlbersUsa } from "d3-geo";

// The state outlines in lib/data/chapters.ts are an Albers USA projection. These
// constants were fitted by least squares to the corner vertices of Colorado and
// Wyoming in those paths (max error ~0.1 units), so dots line up with the outlines.
const projection = geoAlbersUsa().scale(1299.92).translate([487.461, 305.034]);

const round = (v: number) => Math.round(v * 100) / 100;

/**
 * Longitude/latitude → coordinates in the statePaths viewBox, rounded to hundredths
 * so server and browser math produce identical SVG attributes.
 */
export function project(lng: number, lat: number): [number, number] {
  const p = projection([lng, lat]);
  if (!p) throw new Error(`Outside the map: ${lat},${lng}`);
  return [round(p[0]), round(p[1])];
}
