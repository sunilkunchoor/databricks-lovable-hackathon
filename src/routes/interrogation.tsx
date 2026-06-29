import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useEffect, useMemo, useState, Suspense } from "react";
import {
  Gavel,
  ShieldCheck,
  ShieldX,
  Activity,
  Flame,
  Loader2,
  AlertOctagon,
  User,
  MapPin,
  CalendarClock,
} from "lucide-react";
import { getInterrogationCases } from "@/lib/aegis.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const interrogationOpts = queryOptions({
  queryKey: ["aegis", "interrogation"],
  queryFn: () => getInterrogationCases(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/interrogation")({
  head: () => ({
    meta: [
      { title: "Interrogation Room · Project AEGIS" },
      {
        name: "description",
        content:
          "Truth or Hoax: classified detective drill. Read abductee witness statements, run a polygraph, and judge each case to build your detective streak.",
      },
      { property: "og:title", content: "Interrogation Room · AEGIS" },
      {
        property: "og:description",
        content: "Polygraph drills against live witness_statements from Unity Catalog.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(interrogationOpts),
  component: InterrogationPage,
  errorComponent: ({ error }) => <Err msg={error.message} />,
  notFoundComponent: () => <Err msg="No case files found." />,
});

function Err({ msg }: { msg: string }) {
  const router = useRouter();
  return (
    <div className="p-8">
      <Card className="glass-panel border-threat/40 p-6">
        <div className="flex items-center gap-3 text-threat">
          <AlertOctagon className="h-5 w-5" />
          <span className="text-sm tracking-wider">CASE FILES UNAVAILABLE</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{msg}</p>
        <button
          onClick={() => router.invalidate()}
          className="mt-4 rounded border border-toxic/40 bg-toxic/10 px-3 py-1.5 text-[11px] tracking-widest text-toxic hover:bg-toxic/20"
        >
          RELOAD DOCKET
        </button>
      </Card>
    </div>
  );
}

function InterrogationPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 06 // COUNTERINTEL</p>
          <h1 className="text-2xl font-bold tracking-wider text-foreground">
            INTERROGATION ROOM · TRUTH OR HOAX
          </h1>
          <p className="mt-1 text-[11px] tracking-[0.2em] text-muted-foreground">
            review the file · interview the polygraph · render the verdict
          </p>
        </div>
      </div>
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-xs text-toxic-dim">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="tracking-[0.2em]">Pulling sealed case files...</span>
          </div>
        }
      >
        <Game />
      </Suspense>
    </div>
  );
}

type Case = Awaited<ReturnType<typeof getInterrogationCases>>[number];

function credibilityPct(raw: number): number {
  // schema stores credibility on a 0–10 scale; normalize to 0–100
  const n = Number(raw ?? 0);
  return Math.max(0, Math.min(100, Math.round(n * 10)));
}

function Game() {
  const { data: cases } = useSuspenseQuery(interrogationOpts);
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [solved, setSolved] = useState(0);
  const [polygraph, setPolygraph] = useState<"hidden" | "scanning" | "revealed">("hidden");
  const [verdict, setVerdict] = useState<null | { correct: boolean; pct: number }>(null);

  const current = cases[idx % cases.length];
  const pct = useMemo(() => credibilityPct(current?.credibility ?? 0), [current]);

  useEffect(() => {
    setPolygraph("hidden");
    setVerdict(null);
  }, [idx]);

  if (!current) {
    return (
      <Card className="glass-panel p-6 text-xs tracking-widest text-toxic-dim">
        NO CASE FILES IN ROTATION
      </Card>
    );
  }

  const runPolygraph = () => {
    if (polygraph !== "hidden") return;
    setPolygraph("scanning");
    setTimeout(() => setPolygraph("revealed"), 2000);
  };

  const nextCase = () => setIdx((i) => i + 1);

  const decide = (choice: "confirm" | "hoax") => {
    if (verdict) return;
    const truthy = pct > 70;
    const correct = (choice === "confirm" && truthy) || (choice === "hoax" && !truthy);
    setVerdict({ correct, pct });
    setPolygraph("revealed");
    setSolved((s) => s + 1);
    if (correct) {
      setStreak((s) => {
        const ns = s + 1;
        setBest((b) => Math.max(b, ns));
        return ns;
      });
    } else {
      setStreak(0);
    }
    setTimeout(nextCase, 1800);
  };

  return (
    <div className="space-y-4">
      {/* HUD */}
      <Card className="glass-panel p-0">
        <div className="grid grid-cols-2 gap-px overflow-hidden bg-toxic/10 md:grid-cols-4">
          <Hud
            icon={<Flame className="h-4 w-4" />}
            label="ACTIVE STREAK"
            value={`${streak}`}
            tone="toxic"
          />
          <Hud
            icon={<ShieldCheck className="h-4 w-4" />}
            label="BEST STREAK"
            value={`${best}`}
            tone="toxic"
          />
          <Hud
            icon={<Gavel className="h-4 w-4" />}
            label="CASES JUDGED"
            value={`${solved}`}
            tone="warn"
          />
          <Hud
            icon={<Activity className="h-4 w-4" />}
            label="DOCKET"
            value={`${(idx % cases.length) + 1} / ${cases.length}`}
            tone="warn"
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr]">
        {/* Subject file */}
        <Card className="glass-panel p-0">
          <header className="flex items-center gap-2 border-b border-toxic/20 px-4 py-3">
            <User className="h-4 w-4 text-toxic" />
            <h2 className="text-[11px] tracking-[0.3em] text-foreground">SUBJECT FILE</h2>
            <span className="ml-auto font-mono text-[10px] tracking-widest text-toxic-dim">
              #{String(current.abductee_id).padStart(4, "0")}
            </span>
          </header>
          <div className="space-y-4 p-5">
            <div>
              <p className="text-[10px] tracking-[0.25em] text-toxic-dim">DESIGNATION</p>
              <p className="font-mono text-2xl font-bold tracking-wider text-foreground">
                {current.name}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <Field label="AGE" value={`${current.age ?? "—"}`} />
              <Field
                label="REGION"
                value={current.region ?? "UNKNOWN"}
                icon={<MapPin className="h-3 w-3" />}
              />
            </div>
            <div className="flex items-center gap-2 rounded border border-toxic/20 bg-background/40 px-3 py-2 text-[10px] tracking-widest text-toxic-dim">
              <CalendarClock className="h-3 w-3" />
              RECORDED · {String(current.recorded_on).slice(0, 10)}
            </div>

            {/* Polygraph block */}
            <div className="rounded border border-toxic/25 bg-background/50 p-4">
              <p className="text-[10px] tracking-[0.3em] text-toxic-dim">POLYGRAPH</p>
              {polygraph === "hidden" && (
                <Button
                  onClick={runPolygraph}
                  className="mt-3 w-full bg-toxic/15 text-toxic hover:bg-toxic/25"
                  variant="outline"
                >
                  <Activity className="mr-2 h-4 w-4" />
                  RUN POLYGRAPH
                </Button>
              )}
              {polygraph === "scanning" && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] tracking-widest text-toxic">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    SCANNING BIOMETRICS...
                  </div>
                  <ScanSweep />
                </div>
              )}
              {polygraph === "revealed" && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10px] tracking-[0.3em] text-toxic-dim">
                      CREDIBILITY
                    </span>
                    <span
                      className={`font-mono text-3xl font-bold ${
                        pct > 70 ? "text-toxic" : pct >= 40 ? "text-warn" : "text-threat"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    className={`h-1.5 ${
                      pct > 70
                        ? "bg-toxic/10 [&>div]:bg-toxic"
                        : pct >= 40
                          ? "bg-warn/10 [&>div]:bg-warn"
                          : "bg-threat/10 [&>div]:bg-threat"
                    }`}
                  />
                  <p className="text-[10px] tracking-widest text-toxic-dim">
                    Threshold for confirmation · 70%
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Statement + verdict */}
        <Card className="glass-panel p-0">
          <header className="flex items-center gap-2 border-b border-toxic/20 px-4 py-3">
            <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
            <h2 className="text-[11px] tracking-[0.3em] text-foreground">
              WITNESS STATEMENT · TRANSCRIPT
            </h2>
            <span className="ml-auto text-[10px] tracking-widest text-toxic-dim">
              witness_statements · unredacted
            </span>
          </header>

          <div className="space-y-5 p-5">
            <Typewriter key={current.abductee_id} text={current.statement ?? ""} />

            {verdict && (
              <div
                className={`animate-fade-in rounded border px-4 py-3 text-xs tracking-[0.2em] ${
                  verdict.correct
                    ? "border-toxic/50 bg-toxic/10 text-toxic"
                    : "border-threat/50 bg-threat/10 text-threat"
                }`}
              >
                {verdict.correct
                  ? `✓ CORRECT CALL · CREDIBILITY ${verdict.pct}% · STREAK ${streak}`
                  : `✗ MISJUDGED · CREDIBILITY ${verdict.pct}% · STREAK RESET`}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                disabled={!!verdict}
                onClick={() => decide("confirm")}
                className="group relative overflow-hidden rounded-lg border-2 border-toxic/60 bg-toxic/10 px-6 py-5 text-left transition-all hover:border-toxic hover:bg-toxic/20 disabled:opacity-50"
              >
                <ShieldCheck className="mb-2 h-6 w-6 text-toxic" />
                <p className="text-lg font-bold tracking-widest text-toxic">CONFIRM ENCOUNTER</p>
                <p className="text-[10px] tracking-widest text-toxic-dim">
                  log to Unity Catalog · classification: VERIFIED
                </p>
              </button>
              <button
                disabled={!!verdict}
                onClick={() => decide("hoax")}
                className="group relative overflow-hidden rounded-lg border-2 border-threat/60 bg-threat/10 px-6 py-5 text-left transition-all hover:border-threat hover:bg-threat/20 disabled:opacity-50"
              >
                <ShieldX className="mb-2 h-6 w-6 text-threat" />
                <p className="text-lg font-bold tracking-widest text-threat">FLAG AS HOAX</p>
                <p className="text-[10px] tracking-widest text-threat/70">
                  redact subject · classification: DISMISSED
                </p>
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Hud({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "toxic" | "warn";
}) {
  const toneCls = tone === "warn" ? "text-warn" : "text-toxic";
  return (
    <div className="flex items-center gap-3 bg-card px-4 py-3">
      <span className={toneCls}>{icon}</span>
      <div>
        <p className="text-[9px] tracking-[0.3em] text-toxic-dim">{label}</p>
        <p className={`font-mono text-xl font-bold ${toneCls}`}>{value}</p>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded border border-toxic/20 bg-background/40 px-2.5 py-2">
      <p className="text-[9px] tracking-[0.3em] text-toxic-dim">{label}</p>
      <p className="mt-0.5 flex items-center gap-1 font-mono text-sm text-foreground">
        {icon}
        {value}
      </p>
    </div>
  );
}

function ScanSweep() {
  return (
    <div className="relative h-12 overflow-hidden rounded border border-toxic/30 bg-background/60">
      <div className="absolute inset-y-0 left-0 w-1/3 animate-[scan_2s_linear_infinite] bg-gradient-to-r from-transparent via-toxic/60 to-transparent" />
      <div className="absolute inset-0 grid grid-cols-12">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="border-r border-toxic/10" />
        ))}
      </div>
      <style>{`@keyframes scan { 0%{transform:translateX(-100%)} 100%{transform:translateX(400%)} }`}</style>
    </div>
  );
}

function Typewriter({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          clearInterval(id);
          return v;
        }
        return v + Math.max(1, Math.round(text.length / 220));
      });
    }, 18);
    return () => clearInterval(id);
  }, [text]);
  return (
    <div className="relative max-h-[280px] overflow-auto rounded border border-toxic/20 bg-background/60 p-5">
      <p className="font-mono text-sm leading-relaxed tracking-wide text-foreground/95 whitespace-pre-wrap">
        {text.slice(0, n)}
        {n < text.length && <span className="ml-0.5 animate-pulse text-toxic">▌</span>}
      </p>
    </div>
  );
}
