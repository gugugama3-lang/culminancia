import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Maximize, Minimize, RefreshCw } from "lucide-react";
import { CATS, countByCat, alertOf, type Cat } from "@/lib/eonet";
import { brasiliaTime, brasiliaEventDate } from "@/lib/time";
import { useEonet } from "@/hooks/use-eonet";
import { Button } from "@/components/ui/button";

const Globe = lazy(() => import("@/components/Globe"));

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "AETHER-GEO // Monitor de Eventos Naturais NASA EONET" },
      { name: "description", content: "Globo 3D com queimadas, tempestades e vulcões ativos no mundo, em tempo real, via NASA EONET." },
      { property: "og:title", content: "AETHER-GEO // NASA EONET ao vivo" },
      { property: "og:description", content: "Eventos naturais reais rastreados por satélites da NASA em um globo 3D." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommandCenter,
});

const TONE = { green: "var(--green)", amber: "var(--amber)", red: "var(--red)" };
type Filter = Cat | "all";

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}

function CommandCenter() {
  const { events, status, ping, updated, refreshing, load } = useEonet();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [fs, setFs] = useState(false);
  const now = useClock();

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.();
  }, []);
  useEffect(() => {
    const onFs = () => setFs(!!document.fullscreenElement);
    const onKey = (e: KeyboardEvent) => { if (e.key === "f" || e.key === "F") toggleFs(); if (e.key === "Escape") setSelected(null); };
    document.addEventListener("fullscreenchange", onFs); window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("fullscreenchange", onFs); window.removeEventListener("keydown", onKey); };
  }, [toggleFs]);

  const shown = useMemo(() => (filter === "all" ? events : events.filter((e) => e.cat === filter)), [events, filter]);
  const counts = countByCat(events);
  const a = alertOf(events);
  const sel = events.find((e) => e.id === selected) ?? null;
  const clock = brasiliaTime(now);
  const colon = <span className={now.getSeconds() % 2 ? "opacity-30" : ""}>:</span>;
  const last24 = events.filter((e) => now.getTime() - new Date(e.date).getTime() < 864e5).length;

  return (
    <div className="stage-bg flex h-screen w-screen flex-col gap-3 p-5">
      <header className="glass flex h-14 shrink-0 items-center justify-between px-5">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--cyan)" strokeWidth="1.5" className="h-[1.375rem] w-[1.375rem]">
            <circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="9" ry="3.5" /><circle cx="12" cy="12" r="2" fill="var(--cyan)" className="pl" />
          </svg>
          <span className="text-[0.9375rem] font-bold tracking-[0.12em]">AETHER-GEO <span className="text-cyan">//</span> <span className="font-medium text-mute">NASA EONET SATELLITE OBSERVATORY</span></span>
        </div>
        <div className="flex items-center gap-5">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wider" style={{ color: TONE[a.tone] }}>
            <span className="pl h-2 w-2 rounded-full" style={{ background: TONE[a.tone], boxShadow: `0 0 8px ${TONE[a.tone]}` }} />{a.label}
          </span>
          <span className="rounded-full border px-3 py-1 font-mono text-xs" style={{ color: status === "offline" ? "var(--red)" : "var(--cyan)" }}>
            {status === "online" ? `${events.length} Eventos Ativos` : status === "loading" ? "Conectando à NASA…" : "OFFLINE · cache"}
          </span>
          <span className="font-mono text-2xl font-bold tracking-wider text-cyan" title="Horário de Brasília (UTC-3)">{clock.slice(0, 2)}{colon}{clock.slice(3, 5)}{colon}{clock.slice(6, 8)} <span className="text-[0.8125rem] text-mute">BRT</span></span>
          <IconBtn label={fs ? "Sair da tela cheia (F)" : "Tela cheia (F)"} onClick={toggleFs}>{fs ? <Minimize /> : <Maximize />}</IconBtn>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[18.125rem_1fr_20rem] gap-3">
        <div className="flex min-h-0 flex-col gap-3">
          <div className="glass p-4">
            <div className="font-mono text-[0.6875rem] tracking-[0.14em] text-mute">EVENTOS ATIVOS (60 DIAS)</div>
            <div className="mt-1 font-mono text-[2.5rem] font-bold text-cyan">{events.length}</div>
            <div className="font-mono text-[0.6875rem] text-mute">+{last24} atualizados nas últimas 24h</div>
          </div>
          <PingCard ping={ping} status={status} updated={updated} />
          <div className="glass flex-1 p-4">
            <div className="mb-3 font-mono text-[0.6875rem] tracking-[0.14em] text-mute">POR CATEGORIA</div>
            <div className="flex flex-col gap-3">
              {(Object.keys(CATS) as Cat[]).map((c) => (
                <div key={c}>
                  <div className="mb-1.5 flex justify-between text-[0.8125rem]"><span>{CATS[c].label}</span><span className="font-mono" style={{ color: CATS[c].color }}>{counts[c]}</span></div>
                  <div className="h-1 rounded-full bg-secondary"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${events.length ? (counts[c] / events.length) * 100 : 0}%`, background: CATS[c].color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative min-h-0">
          <Suspense fallback={<div className="absolute inset-0 grid place-items-center font-mono text-xs tracking-widest text-mute">INICIALIZANDO GLOBO…</div>}>
            <Globe events={shown} selected={selected} onPick={setSelected} />
          </Suspense>
          <div className="glass absolute left-1/2 top-0 flex -translate-x-1/2 gap-1 rounded-xl p-1">
            {([["all", "Todos"], ["wildfires", "Queimadas"], ["severeStorms", "Tempestades"], ["volcanoes", "Vulcões"], ["seaLakeIce", "Gelo"]] as [Filter, string][]).map(([v, l]) => (
              <button key={v} onClick={() => { setFilter(v); setSelected(null); }}
                className={`whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition ${filter === v ? "bg-cyan text-primary-foreground shadow-[0_0_14px_var(--cyan)]" : "text-mute hover:text-ink"}`}>{l}</button>
            ))}
          </div>
          {sel && (
            <div className="glass absolute bottom-10 left-1/2 w-[26rem] -translate-x-1/2 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[0.625rem] font-bold" style={{ color: CATS[sel.cat].color }}>{CATS[sel.cat].label.toUpperCase()}</span>
                <button onClick={() => setSelected(null)} className="text-xs text-mute hover:text-ink">fechar ✕</button>
              </div>
              <div className="mt-1 text-sm font-semibold">{sel.title}</div>
              <div className="mt-1 font-mono text-[0.6875rem] text-mute">LAT {sel.lat.toFixed(2)} / LON {sel.lon.toFixed(2)} · {fmt(sel.date)}{sel.mag ? ` · ${sel.mag}` : ""}</div>
            </div>
          )}
          <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-6 whitespace-nowrap font-mono text-[0.6875rem] text-mute">
            <span>FONTE: NASA GSFC · EONET v3</span>
            <span className="text-cyan">● {shown.length} NO MAPA</span>
          </div>
        </div>

        <div className="glass flex min-h-0 flex-col p-4">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-semibold">Feed de Eventos ao Vivo</span>
            <span className="pl h-2 w-2 rounded-full bg-red shadow-[0_0_8px_var(--red)]" />
          </div>
          <div className="-mr-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-2 [scrollbar-width:thin]">
            {shown.slice(0, 60).map((e) => (
              <button key={e.id} onClick={() => setSelected(e.id)} className="feed-in shrink-0 rounded-[0.625rem] border p-3 text-left transition hover:brightness-125"
                style={{ borderColor: e.id === selected ? CATS[e.cat].color : undefined, background: `color-mix(in oklab, ${CATS[e.cat].color} 7%, transparent)` }}>
                <div className="flex items-center justify-between">
                  <span className="rounded-full px-2 py-0.5 font-mono text-[0.625rem] font-bold text-primary-foreground" style={{ background: CATS[e.cat].color }}>{CATS[e.cat].label.toUpperCase()}</span>
                  <span className="font-mono text-[0.6875rem] text-mute">{fmt(e.date)}</span>
                </div>
                <div className="mt-2 text-sm font-medium">{e.title}</div>
              </button>
            ))}
            {status === "loading" && !events.length && <div className="font-mono text-xs text-mute">Baixando dados dos satélites…</div>}
          </div>
        </div>
      </div>

      <footer className="glass flex h-16 shrink-0 items-center justify-between px-4">
        <Button variant="outline" disabled={refreshing} aria-busy={refreshing} onClick={() => void load()} className="flex h-10 min-w-[11rem] items-center gap-2 rounded-full border border-cyan px-5 text-[0.8125rem] font-semibold text-cyan transition hover:brightness-125">
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} /> {refreshing ? "Atualizando…" : "Atualizar agora"}
        </Button>
        <span role="status" aria-live="polite" className={`font-mono text-xs ${status === "offline" ? "text-red" : "text-mute"}`}>
          {refreshing ? "Consultando NASA EONET…" : status === "offline" ? "Falha na atualização · tente novamente" : updated ? `Dados atualizados às ${brasiliaTime(updated)} BRT · automática a cada 5 min` : "Atualização automática a cada 5 min"}
        </span>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[1.75rem] font-bold text-amber">{counts.wildfires}</span>
          <span className="text-xs text-mute">focos de queimada ativos</span>
        </div>
      </footer>
    </div>
  );
}

function fmt(d: string) { return brasiliaEventDate(d); }

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button aria-label={label} title={label} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-lg border text-mute transition hover:border-cyan hover:text-cyan [&_svg]:h-4 [&_svg]:w-4">{children}</button>;
}

function PingCard({ ping, status, updated }: { ping: number[]; status: string; updated: Date | null }) {
  const cur = ping.at(-1) ?? 0;
  const pts = ping.length > 1 ? ping : [cur, cur];
  const max = Math.max(...pts) * 1.15 || 1, min = Math.min(...pts) * 0.85;
  const line = pts.map((v, i) => `${(i / (pts.length - 1)) * 250},${50 - ((v - min) / (max - min || 1)) * 44}`).join(" ");
  return (
    <div className="glass p-4">
      <div className="flex justify-between font-mono text-[0.6875rem] tracking-[0.14em]">
        <span className="text-mute">LATÊNCIA API NASA</span>
        <span style={{ color: status === "offline" ? "var(--red)" : "var(--green)" }}>{status.toUpperCase()}</span>
      </div>
      <div className="mt-1 font-mono text-[2rem] font-bold">{cur}<span className="text-sm font-normal text-mute">ms</span></div>
      <svg viewBox="0 0 250 56" className="mt-1 h-14 w-full" preserveAspectRatio="none">
        <polygon points={`0,56 ${line} 250,56`} fill="var(--cyan2)" opacity="0.18" />
        <polyline points={line} fill="none" stroke="var(--cyan)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 font-mono text-[0.625rem] text-mute">ÚLTIMA SINCRONIA {updated ? brasiliaTime(updated) + " BRT" : "—"}</div>
    </div>
  );
}
