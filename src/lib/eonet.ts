// Pure helpers for NASA EONET v3 data (https://eonet.gsfc.nasa.gov/docs/v3)
export const EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=60";
export type Cat = "wildfires" | "severeStorms" | "volcanoes" | "seaLakeIce" | "other";
export const CATS: Record<Cat, { label: string; color: string }> = {
  wildfires: { label: "Queimadas", color: "#FFB020" },
  severeStorms: { label: "Tempestades", color: "#4D9BFF" },
  volcanoes: { label: "Vulcões", color: "#FF3B5C" },
  seaLakeIce: { label: "Gelo Marinho", color: "#E6F7FF" },
  other: { label: "Outros", color: "#2EE59D" },
};
export interface GeoEvent { id: string; title: string; cat: Cat; date: string; lat: number; lon: number; track: [number, number][]; mag: string; link: string }
type RawGeo = { date: string; type: string; coordinates: unknown; magnitudeValue?: number | null; magnitudeUnit?: string | null };
type RawEvent = { id: string; title: string; link: string; categories: { id: string }[]; geometry: RawGeo[] };

function point(g: RawGeo): [number, number] | null {
  if (g.type === "Point") { const c = g.coordinates as number[]; return [c[1]!, c[0]!]; }
  if (g.type === "Polygon") {
    const ring = (g.coordinates as number[][][])[0] ?? [];
    if (!ring.length) return null;
    let la = 0, lo = 0; for (const q of ring) { la += q[1] ?? 0; lo += q[0] ?? 0; }
    return [la / ring.length, lo / ring.length];
  }
  return null;
}
export function toCat(id: string | undefined): Cat {
  return id === "wildfires" || id === "severeStorms" || id === "volcanoes" || id === "seaLakeIce" ? id : "other";
}
export function parseEvents(json: { events?: RawEvent[] }): GeoEvent[] {
  const out: GeoEvent[] = [];
  for (const e of json.events ?? []) {
    const geos = [...(e.geometry ?? [])].sort((a, b) => a.date.localeCompare(b.date));
    const track = geos.map(point).filter((p): p is [number, number] => !!p);
    const last = geos.at(-1); const p = track.at(-1);
    if (!last || !p) continue;
    out.push({ id: e.id, title: e.title, cat: toCat(e.categories?.[0]?.id), date: last.date, lat: p[0], lon: p[1], track,
      mag: last.magnitudeValue != null ? `${last.magnitudeValue} ${last.magnitudeUnit ?? ""}`.trim() : "", link: e.link });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
export function countByCat(ev: GeoEvent[]): Record<Cat, number> {
  const c: Record<Cat, number> = { wildfires: 0, severeStorms: 0, volcanoes: 0, seaLakeIce: 0, other: 0 };
  ev.forEach((e) => c[e.cat]++); return c;
}
/** Alert level from active storms + volcanoes count */
export function alertOf(ev: GeoEvent[]): { label: string; tone: "green" | "amber" | "red" } {
  const c = countByCat(ev); const hot = c.severeStorms + c.volcanoes;
  return hot >= 10 ? { label: "ALERTA ALTO", tone: "red" } : hot >= 3 ? { label: "ATENÇÃO", tone: "amber" } : { label: "ESTÁVEL", tone: "green" };
}
