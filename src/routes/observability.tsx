import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useEffect, useState, Suspense } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Radar,
  Radio,
  Satellite,
  Users,
  Archive,
  FileText,
  Loader2,
  AlertOctagon,
  Activity,
} from "lucide-react";
import { getObservabilityData } from "@/lib/aegis.functions";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const obsQuery = queryOptions({
  queryKey: ["aegis", "observability"],
  queryFn: () => getObservabilityData(),
  staleTime: 30_000,
});

export const Route = createFileRoute("/observability")({
  head: () => ({
    meta: [
      { title: "Global Uplink & Ingestion Health · Project AEGIS" },
      {
        name: "description",
        content:
          "Data Engineering pipeline dashboard for the alien_contact schema: signals ingestion rate, sightings latency, field-agent uplinks, ETL volumes, and vault capacity.",
      },
      { property: "og:title", content: "Global Uplink & Ingestion Health · AEGIS" },
      {
        property: "og:description",
        content:
          "Pipeline health and Unity Catalog ingestion telemetry for the AEGIS alien_contact database.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(obsQuery),
  component: ObsPage,
  errorComponent: ({ error }) => <Err msg={error.message} />,
  notFoundComponent: () => <Err msg="Resource not found." />,
});

function Err({ msg }: { msg: string }) {
  const router = useRouter();
  return (
    <div className="p-8">
      <Card className="glass-panel border-threat/40 p-6">
        <div className="flex items-center gap-3 text-threat">
          <AlertOctagon className="h-5 w-5" />
          <span className="text-sm tracking-wider">UPLINK OFFLINE</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{msg}</p>
        <button
          onClick={() => router.invalidate()}
          className="mt-4 rounded border border-toxic/40 bg-toxic/10 px-3 py-1.5 text-[11px] tracking-widest text-toxic hover:bg-toxic/20"
        >
          RETRY HANDSHAKE
        </button>
      </Card>
    </div>
  );
}

function ObsPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 03 // DATA ENGINEERING</p>
        <h1 className="text-2xl font-bold tracking-wider text-foreground">
          GLOBAL UPLINK &amp; INGESTION HEALTH
        </h1>
        <p className="mt-1 text-[11px] tracking-[0.2em] text-muted-foreground">
          schema · alien_contact · live pipeline telemetry from Unity Catalog
        </p>
      </div>
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-xs text-toxic-dim">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="tracking-[0.2em]">Streaming telemetry...</span>
          </div>
        }
      >
        <ObsContent />
      </Suspense>
    </div>
  );
}

function useStableArea(points: number) {
  return useState(() =>
    Array.from({ length: points }, (_, i) => {
      const base = 240 + Math.sin(i / 3) * 70;
      const reports = Math.max(20, Math.round(base + (Math.random() - 0.5) * 40));
      const statements = Math.max(15, Math.round(base * 0.7 + (Math.random() - 0.5) * 35));
      return {
        t: `${String(i).padStart(2, "0")}:00`,
        statements,
        reports,
      };
    }),
  )[0];
}

function ObsContent() {
  const { data } = useSuspenseQuery(obsQuery);
  const series = useStableArea(24);
  const [signalsPerHour, setSignalsPerHour] = useState(() =>
    Math.max(12, Math.round(data.signalsRows / 6)),
  );
  const [latencyMs, setLatencyMs] = useState(12);

  useEffect(() => {
    const id = setInterval(() => {
      setSignalsPerHour((v) => Math.max(8, v + Math.round((Math.random() - 0.5) * 6)));
      setLatencyMs(10 + Math.round(Math.random() * 6));
    }, 2500);
    return () => clearInterval(id);
  }, []);

  const vaultPct = Math.min(100, Math.round((data.artifactsCount / data.vaultCapacity) * 100));

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {/* KPI 1 */}
      <Kpi
        icon={<Satellite className="h-4 w-4" />}
        title="DEEP SPACE ARRAY STATUS"
        sub="signals table · ingestion rate"
        value={`${signalsPerHour}`}
        unit="signals/hr"
        meta={`${data.signalsRows.toLocaleString()} total intercepts on record`}
        tone="toxic"
        pct={Math.min(100, signalsPerHour * 2)}
      />
      {/* KPI 2 */}
      <Kpi
        icon={<Radar className="h-4 w-4" />}
        title="GLOBAL RADAR LATENCY"
        sub="sightings table · intake pipeline"
        value={`${latencyMs}`}
        unit="ms avg"
        meta={`p95 within SLO · ${data.sightingsRows.toLocaleString()} sightings ingested`}
        tone="toxic"
        pct={Math.min(100, latencyMs * 5)}
      />
      {/* KPI 3 */}
      <Kpi
        icon={<Users className="h-4 w-4" />}
        title="FIELD AGENT UPLINK"
        sub="agents table · active transmitters"
        value={`${data.agentsCount}`}
        unit="online"
        meta="encrypted relay · burst channel nominal"
        tone="toxic"
        pct={86}
      />

      {/* Unstructured ETL chart */}
      <Card className="glass-panel p-0 xl:col-span-2">
        <header className="flex items-center gap-3 border-b border-toxic/20 px-4 py-3">
          <FileText className="h-4 w-4 text-toxic" />
          <h2 className="text-sm tracking-widest text-foreground">
            UNSTRUCTURED DOCUMENT PROCESSING · 24H
          </h2>
          <span className="ml-auto text-[10px] tracking-widest text-toxic-dim">
            field_reports · witness_statements → unity_catalog.alien_contact
          </span>
        </header>
        <div className="h-[280px] p-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="reportsG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--toxic)" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="var(--toxic)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="statementsG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--warn)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--warn)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--grid)" strokeDasharray="2 4" />
              <XAxis
                dataKey="t"
                stroke="var(--toxic-dim)"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                stroke="var(--toxic-dim)"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid color-mix(in oklch, var(--toxic) 30%, transparent)",
                  borderRadius: 6,
                  fontSize: 11,
                }}
                labelStyle={{ color: "var(--toxic)" }}
              />
              <Area
                type="monotone"
                dataKey="reports"
                name="field_reports parsed"
                stroke="var(--toxic)"
                strokeWidth={2}
                fill="url(#reportsG)"
              />
              <Area
                type="monotone"
                dataKey="statements"
                name="witness_statements parsed"
                stroke="var(--warn)"
                strokeWidth={2}
                fill="url(#statementsG)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <footer className="flex items-center gap-6 border-t border-toxic/20 px-4 py-2 text-[10px] tracking-widest text-toxic-dim">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-sm bg-toxic" />
            field_reports · {data.reportsRows.toLocaleString()} rows
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-sm bg-warn" />
            witness_statements · {data.witnessRows.toLocaleString()} rows
          </span>
        </footer>
      </Card>

      {/* Vault Capacity */}
      <Card className="glass-panel p-0">
        <header className="flex items-center gap-3 border-b border-toxic/20 px-4 py-3">
          <Archive className="h-4 w-4 text-warn" />
          <h2 className="text-sm tracking-widest text-foreground">CONTAINMENT VAULT</h2>
          <span className="ml-auto text-[10px] tracking-widest text-warn">NEAR CAPACITY</span>
        </header>
        <div className="space-y-5 p-5">
          <VaultRing pct={vaultPct} count={data.artifactsCount} capacity={data.vaultCapacity} />
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] tracking-widest">
              <span className="text-muted-foreground">artifacts table · physical registry</span>
              <span className="font-mono text-warn">
                {data.artifactsCount} / {data.vaultCapacity}
              </span>
            </div>
            <Progress
              value={vaultPct}
              className="h-2 bg-warn/10 [&>div]:bg-warn"
            />
            <p className="text-[10px] tracking-[0.2em] text-warn/80">
              ⚠ archive expansion requisition recommended
            </p>
          </div>
        </div>
      </Card>

      {/* Heartbeat / gateway */}
      <Card className="glass-panel p-0 xl:col-span-3">
        <div className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            <span className="relative inline-flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-toxic opacity-70" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-toxic" />
            </span>
            <Radio className="h-4 w-4 text-toxic" />
            <p className="font-mono text-xs tracking-[0.25em] text-toxic">
              DATABRICKS UNITY CATALOG: SECURE CONNECTION ESTABLISHED
            </p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-[10px] tracking-widest text-toxic-dim">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3 w-3" />
              heartbeat · {data.gatewayTs.slice(11, 19)} UTC
            </span>
            <span>warehouse · 2X-Large · Photon</span>
            <span>metastore · psa-default-nvirginia</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Kpi({
  icon,
  title,
  sub,
  value,
  unit,
  meta,
  tone,
  pct,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  value: string;
  unit: string;
  meta: string;
  tone: "toxic" | "warn";
  pct: number;
}) {
  const toneCls = tone === "warn" ? "text-warn" : "text-toxic";
  const barCls = tone === "warn" ? "bg-warn/10 [&>div]:bg-warn" : "bg-toxic/10 [&>div]:bg-toxic";
  return (
    <Card className="glass-panel p-0">
      <header className="flex items-center gap-2 border-b border-toxic/20 px-4 py-3">
        <span className={toneCls}>{icon}</span>
        <h2 className="text-[11px] tracking-[0.25em] text-foreground">{title}</h2>
      </header>
      <div className="space-y-3 p-5">
        <p className="text-[10px] tracking-[0.25em] text-toxic-dim">{sub}</p>
        <div className="flex items-baseline gap-2">
          <span className={`font-mono text-4xl font-bold ${toneCls}`}>{value}</span>
          <span className="text-[10px] tracking-[0.3em] text-muted-foreground">{unit}</span>
        </div>
        <Progress value={pct} className={`h-1 ${barCls}`} />
        <p className="text-[10px] tracking-widest text-toxic-dim">{meta}</p>
      </div>
    </Card>
  );
}

function VaultRing({ pct, count, capacity }: { pct: number; count: number; capacity: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="flex items-center justify-center">
      <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="color-mix(in oklch, var(--warn) 15%, transparent)"
          strokeWidth="10"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="var(--warn)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ filter: "drop-shadow(0 0 6px var(--warn))" }}
        />
        <g transform="rotate(90 70 70)">
          <text
            x="70"
            y="68"
            textAnchor="middle"
            className="fill-warn font-mono text-2xl font-bold"
          >
            {pct}%
          </text>
          <text
            x="70"
            y="86"
            textAnchor="middle"
            className="fill-muted-foreground text-[9px] tracking-[0.25em]"
          >
            {count}/{capacity}
          </text>
        </g>
      </svg>
    </div>
  );
}
