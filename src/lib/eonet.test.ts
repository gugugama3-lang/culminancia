import { describe, it, expect } from "vitest";
import { parseEvents, countByCat, alertOf } from "./eonet";
const raw = { events: [
  { id: "A", title: "Fire", link: "", categories: [{ id: "wildfires" }], geometry: [{ date: "2026-11-20T00:00:00Z", type: "Point", coordinates: [-79, 38], magnitudeValue: 900, magnitudeUnit: "acres" }] },
  { id: "B", title: "Storm", link: "", categories: [{ id: "severeStorms" }], geometry: [
    { date: "2026-11-22T00:00:00Z", type: "Point", coordinates: [10, 5] }, { date: "2026-11-21T00:00:00Z", type: "Point", coordinates: [8, 4] }] },
  { id: "C", title: "Flood", link: "", categories: [{ id: "floods" }], geometry: [{ date: "2026-11-19T00:00:00Z", type: "Polygon", coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2]]] }] },
] };
describe("eonet", () => {
  const ev = parseEvents(raw);
  it("uses latest position as lat/lon and sorts newest first", () => { expect(ev[0]!.id).toBe("B"); expect([ev[0]!.lat, ev[0]!.lon]).toEqual([5, 10]); expect(ev[0]!.track.length).toBe(2); });
  it("polygon becomes centroid, unknown category -> other", () => { const c = ev.find((e) => e.id === "C")!; expect(c.cat).toBe("other"); expect([c.lat, c.lon]).toEqual([1, 1]); });
  it("counts and alert level", () => { expect(countByCat(ev).wildfires).toBe(1); expect(alertOf(ev).tone).toBe("green"); });
});
