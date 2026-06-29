import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense, useSyncExternalStore } from "react";
import { localSightings, serverSnapshot } from "@/lib/local-sightings";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  AlertOctagon,
  Flame,
  Users,
  Sparkles,
  CheckCircle2,
  Circle,
  Loader2,
} from "lucide-react";
import { getThreatMapData } from "@/lib/aegis.functions";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const threatQuery = queryOptions({
  queryKey: ["aegis", "threat-map"],
  queryFn: () => getThreatMapData(),
  staleTime: 30_000,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Global Threat Map · Project AEGIS" },
      {
        name: "description",
        content:
          "Real-time executive view of unresolved encounters, sighting feed, and species-level threat analytics from the alien_contact lakehouse.",
      },
      { property: "og:title", content: "Global Threat Map · AEGIS" },
      {
        property: "og:description",
        content: "Executive intelligence dashboard for the AEGIS program.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(threatQuery),
  component: ThreatMapPage,
  errorComponent: ({ error }) => <PageError msg={error.message} />,
  notFoundComponent: () => <PageError msg="Resource not found." />,
});

function PageError({ msg }: { msg: string }) {
  const router = useRouter();
  return (
    <div className="p-8">
      <Card className="glass-panel border-threat/40 p-6">
        <div className="flex items-center gap-3 text-threat">
          <AlertOctagon className="h-5 w-5" />
          <span className="text-sm tracking-wider">UPLINK INTERRUPTED</span>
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

function LoadingShell({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs text-toxic-dim">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
      <span className="tracking-[0.2em]">{label}</span>
    </div>
  );
}

function ThreatMapPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 01 // EXECUTIVE</p>
          <h1 className="text-2xl font-bold tracking-wider text-foreground">
            GLOBAL THREAT MAP
          </h1>
        </div>
        <span className="text-[10px] tracking-[0.2em] text-muted-foreground">
          LIVE · DATABRICKS · alien_contact
        </span>
      </div>

      <Suspense fallback={<LoadingShell label="Establishing secure connection to Databricks..." />}>
        <ThreatContent />
      </Suspense>
    </div>
  );
}

function ThreatContent() {
  const { data } = useSuspenseQuery(threatQuery);
  const pending = useSyncExternalStore(
    localSightings.subscribe,
    localSightings.get,
    serverSnapshot,
  );
  const feed = [...pending, ...data.sightings];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={<AlertOctagon className="h-4 w-4" />}
          label="Unresolved Encounters"
          value={data.kpis.unresolved.toLocaleString()}
          tone="threat"
          sub="Inconclusive classification"
        />
        <Kpi
          icon={<Flame className="h-4 w-4" />}
          label="Max Threat Level"
          value={`${data.kpis.maxThreat}`}
          tone="warn"
          sub="Across all star systems"
        />
        <Kpi
          icon={<Users className="h-4 w-4" />}
          label="Active Field Agents"
          value={data.kpis.activeAgents.toLocaleString()}
          tone="toxic"
          sub="Division: Field Ops"
        />
        <Kpi
          icon={<Sparkles className="h-4 w-4" />}
          label="High-Credibility Witnesses"
          value={data.kpis.highCredibility.toLocaleString()}
          tone="toxic"
          sub="Credibility > 8 / 10"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="glass-panel relative overflow-hidden p-0">
          <header className="flex items-center justify-between border-b border-toxic/20 px-4 py-3">
            <div>
              <p className="text-[10px] tracking-[0.3em] text-toxic-dim">PANEL A</p>
              <h2 className="text-sm font-semibold tracking-wider text-foreground">
                SIGHTINGS · LIVE FEED
              </h2>
            </div>
            <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
          </header>
          <div className="scanline relative h-[520px] overflow-y-auto">
            <table className="w-full text-[11px]">
              <thead className="sticky top-0 bg-card/95 text-[10px] uppercase tracking-widest text-toxic-dim backdrop-blur">
                <tr>
                  <th className="px-3 py-2 text-left">Date</th>
                  <th className="px-3 py-2 text-left">Location</th>
                  <th className="px-3 py-2 text-left">Craft</th>
                  <th className="px-3 py-2 text-right">Cred.</th>
                  <th className="px-3 py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {feed.map((s) => {
                  const isLocal = "local" in s && s.local;
                  return (
                    <tr
                      key={s.sighting_id}
                      className={`border-t border-border/40 transition-colors ${
                        isLocal
                          ? "bg-toxic/10 text-foreground hover:bg-toxic/20"
                          : s.confirmed
                          ? "bg-threat/10 text-foreground hover:bg-threat/20"
                          : "hover:bg-accent/40"
                      }`}
                    >
                      <td className="px-3 py-1.5 text-toxic-dim">{s.sighting_date}</td>
                      <td className="px-3 py-1.5">{s.location}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{s.craft_type}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {s.credibility_score.toFixed(2)}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {isLocal ? (
                          <span className="inline-flex items-center gap-1 text-toxic">
                            <Circle className="h-3 w-3 animate-pulse" /> INGESTED
                          </span>
                        ) : s.confirmed ? (
                          <span className="inline-flex items-center gap-1 text-threat">
                            <CheckCircle2 className="h-3 w-3" /> CONFIRMED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-toxic-dim">
                            <Circle className="h-3 w-3" /> UNVERIFIED
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>



        <Card className="glass-panel p-0">
          <header className="flex items-center justify-between border-b border-toxic/20 px-4 py-3">
            <div>
              <p className="text-[10px] tracking-[0.3em] text-toxic-dim">PANEL B</p>
              <h2 className="text-sm font-semibold tracking-wider text-foreground">
                SPECIES ENCOUNTER ANALYTICS
              </h2>
            </div>
            <Legend />
          </header>
          <div className="h-[520px] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.speciesChart} margin={{ top: 10, right: 10, left: -10, bottom: 60 }}>
                <CartesianGrid stroke="var(--grid)" strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="species"
                  stroke="var(--toxic-dim)"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  stroke="var(--toxic-dim)"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
                  cursor={{ fill: "color-mix(in oklch, var(--toxic) 8%, transparent)" }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid color-mix(in oklch, var(--toxic) 30%, transparent)",
                    borderRadius: 6,
                    fontSize: 11,
                  }}
                  labelStyle={{ color: "var(--toxic)" }}
                />
                <Bar dataKey="encounters" radius={[3, 3, 0, 0]}>
                  {data.speciesChart.map((row, i) => (
                    <Cell key={i} fill={hostilityColor(row.hostility)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}

function hostilityColor(h: string): string {
  switch (h) {
    case "Hostile":
      return "var(--threat)";
    case "Neutral":
      return "var(--warn)";
    case "Peaceful":
      return "var(--toxic)";
    default:
      return "var(--toxic-dim)";
  }
}

function Legend() {
  const items: Array<[string, string]> = [
    ["Hostile", "var(--threat)"],
    ["Neutral", "var(--warn)"],
    ["Peaceful", "var(--toxic)"],
    ["Unknown", "var(--toxic-dim)"],
  ];
  return (
    <div className="flex gap-3 text-[10px] tracking-widest text-muted-foreground">
      {items.map(([l, c]) => (
        <span key={l} className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: c }} />
          {l.toUpperCase()}
        </span>
      ))}
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  tone: "toxic" | "warn" | "threat";
}) {
  const toneCls =
    tone === "threat"
      ? "text-threat border-threat/40"
      : tone === "warn"
      ? "text-warn border-warn/40"
      : "text-toxic border-toxic/40";
  return (
    <Card className="glass-panel relative overflow-hidden p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] tracking-[0.25em] text-muted-foreground">{label}</span>
        <Badge variant="outline" className={`gap-1 ${toneCls}`}>
          {icon}
        </Badge>
      </div>
      <div className={`mt-3 font-mono text-4xl font-bold ${toneCls.split(" ")[0]}`}>{value}</div>
      <div className="mt-1 text-[10px] tracking-widest text-toxic-dim">{sub}</div>
    </Card>
  );
}
