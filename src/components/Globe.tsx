import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { geoEquirectangular, geoPath, geoGraticule10 } from "d3-geo";
import { feature } from "topojson-client";
import land110 from "world-atlas/land-110m.json";
import { CATS, type GeoEvent } from "@/lib/eonet";

const R = 1;
const COL = { cyan: "#00F2FE", red: "#FF3B5C", amber: "#FFB020", blue: "#4D9BFF", green: "#2EE59D", dead: "#3A4A55" };

function toVec(lat: number, lon: number, r = R) {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}

function useLandTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 1024;
    const g = c.getContext("2d")!;
    const proj = geoEquirectangular().scale(2048 / (2 * Math.PI)).translate([1024, 512]);
    const path = geoPath(proj, g);
    g.fillStyle = "#04121c"; g.fillRect(0, 0, 2048, 1024);
    g.beginPath(); path(geoGraticule10()); g.strokeStyle = "rgba(0,242,254,0.10)"; g.lineWidth = 1.2; g.stroke();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const land = feature(land110 as any, (land110 as any).objects.land);
    g.beginPath(); path(land as never); g.fillStyle = "rgba(6,182,212,0.32)"; g.fill();
    g.strokeStyle = "rgba(0,242,254,0.75)"; g.lineWidth = 1.6; g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
}

function EventMarker({ e, selected, onPick }: { e: GeoEvent; selected: boolean; onPick: (id: string) => void }) {
  const p = useMemo(() => toVec(e.lat, e.lon, R * 1.004), [e]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().normalize()), [p]);
  const ring = useRef<THREE.Mesh>(null);
  const off = useMemo(() => Math.random(), []);
  const color = CATS[e.cat].color;
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const k = (clock.elapsedTime * 0.6 + off) % 1, s = 1 + k * (selected ? 4 : 2);
    ring.current.scale.setScalar(s);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 1 - k;
  });
  return (
    <group position={p} quaternion={quat} onClick={(ev) => { ev.stopPropagation(); onPick(e.id); }}>
      <mesh><sphereGeometry args={[selected ? 0.022 : 0.012, 10, 10]} /><meshBasicMaterial color={selected ? "#ffffff" : color} toneMapped={false} /></mesh>
      <mesh ref={ring}><ringGeometry args={[0.018, 0.024, 24]} /><meshBasicMaterial color={color} transparent side={THREE.DoubleSide} toneMapped={false} /></mesh>
      {selected && (
        <Html center={false} style={{ pointerEvents: "none", transform: "translate(0.8rem,-1.6rem)" }} zIndexRange={[5, 0]}>
          <span className="whitespace-nowrap rounded border bg-background/80 px-2 py-0.5 font-mono text-[0.6875rem]" style={{ color }}>{e.title}</span>
        </Html>
      )}
    </group>
  );
}

function Track({ e }: { e: GeoEvent }) {
  const geo = useMemo(() => {
    const pts = e.track.map(([la, lo]) => toVec(la, lo, R * 1.003));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 4), 0.003, 5, false);
  }, [e]);
  return <mesh geometry={geo}><meshBasicMaterial color={CATS[e.cat].color} transparent opacity={0.7} toneMapped={false} /></mesh>;
}

function Scene({ events, selected, onPick, onReady }: { events: GeoEvent[]; selected: string | null; onPick: (id: string) => void; onReady: () => void }) {
  const tex = useLandTexture();
  const orbit = useRef<THREE.Group>(null);
  const first = useRef(false);
  useFrame((_, d) => {
    if (orbit.current) orbit.current.rotation.z += Math.min(d, 0.05) * 0.15;
    if (!first.current) { first.current = true; onReady(); }
  });
  const accent = COL.cyan;
  return (
    <>
      <mesh><sphereGeometry args={[R, 96, 96]} /><meshBasicMaterial map={tex} /></mesh>
      <mesh scale={1.06}><sphereGeometry args={[R, 64, 64]} /><meshBasicMaterial color={accent} transparent opacity={0.06} side={THREE.BackSide} /></mesh>
      <mesh scale={1.01}><sphereGeometry args={[R, 32, 16]} /><meshBasicMaterial color={accent} wireframe transparent opacity={0.05} /></mesh>
      <group ref={orbit} rotation={[Math.PI / 2.3, 0.35, 0]}>
        <mesh><torusGeometry args={[1.32, 0.003, 8, 160]} /><meshBasicMaterial color={accent} transparent opacity={0.55} /></mesh>
        <mesh position={[1.32, 0, 0]}><sphereGeometry args={[0.02, 8, 8]} /><meshBasicMaterial color={accent} /></mesh>
      </group>
      {events.filter((e) => e.track.length > 1).map((e) => <Track key={"t" + e.id} e={e} />)}
      {events.map((e) => <EventMarker key={e.id} e={e} selected={e.id === selected} onPick={onPick} />)}
    </>
  );
}

export default function Globe({ events, selected, onPick }: { events: GeoEvent[]; selected: string | null; onPick: (id: string) => void }) {
  const [ready, setReady] = useState(false);
  const [grab, setGrab] = useState(false);
  return (
    <div className="absolute inset-0" data-scene-ready={ready ? "" : undefined} style={{ cursor: grab ? "grabbing" : "grab" }}
      onPointerDown={() => setGrab(true)} onPointerUp={() => setGrab(false)} onPointerLeave={() => setGrab(false)}>
      <Canvas camera={{ position: [2.6, 0.4, 3.6], fov: 38 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
        <Scene events={events} selected={selected} onPick={onPick} onReady={() => setReady(true)} />
        <OrbitControls enablePan={false} minDistance={2} maxDistance={7} autoRotate={!selected} autoRotateSpeed={0.5} enableDamping />
      </Canvas>
    </div>
  );
}
