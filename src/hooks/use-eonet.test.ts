import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useEonet } from "./use-eonet";
import { EONET_URL } from "@/lib/eonet";

const event = { id: "NASA-1", title: "Fire", link: "", categories: [{ id: "wildfires" }], geometry: [{ date: "2026-12-01T18:00:00Z", type: "Point", coordinates: [-47, -15] }] };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("refreshes NASA immediately, prevents duplicate requests and replaces map data", async () => {
  let finish: ((response: Response) => void) | undefined;
  const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ events: [] }) })
    .mockImplementationOnce(() => new Promise<Response>((resolve) => { finish = resolve; }));
  vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(() => useEonet());
  await waitFor(() => expect(result.current.status).toBe("online"));
  const oldSync = result.current.updated;
  let request: Promise<void> | undefined;
  act(() => { request = result.current.load(); });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher).toHaveBeenLastCalledWith(EONET_URL, expect.objectContaining({ cache: "no-store" }));
  expect(result.current.refreshing).toBe(true);
  await act(async () => { await result.current.load(); });
  expect(fetcher).toHaveBeenCalledTimes(2);
  await act(async () => {
    if (!finish) throw new Error("Missing pending NASA request");
    finish(new Response(JSON.stringify({ events: [event] }), { status: 200 }));
    await request;
  });
  expect(result.current.events.map((item) => item.id)).toEqual(["NASA-1"]);
  expect(result.current.updated).not.toBe(oldSync);
  expect(result.current.refreshing).toBe(false);
});

it("preserves the last NASA data and synchronization time on failure and permits retry", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ events: [event] }) })
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ ok: true, json: async () => ({ events: [] }) });
  vi.stubGlobal("fetch", fetcher);
  const { result } = renderHook(() => useEonet());
  await waitFor(() => expect(result.current.status).toBe("online"));
  const sync = result.current.updated;
  await act(async () => { await result.current.load(); });
  expect(result.current.status).toBe("offline");
  expect(result.current.events).toHaveLength(1);
  expect(result.current.updated).toBe(sync);
  expect(result.current.refreshing).toBe(false);
  await act(async () => { await result.current.load(); });
  expect(result.current.status).toBe("online");
  expect(result.current.events).toEqual([]);
});