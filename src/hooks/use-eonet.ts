import { useCallback, useEffect, useRef, useState } from "react";
import { EONET_URL, parseEvents, type GeoEvent } from "@/lib/eonet";

const REFRESH_MS = 5 * 60 * 1000;

export function useEonet() {
  const [events, setEvents] = useState<GeoEvent[]>([]);
  const [status, setStatus] = useState<"loading" | "online" | "offline">("loading");
  const [ping, setPing] = useState<number[]>([]);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    const t0 = performance.now();
    try {
      const response = await fetch(EONET_URL, { cache: "no-store", signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(String(response.status));
      const next = parseEvents(await response.json());
      setPing((previous) => [...previous, Math.round(performance.now() - t0)].slice(-12));
      setEvents(next);
      setUpdated(new Date());
      setStatus("online");
    } catch {
      setStatus("offline");
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  return { events, status, ping, updated, refreshing, load };
}