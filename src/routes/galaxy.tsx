import { createFileRoute } from "@tanstack/react-router";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars, Html, Line, Ring } from "@react-three/drei";
import * as THREE from "three";
import { useQuery, useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Crosshair, X, ShieldAlert, Orbit, Sparkles, Home } from "lucide-react";
import { getGalaxyMap, getSystemSpecies } from "@/lib/aegis.functions";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";

const galaxyOpts = queryOptions({
  queryKey: ["galaxy-map"],
  queryFn: () => getGalaxyMap(),
});

export const Route = createFileRoute("/galaxy")({
  head: () => ({
    meta: [
      { title: "Galaxy Map · Project AEGIS" },
      {
        name: "description",
        content:
          "Nested 3D scale: animated Solar System at the center with cataloged alien star systems mapped radially outward in deep space.",
      },
      { property: "og:title", content: "AEGIS · Stellar Cartography" },
      {
        property: "og:description",
        content: "WebGL Solar System with alien star systems plotted radially outward.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(galaxyOpts),
  component: GalaxyMap,
  errorComponent: ({ error }) => (
    <div className="p-6 text-sm text-threat">CARTOGRAPHY UPLINK FAULT — {error.message}</div>
  ),
});

type System = Awaited<ReturnType<typeof getGalaxyMap>>[number];
type Tier = "high" | "med" | "low";

function threatTier(level: number): Tier {
  if (level >= 7) return "high";
  if (level >= 4) return "med";
  return "low";
}

const TIER_COLOR: Record<Tier, string> = {
  high: "#ff3355",
  med: "#ffae3c",
  low: "#48ffb0",
};

const PLANETS = [
  { name: "Mercury", r: 4, size: 0.3, color: "#a8a29e", speed: 1.6 },
  { name: "Venus", r: 6, size: 0.5, color: "#fde68a", speed: 1.2 },
  { name: "Earth", r: 9, size: 0.55, color: "#3b82f6", speed: 1.0, emissive: "#1e40af" },
  { name: "Mars", r: 12, size: 0.42, color: "#ef4444", speed: 0.82 },
  { name: "Jupiter", r: 18, size: 1.45, color: "#f59e0b", speed: 0.45 },
  { name: "Saturn", r: 24, size: 1.2, color: "#fbbf24", speed: 0.33, ring: true },
  { name: "Uranus", r: 30, size: 0.9, color: "#67e8f9", speed: 0.23 },
  { name: "Neptune", r: 36, size: 0.85, color: "#6366f1", speed: 0.18 },
] as const;

const INNER_BUFFER = 100; // alien systems start outside Pluto's orbit
const OUTER_SPAN = 220;

function seededAngles(seed: number): { theta: number; phi: number } {
  const s1 = Math.sin(seed * 12.9898) * 43758.5453;
  const s2 = Math.sin(seed * 78.233) * 24634.6345;
  const u = s1 - Math.floor(s1);
  const v = s2 - Math.floor(s2);
  return { theta: u * Math.PI * 2, phi: Math.acos(2 * v - 1) };
}

function GalaxyMap() {
  const { data: systems } = useSuspenseQuery(galaxyOpts);

  const maxDist = useMemo(
    () => Math.max(100, ...systems.map((s) => Number(s.distance_ly || 0))),
    [systems],
  );
  const maxPlanets = useMemo(
    () => Math.max(1, ...systems.map((s) => Number(s.num_planets || 1))),
    [systems],
  );

  const [scan, setScan] = useState<number>(Math.ceil(maxDist));
  const [highOnly, setHighOnly] = useState(false);
  const [selected, setSelected] = useState<System | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);

  const placed = useMemo(() => {
    return systems.map((s) => {
      const d = Number(s.distance_ly || 0);
      const { theta, phi } = seededAngles(s.system_id + 1);
      // Map distance_ly into scene units, offset outside the Solar System
      const r = INNER_BUFFER + (d / maxDist) * OUTER_SPAN;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);
      const tier = threatTier(Number(s.threat_level || 0));
      const np = Number(s.num_planets || 1);
      const size = 1.0 + (np / maxPlanets) * 3.2;
      return { s, x, y, z, tier, size };
    });
  }, [systems, maxDist, maxPlanets]);

  const visible = useMemo(
    () => placed.filter((p) => Number(p.s.distance_ly || 0) <= scan),
    [placed, scan],
  );

  return (
    <div className="flex h-[calc(100vh-3.5rem)] w-full">
      <div className="relative flex-1 overflow-hidden" style={{ background: "#020617" }}>
        <Canvas
          camera={{ position: [0, 18, 55], fov: 55, near: 0.1, far: 3000 }}
          dpr={[1, 2]}
        >
          <color attach="background" args={["#020617"]} />
          <fog attach="fog" args={["#020617", 220, 600]} />
          <ambientLight intensity={0.18} />
          <pointLight position={[0, 0, 0]} intensity={3} color="#fbbf24" distance={400} />
          <Suspense fallback={null}>
            <Stars
              radius={500}
              depth={120}
              count={6000}
              factor={4}
              saturation={0}
              fade
              speed={0.4}
            />
            {/* Inner Solar System — Sun + planets in orbital motion */}
            <SolarSystem />

            {/* Alien systems rotate slowly around the Sol origin */}
            <SceneGroup paused={!!selected}>
              {visible.map((p) => (
                <StarNode
                  key={p.s.system_id}
                  position={[p.x, p.y, p.z]}
                  size={p.size}
                  tier={p.tier}
                  dim={highOnly && p.tier !== "high"}
                  selected={selected?.system_id === p.s.system_id}
                  onClick={() => setSelected(p.s)}
                  label={p.s.name}
                />
              ))}
              {/* Targeting line: Sol → selected system (lives inside the rotating group) */}
              {selected &&
                (() => {
                  const sel = visible.find((p) => p.s.system_id === selected.system_id);
                  if (!sel) return null;
                  return (
                    <Line
                      points={[
                        [0, 0, 0],
                        [sel.x, sel.y, sel.z],
                      ]}
                      color={TIER_COLOR[sel.tier]}
                      lineWidth={1.5}
                      dashed
                      dashSize={2}
                      gapSize={1.4}
                      transparent
                      opacity={0.9}
                    />
                  );
                })()}
            </SceneGroup>

            <CameraRig recenterKey={recenterKey} />
          </Suspense>
          <OrbitControls
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={0.7}
            panSpeed={0.7}
            zoomSpeed={0.9}
            makeDefault
          />
        </Canvas>

        {/* Glassmorphism control overlay */}
        <div className="glass-panel pointer-events-auto absolute left-4 top-4 w-[360px] rounded-md border border-toxic/40 bg-background/60 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Orbit className="h-4 w-4 text-toxic" />
            <div>
              <div className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE</div>
              <div className="text-sm font-bold tracking-widest text-toxic">
                STELLAR CARTOGRAPHY · 3D
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-[10px] tracking-[0.25em] text-toxic-dim">
              <span>SCAN RANGE</span>
              <span className="text-toxic">0 – {scan} LY</span>
            </div>
            <Slider
              value={[scan]}
              min={50}
              max={Math.ceil(maxDist)}
              step={10}
              onValueChange={(v) => setScan(v[0])}
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHighOnly((v) => !v)}
              className={
                highOnly
                  ? "border-threat/60 bg-threat/15 text-threat hover:bg-threat/25"
                  : "border-toxic/40 text-toxic hover:bg-toxic/10"
              }
            >
              <ShieldAlert className="mr-2 h-3.5 w-3.5" />
              {highOnly ? "HI THREAT ISOLATED" : "HI THREAT ALL"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRecenterKey((k) => k + 1)}
              className="border-amber-400/50 text-amber-300 hover:bg-amber-400/10"
            >
              <Home className="mr-2 h-3.5 w-3.5" />
              RECENTER ON EARTH
            </Button>
          </div>

          <div className="mt-3 flex items-center justify-end gap-3 text-[9px] tracking-[0.25em] text-muted-foreground">
            <Legend color={TIER_COLOR.low} label="LOW" />
            <Legend color={TIER_COLOR.med} label="MED" />
            <Legend color={TIER_COLOR.high} label="HI" />
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-4 text-[10px] tracking-[0.25em] text-toxic-dim">
          {visible.length} / {systems.length} ALIEN SYSTEMS · LMB ROTATE · RMB PAN · WHEEL ZOOM
        </div>
      </div>

      {selected && <IntelPanel system={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function CameraRig({ recenterKey }: { recenterKey: number }) {
  const { camera, controls } = useThree() as unknown as {
    camera: THREE.PerspectiveCamera;
    controls: { target: THREE.Vector3; update: () => void } | null;
  };
  useEffect(() => {
    if (!camera) return;
    camera.position.set(0, 18, 55);
    camera.lookAt(0, 0, 0);
    if (controls && "target" in controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [recenterKey, camera, controls]);
  return null;
}

function SolarSystem() {
  return (
    <group>
      <Sun />
      {PLANETS.map((p) => (
        <Planet key={p.name} {...p} />
      ))}
    </group>
  );
}

function Sun() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 3 + Math.sin(state.clock.elapsedTime * 1.4) * 0.5;
    ref.current.rotation.y += 0.002;
  });
  return (
    <group>
      <mesh ref={ref}>
        <sphereGeometry args={[2.2, 48, 48]} />
        <meshStandardMaterial
          color="#fde68a"
          emissive="#f59e0b"
          emissiveIntensity={3}
          roughness={0.3}
          metalness={0.05}
        />
      </mesh>
      {/* corona */}
      <mesh>
        <sphereGeometry args={[3.4, 24, 24]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <Html position={[0, 3.8, 0]} center distanceFactor={50} style={{ pointerEvents: "none" }}>
        <div className="whitespace-nowrap rounded border border-amber-300/60 bg-background/90 px-2 py-0.5 text-[10px] font-semibold tracking-[0.25em] text-amber-300">
          ☉ SOL · EARTH SYSTEM
        </div>
      </Html>
    </group>
  );
}

function Planet({
  name,
  r,
  size,
  color,
  speed,
  ring,
  emissive,
}: {
  name: string;
  r: number;
  size: number;
  color: string;
  speed: number;
  ring?: boolean;
  emissive?: string;
}) {
  const orbitRef = useRef<THREE.Group>(null);
  const initialAngle = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame((state) => {
    if (!orbitRef.current) return;
    const t = state.clock.elapsedTime;
    orbitRef.current.rotation.y = initialAngle + t * speed * 0.12;
  });
  return (
    <group>
      {/* orbit ring */}
      <Ring args={[r - 0.04, r + 0.04, 96]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial
          color="#48ffb0"
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </Ring>
      <group ref={orbitRef}>
        <group position={[r, 0, 0]}>
          <mesh>
            <sphereGeometry args={[size, 24, 24]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive ?? color}
              emissiveIntensity={emissive ? 0.6 : 0.18}
              roughness={0.6}
              metalness={0.1}
            />
          </mesh>
          {ring && (
            <Ring args={[size * 1.4, size * 2.1, 64]} rotation={[-Math.PI / 2.4, 0, 0]}>
              <meshBasicMaterial
                color="#fcd34d"
                transparent
                opacity={0.6}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </Ring>
          )}
          {name === "Earth" && (
            <Html
              position={[0, size + 0.6, 0]}
              center
              distanceFactor={50}
              style={{ pointerEvents: "none" }}
            >
              <div className="whitespace-nowrap rounded border border-blue-400/60 bg-background/90 px-1.5 py-0.5 text-[9px] tracking-[0.2em] text-blue-300">
                ⊕ EARTH
              </div>
            </Html>
          )}
        </group>
      </group>
    </group>
  );
}

function SceneGroup({
  paused,
  children,
}: {
  paused: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ref.current || paused) return;
    ref.current.rotation.y += delta * 0.015;
  });
  return <group ref={ref}>{children}</group>;
}

function StarNode({
  position,
  size,
  tier,
  dim,
  selected,
  onClick,
  label,
}: {
  position: [number, number, number];
  size: number;
  tier: Tier;
  dim: boolean;
  selected: boolean;
  onClick: () => void;
  label: string;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const color = TIER_COLOR[tier];

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (meshRef.current) {
      const targetScale = selected ? 1.6 : hover ? 1.25 : 1;
      meshRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.15,
      );
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      if (tier === "high") {
        mat.emissiveIntensity = 1.4 + Math.sin(t * 3) * 0.6;
      }
    }
    if (haloRef.current) {
      const pulse = 1 + (tier === "high" ? Math.sin(t * 3) * 0.15 : 0);
      haloRef.current.scale.setScalar(pulse * (selected ? 1.3 : 1));
    }
  });

  const baseEmissive = tier === "high" ? 1.6 : tier === "med" ? 1.1 : 0.9;
  const opacity = dim ? 0.15 : 1;

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[size, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={baseEmissive}
          transparent
          opacity={opacity}
          roughness={0.4}
          metalness={0.1}
        />
      </mesh>
      <mesh ref={haloRef}>
        <sphereGeometry args={[size * 1.7, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={dim ? 0.04 : 0.12}
          depthWrite={false}
        />
      </mesh>
      {selected && (
        <mesh>
          <ringGeometry args={[size * 2.1, size * 2.3, 48]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      )}
      {(hover || selected) && !dim && (
        <Html
          position={[0, size * 2 + 0.6, 0]}
          center
          distanceFactor={60}
          style={{ pointerEvents: "none" }}
        >
          <div
            className="whitespace-nowrap rounded border border-toxic/50 bg-background/90 px-2 py-0.5 text-[10px] tracking-[0.2em]"
            style={{ color }}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function IntelPanel({ system, onClose }: { system: System; onClose: () => void }) {
  const { data: species, isLoading } = useQuery({
    queryKey: ["system-species", system.system_id],
    queryFn: () => getSystemSpecies({ data: { systemId: system.system_id } }),
  });
  const tier = threatTier(Number(system.threat_level || 0));
  const color = TIER_COLOR[tier];

  return (
    <aside className="glass-panel flex w-[360px] flex-col overflow-hidden border-l border-toxic/30">
      <div className="flex items-center justify-between border-b border-toxic/30 bg-toxic/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-toxic" />
          <span className="text-[10px] tracking-[0.3em] text-toxic">DEEP SPACE INTEL</span>
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-toxic-dim hover:bg-toxic/10 hover:text-toxic"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="overflow-y-auto px-4 py-4">
        <div className="text-[10px] tracking-[0.3em] text-toxic-dim">DESIGNATION</div>
        <h2 className="text-2xl font-bold tracking-wider text-foreground">{system.name}</h2>
        <div className="mt-1 text-xs tracking-[0.25em] text-toxic-dim">
          {system.constellation}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Metric label="DIST" value={`${system.distance_ly}`} unit="LY" />
          <Metric label="PLANETS" value={`${system.num_planets}`} />
          <Metric label="THREAT" value={`${system.threat_level}`} unit="/10" color={color} />
        </div>

        <div
          className="mt-5 rounded border px-3 py-2 text-[11px]"
          style={{ borderColor: color, color }}
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="tracking-[0.25em]">SECTOR CLASS · {tier.toUpperCase()}</span>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.3em] text-toxic-dim">
            <Sparkles className="h-3 w-3" />
            RESIDENT SPECIES
          </div>
          <div className="mt-2 space-y-1.5">
            {isLoading && (
              <div className="text-[10px] tracking-[0.25em] text-toxic-dim">QUERYING…</div>
            )}
            {!isLoading && species && species.length === 0 && (
              <div className="text-[10px] tracking-[0.25em] text-muted-foreground">
                NO SPECIES ON FILE
              </div>
            )}
            {species?.map((sp) => (
              <div
                key={sp.species_id}
                className="flex items-center justify-between rounded border border-toxic/15 bg-card/50 px-2.5 py-1.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-foreground">{sp.name}</div>
                  <div className="text-[10px] tracking-[0.2em] text-toxic-dim">
                    {sp.biology_type} · TECH {sp.tech_level}
                  </div>
                </div>
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] tracking-[0.2em]"
                  style={{
                    background:
                      sp.hostility === "Hostile"
                        ? "color-mix(in oklch, var(--threat) 18%, transparent)"
                        : sp.hostility === "Neutral"
                          ? "color-mix(in oklch, var(--warn) 18%, transparent)"
                          : "color-mix(in oklch, var(--toxic) 18%, transparent)",
                    color:
                      sp.hostility === "Hostile"
                        ? "var(--threat)"
                        : sp.hostility === "Neutral"
                          ? "var(--warn)"
                          : "var(--toxic)",
                  }}
                >
                  {sp.hostility}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

function Metric({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
}) {
  return (
    <div className="rounded border border-toxic/20 bg-card/40 px-2 py-2">
      <div className="text-[9px] tracking-[0.25em] text-toxic-dim">{label}</div>
      <div className="text-lg font-bold" style={{ color: color ?? "var(--foreground)" }}>
        {value}
        {unit && <span className="ml-0.5 text-[10px] text-toxic-dim">{unit}</span>}
      </div>
    </div>
  );
}
