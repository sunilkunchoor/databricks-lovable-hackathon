import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Suspense, useMemo, useState } from "react";
import {
  Lock,
  Unlock,
  Radio,
  Loader2,
  Cpu,
  FileText,
  Search,
  AlertOctagon,
  Play,
} from "lucide-react";
import { getSignals, getRandomFieldReport } from "@/lib/aegis.functions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const signalsQuery = queryOptions({
  queryKey: ["aegis", "signals"],
  queryFn: () => getSignals(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/sigint")({
  head: () => ({
    meta: [
      { title: "Signal Intelligence · Project AEGIS" },
      {
        name: "description",
        content:
          "Interactive SIGINT workspace for inspecting captured alien transmissions and running on-demand decryption pipelines.",
      },
      { property: "og:title", content: "SIGINT · AEGIS" },
      {
        property: "og:description",
        content: "Decrypt captured alien signals and correlate with field reports.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(signalsQuery),
  component: SigintPage,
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
          <span className="text-sm tracking-wider">SIGINT CHANNEL FAULT</span>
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

function SigintPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 02 // WORKFLOW</p>
        <h1 className="text-2xl font-bold tracking-wider text-foreground">
          SIGNAL INTELLIGENCE (SIGINT)
        </h1>
      </div>
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-xs text-toxic-dim">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="tracking-[0.2em]">Tuning long-baseline array...</span>
          </div>
        }
      >
        <SigintWorkbench />
      </Suspense>
    </div>
  );
}

type SignalRow = {
  signal_id: number;
  designation: string;
  frequency_mhz: number;
  signal_type: string;
  decoded: boolean;
};

function SigintWorkbench() {
  const { data: signals } = useSuspenseQuery(signalsQuery);
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(signals[0]?.signal_id ?? null);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = signals as SignalRow[];
    if (!s) return list;
    return list.filter(
      (r) =>
        r.designation.toLowerCase().includes(s) ||
        r.signal_type.toLowerCase().includes(s) ||
        String(r.frequency_mhz).includes(s),
    );
  }, [signals, q]);

  const selected = (signals as SignalRow[]).find((r) => r.signal_id === selectedId) ?? null;
  const decryptedCount =
    (signals as SignalRow[]).filter((s) => s.decoded || revealed[s.signal_id]).length;

  return (
    <div className="flex flex-col gap-4">
      <Card className="glass-panel p-0">
        <header className="flex items-center gap-3 border-b border-toxic/20 px-4 py-3">
          <Radio className="h-4 w-4 text-toxic" />
          <h2 className="text-sm tracking-widest text-foreground">CAPTURED TRANSMISSIONS</h2>
          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="border-toxic/30 text-toxic">
              {decryptedCount} DECRYPTED
            </Badge>
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-toxic-dim" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="filter signals"
                className="h-8 w-64 border-toxic/30 bg-background/60 pl-7 font-mono text-xs text-toxic placeholder:text-toxic-dim/60"
              />
            </div>
            <Badge variant="outline" className="border-toxic/30 text-toxic">
              {filtered.length} / {signals.length}
            </Badge>
          </div>
        </header>
        <div className="max-h-[280px] overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0 bg-card/95 text-[10px] uppercase tracking-widest text-toxic-dim backdrop-blur">
              <tr>
                <th className="px-3 py-2 text-left">Designation</th>
                <th className="px-3 py-2 text-left">Type</th>
                <th className="px-3 py-2 text-right">Freq (MHz)</th>
                <th className="px-3 py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {filtered.map((s) => {
                const active = s.signal_id === selectedId;
                const justRevealed = !s.decoded && !!revealed[s.signal_id];
                const isDecrypted = s.decoded || justRevealed;
                return (
                  <tr
                    key={s.signal_id}
                    onClick={() => setSelectedId(s.signal_id)}
                    className={`cursor-pointer border-t border-border/40 transition-colors ${
                      active
                        ? "bg-toxic/15 text-foreground"
                        : "hover:bg-accent/40"
                    }`}
                  >
                    <td className="px-3 py-1.5 text-foreground">{s.designation}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{s.signal_type}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {s.frequency_mhz.toFixed(3)}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      {isDecrypted ? (
                        <span className="inline-flex items-center gap-1 rounded border border-toxic/40 bg-toxic/10 px-1.5 py-0.5 text-[10px] tracking-widest text-toxic">
                          <Unlock className="h-3 w-3" />
                          {justRevealed ? "DECRYPTED · LIVE" : "DECRYPTED"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-threat/40 bg-threat/10 px-1.5 py-0.5 text-[10px] tracking-widest text-threat">
                          <Lock className="h-3 w-3" /> ENCRYPTED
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

      <DecryptionEngine
        signal={selected}
        revealed={revealed}
        onReveal={(id) => setRevealed((m) => ({ ...m, [id]: true }))}
      />
    </div>
  );
}


function DecryptionEngine({
  signal,
  revealed,
  onReveal,
}: {
  signal: SignalRow | null;
  revealed: Record<number, boolean>;
  onReveal: (id: number) => void;
}) {
  const reportFn = useServerFn(getRandomFieldReport);
  const [running, setRunning] = useState(false);

  const isRevealed = signal ? signal.decoded || !!revealed[signal.signal_id] : false;

  const { data: report, isFetching: reportLoading } = useQuery({
    queryKey: ["aegis", "field-report", signal?.signal_id ?? 0],
    queryFn: () => reportFn({ data: { signalId: signal!.signal_id } }),
    enabled: !!signal && isRevealed,
    staleTime: 5 * 60_000,
  });

  if (!signal) {
    return (
      <Card className="glass-panel p-6 text-xs text-toxic-dim">
        Select a signal to engage the decryption engine.
      </Card>
    );
  }

  const handleRun = async () => {
    setRunning(true);
    await new Promise((r) => setTimeout(r, 2000));
    onReveal(signal.signal_id);
    setRunning(false);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="glass-panel relative overflow-hidden p-0 lg:col-span-2">
        <header className="flex items-center gap-3 border-b border-toxic/20 px-4 py-3">
          <Cpu className="h-4 w-4 text-toxic" />
          <h2 className="text-sm tracking-widest text-foreground">DECRYPTION ENGINE</h2>
          <span className="ml-auto text-[10px] tracking-widest text-toxic-dim">
            {signal.designation} · {signal.frequency_mhz.toFixed(3)} MHz
          </span>
        </header>
        <div className="scanline relative min-h-[260px] p-5">
          {!isRevealed ? (
            <div className="flex flex-col items-center justify-center gap-4 py-10">
              <Lock className="h-10 w-10 text-threat" />
              <p className="text-center text-xs tracking-widest text-muted-foreground">
                PAYLOAD ENCRYPTED · QUANTUM RESONANCE CIPHER DETECTED
              </p>
              <button
                disabled={running}
                onClick={handleRun}
                className="group inline-flex items-center gap-3 rounded border border-toxic/50 bg-toxic/10 px-6 py-3 text-xs tracking-[0.25em] text-toxic transition-colors hover:bg-toxic/20 disabled:opacity-60"
              >
                {running ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    PIPELINE RUNNING...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    RUN DECRYPTION PIPELINE
                  </>
                )}
              </button>
              {running && (
                <div className="mt-3 w-full max-w-md space-y-1 text-left font-mono text-[10px] text-toxic-dim">
                  <p>&gt; spinning up serverless cluster...</p>
                  <p>&gt; loading model: aegis-cryptanalyst-v7</p>
                  <p>&gt; inverting harmonic carrier...</p>
                </div>
              )}
            </div>
          ) : (
            <DecodedPayload signal={signal} fromDb={signal.decoded} />
          )}
        </div>
      </Card>

      <Card className="glass-panel p-0">
        <header className="flex items-center gap-3 border-b border-toxic/20 px-4 py-3">
          <FileText className="h-4 w-4 text-warn" />
          <h2 className="text-sm tracking-widest text-foreground">AI CONTEXT PANEL</h2>
        </header>
        <div className="space-y-2 p-4 text-[11px]">
          {!isRevealed ? (
            <p className="text-toxic-dim">
              Field context will surface after decryption.
            </p>
          ) : reportLoading ? (
            <div className="flex items-center gap-2 text-toxic-dim">
              <Loader2 className="h-3 w-3 animate-spin" /> Joining field_reports...
            </div>
          ) : report ? (
            <>
              <p className="text-[10px] tracking-[0.2em] text-toxic-dim">
                FIELD REPORT · ENC #{report.encounter_id}
              </p>
              <p className="font-semibold text-toxic">{report.title}</p>
              <p className="leading-relaxed text-muted-foreground">{report.body}</p>
            </>
          ) : (
            <p className="text-toxic-dim">No correlated field reports available.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

function DecodedPayload({ signal, fromDb }: { signal: SignalRow; fromDb: boolean }) {
  // Generate a deterministic faux payload from signal metadata for demo purposes
  const fragments = [
    "WE OBSERVE / WE WAIT",
    "ORBITAL PARITY DEGRADED",
    "RENDEZVOUS AT GROOM RIDGE",
    "STAND DOWN ALL OUTPOSTS",
    "TRANSMISSION REPEATS",
    "BIOSPHERE CATALOG REQUESTED",
    "PROTOCOL 7 ENGAGED",
    "WE HEAR YOUR CARRIER",
  ];
  const seed = signal.signal_id;
  const lines = Array.from({ length: 5 }, (_, i) => fragments[(seed + i) % fragments.length]);

  return (
    <div className="space-y-3 font-mono">
      <div className="flex items-center justify-between text-[10px] tracking-widest">
        <span className="inline-flex items-center gap-1 text-toxic">
          <Unlock className="h-3 w-3" />
          {fromDb ? "PRE-DECRYPTED · ARCHIVE" : "DECRYPTION COMPLETE · LIVE"}
        </span>
        <span className="text-toxic-dim">CIPHER: {signal.signal_type.toUpperCase()}</span>
      </div>
      <div className="rounded border border-toxic/30 bg-background/60 p-4">
        {lines.map((l, i) => (
          <p key={i} className="text-sm leading-7 text-toxic">
            <span className="mr-3 text-toxic-dim">{String(i + 1).padStart(2, "0")}</span>
            {l}
          </p>
        ))}
        <p className="mt-3 text-[10px] tracking-widest text-toxic-dim">
          // payload integrity: 0x{(seed * 9301).toString(16).slice(-6).toUpperCase()}
        </p>
      </div>
    </div>
  );
}
