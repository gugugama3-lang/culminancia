// Pure simulation rules for the command center (no React / three.js).
export type Mode = "normal" | "ddos" | "failure" | "surge";
export type Level = "CRÍTICO" | "ALTO" | "RESOLVIDO" | "INFO";
export type NodeId = "SP" | "TYO" | "FRA" | "SFO" | "LON" | "SYD" | "SIN";

export interface GeoNode { id: NodeId; code: string; name: string; lat: number; lon: number }
export const NODES: GeoNode[] = [
  { id: "SP", code: "SP-02", name: "São Paulo", lat: -23.55, lon: -46.63 },
  { id: "TYO", code: "TYO-03", name: "Tóquio", lat: 35.68, lon: 139.69 },
  { id: "FRA", code: "FRA-01", name: "Frankfurt", lat: 50.11, lon: 8.68 },
  { id: "SFO", code: "SFO-04", name: "São Francisco", lat: 37.77, lon: -122.42 },
  { id: "LON", code: "LON-02", name: "Londres", lat: 51.51, lon: -0.13 },
  { id: "SYD", code: "SYD-01", name: "Sydney", lat: -33.87, lon: 151.21 },
  { id: "SIN", code: "SIN-05", name: "Singapura", lat: 1.35, lon: 103.82 },
];
export const HEALTH_NODES: NodeId[] = ["SP", "TYO", "FRA", "LON"];
export const BASE_HEALTH: Record<NodeId, number> = { SP: 99.9, TYO: 99.8, FRA: 100, LON: 99.9, SFO: 99.9, SYD: 99.7, SIN: 99.8 };

export interface FeedEvent { id: number; level: Level; time: string; title: string }
export interface SimState {
  mode: Mode;
  latency: number[]; // history, last = current
  throughput: number[];
  peak: number;
  health: Record<NodeId, number>;
  feed: FeedEvent[];
  blocked: number;
  datacenters: number;
  routes: number;
  nextId: number;
}

export const BASE_LATENCY = 21;
export const BASE_THROUGHPUT = 5.4;
export const DDOS_LATENCY = 420;
export const SURGE_THROUGHPUT = 54; // 10x
export const LINK_CAPACITY = 60;

export function targets(mode: Mode) {
  switch (mode) {
    case "ddos": return { latency: DDOS_LATENCY, throughput: 8.9, datacenters: 32, routes: 412 };
    case "failure": return { latency: 38, throughput: 5.1, datacenters: 31, routes: 131 };
    case "surge": return { latency: 64, throughput: SURGE_THROUGHPUT, datacenters: 32, routes: 386 };
    default: return { latency: BASE_LATENCY, throughput: BASE_THROUGHPUT, datacenters: 32, routes: 148 };
  }
}

export function fmtTime(d: Date) { return d.toISOString().slice(11, 19); }

export function initialState(now: Date): SimState {
  const t = (s: number) => fmtTime(new Date(now.getTime() - s * 1000));
  return {
    mode: "normal",
    latency: [20, 21, 20, 22, 21, 23, 21, 22, 20, 21, 22, 21],
    throughput: [4.1, 4.6, 4.4, 4.9, 4.7, 6.1, 5.4],
    peak: 6.1,
    health: { ...BASE_HEALTH },
    feed: [
      { id: 4, level: "CRÍTICO", time: t(14), title: "DDoS Mitigado em SP-02" },
      { id: 3, level: "ALTO", time: t(171), title: "Port Scan Detectado" },
      { id: 2, level: "RESOLVIDO", time: t(547), title: "Link Frankfurt Restaurado" },
      { id: 1, level: "INFO", time: t(688), title: "Sync de Chaves OK" },
    ],
    blocked: 2841,
    datacenters: 32,
    routes: 148,
    nextId: 5,
  };
}

const MAX_FEED = 30;
export function pushEvent(s: SimState, level: Level, title: string, now: Date): SimState {
  const ev = { id: s.nextId, level, time: fmtTime(now), title };
  return { ...s, nextId: s.nextId + 1, feed: [ev, ...s.feed].slice(0, MAX_FEED) };
}

export function setMode(s: SimState, mode: Mode, now: Date): SimState {
  let n: SimState = { ...s, mode, health: { ...BASE_HEALTH } };
  const t = targets(mode);
  n.datacenters = t.datacenters; n.routes = t.routes;
  if (mode === "ddos") {
    n.health.SP = 71.4;
    n = pushEvent(n, "CRÍTICO", "Ataque DDoS Volumétrico em SP-02", now);
    n = pushEvent(n, "CRÍTICO", "DEFCON 1 Ativado", now);
  } else if (mode === "failure") {
    n.health.FRA = 0;
    n = pushEvent(n, "CRÍTICO", "Datacenter FRA-01 Offline", now);
    n = pushEvent(n, "ALTO", "Tráfego Redirecionado via LON-02", now);
  } else if (mode === "surge") {
    n = pushEvent(n, "ALTO", "Pico de Carga 10x Detectado", now);
    n = pushEvent(n, "ALTO", "Autoescala Ativada (+48 instâncias)", now);
  } else {
    n = pushEvent(n, "RESOLVIDO", "Normalidade Restaurada • DEFCON 4", now);
  }
  return n;
}

const DDOS_EVENTS = ["Flood UDP Bloqueado em SP-02", "Botnet Mirai Identificada", "SYN Flood Mitigado", "Origem Maliciosa Bloqueada", "Pico de 1.2 Tbps Hostil"];
const SURGE_EVENTS = ["Fila de Requisições em 87%", "Throughput Próximo ao Limite", "Balanceador Saturado em TYO-03"];
const FAIL_EVENTS = ["Reroteamento FRA → LON Ativo", "Heartbeat FRA-01 Ausente", "Failover Concluído em 340ms"];
const NORMAL_EVENTS: [Level, string][] = [
  ["INFO", "Sync de Chaves OK"], ["ALTO", "Port Scan Detectado"], ["INFO", "Certificado TLS Renovado"],
  ["RESOLVIDO", "Firewall Bloqueou IP Suspeito"], ["INFO", "Backup de Telemetria OK"], ["ALTO", "Tentativa de Login SSH Bloqueada"],
];

/** One organic telemetry tick. rnd in [0,1). */
export function tick(s: SimState, now: Date, rnd: () => number = Math.random): SimState {
  const t = targets(s.mode);
  const curL = s.latency[s.latency.length - 1] ?? t.latency;
  const curT = s.throughput[s.throughput.length - 1] ?? t.throughput;
  const noiseL = (rnd() - 0.5) * (s.mode === "ddos" ? 60 : 3);
  const noiseT = (rnd() - 0.5) * (s.mode === "surge" ? 4 : 0.6);
  const lat = Math.max(8, Math.round(curL + (t.latency - curL) * 0.55 + noiseL));
  const thr = Math.min(LINK_CAPACITY, Math.max(0.5, +(curT + (t.throughput - curT) * 0.55 + noiseT).toFixed(1)));
  let n: SimState = {
    ...s,
    latency: [...s.latency, lat].slice(-24),
    throughput: [...s.throughput, thr].slice(-7),
    peak: Math.max(s.peak, thr),
    health: { ...s.health },
  };
  for (const id of Object.keys(n.health) as NodeId[]) {
    if (n.health[id] === 0) continue;
    if (s.mode === "ddos" && id === "SP") n.health.SP = +(68 + rnd() * 8).toFixed(1);
    else if (BASE_HEALTH[id] < 100) n.health[id] = +(Math.min(100, BASE_HEALTH[id] + (rnd() - 0.6) * 0.2)).toFixed(1);
  }
  const p = rnd();
  if (s.mode === "ddos") {
    n.blocked += 40 + Math.floor(rnd() * 120);
    n = pushEvent(n, "CRÍTICO", DDOS_EVENTS[Math.floor(rnd() * DDOS_EVENTS.length)]!, now);
  } else if (s.mode === "surge" && p < 0.6) {
    n = pushEvent(n, "ALTO", SURGE_EVENTS[Math.floor(rnd() * SURGE_EVENTS.length)]!, now);
  } else if (s.mode === "failure" && p < 0.4) {
    n = pushEvent(n, "ALTO", FAIL_EVENTS[Math.floor(rnd() * FAIL_EVENTS.length)]!, now);
  } else if (p < 0.2) {
    const [lv, title] = NORMAL_EVENTS[Math.floor(rnd() * NORMAL_EVENTS.length)]!;
    n = pushEvent(n, lv, title, now);
    n.blocked += 1;
  } else if (p < 0.5) n.blocked += 1;
  return n;
}

export function defconOf(mode: Mode) {
  if (mode === "ddos") return { level: 1, label: "ALERTA MÁXIMO • DEFCON 1 (ATAQUE)", tone: "red" as const };
  if (mode === "failure") return { level: 3, label: "FAILOVER ATIVO • DEFCON 3 (DEGRADADO)", tone: "amber" as const };
  if (mode === "surge") return { level: 3, label: "CARGA CRÍTICA • DEFCON 3 (SOBRECARGA)", tone: "amber" as const };
  return { level: 4, label: "SISTEMA INTEGRADO • DEFCON 4 (ESTÁVEL)", tone: "green" as const };
}
