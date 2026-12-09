import { describe, expect, it } from "vitest";
import { project } from "@/lib/rally/projection";
import { statePaths } from "@/lib/data/chapters";
import { SEED_RALLIES } from "@/lib/rally/seed-data";

function bbox(path: string) {
  const nums = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const xs = nums.filter((_, i) => i % 2 === 0);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

describe("project", () => {
  it("places every seeded rally inside its state's outline box", () => {
    for (const r of SEED_RALLIES) {
      if (r.lat === null || r.lng === null) continue;
      const [x, y] = project(r.lng, r.lat);
      const b = bbox(statePaths[r.state]);
      expect(x, r.slug).toBeGreaterThanOrEqual(b.minX);
      expect(x, r.slug).toBeLessThanOrEqual(b.maxX);
      expect(y, r.slug).toBeGreaterThanOrEqual(b.minY);
      expect(y, r.slug).toBeLessThanOrEqual(b.maxY);
    }
  });

  it("keeps the country the right way round", () => {
    const seattle = project(-122.33, 47.61);
    const boston = project(-71.06, 42.35);
    const miami = project(-80.19, 25.76);
    expect(seattle[0]).toBeLessThan(boston[0]);
    expect(seattle[1]).toBeLessThan(miami[1]);
  });

  it("rounds to hundredths so server and browser render identical SVG", () => {
    for (const v of project(-122.0287, 37.3177)) expect(Math.round(v * 100) / 100).toBe(v);
  });
});
