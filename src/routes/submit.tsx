import { createFileRoute, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Send, Radio, MapPin, Gauge, Loader2, Crosshair } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { localSightings } from "@/lib/local-sightings";
import type { LatLng } from "@/components/SightingMap";

const SightingMap = lazy(() =>
  import("@/components/SightingMap").then((m) => ({ default: m.SightingMap })),
);

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: [
      { title: "Submit Sighting · Project AEGIS" },
      {
        name: "description",
        content:
          "Tactical intake form for transmitting raw extraterrestrial sighting telemetry to AEGIS Command and Unity Catalog.",
      },
      { property: "og:title", content: "Submit Sighting · AEGIS" },
      {
        property: "og:description",
        content: "Field-operator intake terminal for unverified ET sightings.",
      },
    ],
  }),
  component: SubmitSightingPage,
});

const CRAFT_TYPES = [
  "Disc",
  "Triangular",
  "Cigar",
  "Orb",
  "Cube",
  "Saucer",
  "Tic-Tac",
  "Black Triangle",
  "Unknown",
];

function SubmitSightingPage() {
  const router = useRouter();
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [craft, setCraft] = useState<string>("");
  const [score, setScore] = useState<number>(0.5);
  const [submitting, setSubmitting] = useState(false);

  const valid = !!coords && !!date && !!craft;

  function formatCoord(p: LatLng) {
    const lat = `${Math.abs(p.lat).toFixed(4)}° ${p.lat >= 0 ? "N" : "S"}`;
    const lng = `${Math.abs(p.lng).toFixed(4)}° ${p.lng >= 0 ? "E" : "W"}`;
    return `${lat}, ${lng}`;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !date || !coords) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    const locStr = formatCoord(coords);
    localSightings.add({
      sighting_date: format(date, "yyyy-MM-dd"),
      location: locStr,
      craft_type: craft,
      credibility_score: Number(score.toFixed(2)),
      confirmed: false,
    });
    toast.success("Coordinates locked. Spatial data ingested to Unity Catalog.", {
      description: `${craft} · ${locStr} · cred ${score.toFixed(2)}`,
    });
    setSubmitting(false);
    setCoords(null);
    setCraft("");
    setScore(0.5);
    setDate(new Date());
    router.navigate({ to: "/" });
  }


  return (
    <div className="space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 04 // INTAKE</p>
          <h1 className="text-2xl font-bold tracking-wider text-foreground">SUBMIT SIGHTING</h1>
        </div>
        <span className="text-[10px] tracking-[0.2em] text-muted-foreground">
          CHANNEL · ENCRYPTED · UNITY CATALOG
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <Card className="glass-panel p-0">
          <header className="flex items-center justify-between border-b border-toxic/20 px-4 py-3">
            <div>
              <p className="text-[10px] tracking-[0.3em] text-toxic-dim">FORM A-7 / FIELD INTAKE</p>
              <h2 className="text-sm font-semibold tracking-wider text-foreground">
                RAW TELEMETRY PACKET
              </h2>
            </div>
            <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
          </header>

          <form onSubmit={onSubmit} className="scanline space-y-6 p-6">
            <Field
              icon={<MapPin className="h-3.5 w-3.5" />}
              label="Target Location"
              hint="Click anywhere on the tactical overlay to drop a sighting pin."
            >
              <Suspense
                fallback={
                  <div className="flex h-[420px] items-center justify-center rounded border border-toxic/30 bg-background/60 text-[10px] tracking-[0.25em] text-toxic-dim">
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                    BOOTING TACTICAL OVERLAY...
                  </div>
                }
              >
                <SightingMap value={coords} onChange={setCoords} />
              </Suspense>
              <div className="mt-3 flex items-center gap-3 rounded border border-toxic/30 bg-background/60 px-3 py-2 font-mono text-[11px]">
                <Crosshair
                  className={cn(
                    "h-3.5 w-3.5",
                    coords ? "text-toxic" : "text-toxic-dim",
                  )}
                />
                <span className="text-[10px] tracking-[0.25em] text-toxic-dim">COORD</span>
                {coords ? (
                  <span className="tabular-nums tracking-wider text-toxic">
                    {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                  </span>
                ) : (
                  <span className="tracking-wider text-muted-foreground">
                    AWAITING LOCK · NO PIN PLACED
                  </span>
                )}
                {coords && (
                  <button
                    type="button"
                    onClick={() => setCoords(null)}
                    className="ml-auto text-[10px] tracking-widest text-threat hover:text-threat/80"
                  >
                    CLEAR
                  </button>
                )}
              </div>
            </Field>



            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <Field
                icon={<CalendarIcon className="h-3.5 w-3.5" />}
                label="Sighting Date"
                hint="UTC timestamp"
              >
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start border-toxic/30 bg-background/60 font-mono text-xs tracking-wider hover:bg-toxic/10 hover:text-toxic",
                        !date && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                      {date ? format(date, "yyyy-MM-dd") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      initialFocus
                      className={cn("pointer-events-auto p-3")}
                    />
                  </PopoverContent>
                </Popover>
              </Field>

              <Field
                icon={<Radio className="h-3.5 w-3.5" />}
                label="Craft Type"
                hint="Visual classification"
              >
                <Select value={craft} onValueChange={setCraft}>
                  <SelectTrigger className="border-toxic/30 bg-background/60 font-mono text-xs tracking-wider focus:ring-toxic/40">
                    <SelectValue placeholder="Select profile" />
                  </SelectTrigger>
                  <SelectContent>
                    {CRAFT_TYPES.map((c) => (
                      <SelectItem key={c} value={c} className="font-mono text-xs">
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field
              icon={<Gauge className="h-3.5 w-3.5" />}
              label="Credibility Score"
              hint="0.00 = uncorroborated · 1.00 = multi-source confirmed"
            >
              <div className="space-y-3 rounded border border-toxic/20 bg-background/40 p-4">
                <div className="flex items-center justify-between font-mono">
                  <span className="text-[10px] tracking-[0.25em] text-toxic-dim">CRED</span>
                  <span className="text-2xl font-bold tabular-nums text-toxic">
                    {score.toFixed(2)}
                  </span>
                </div>
                <Slider
                  value={[score]}
                  onValueChange={(v) => setScore(v[0] ?? 0)}
                  min={0}
                  max={1}
                  step={0.01}
                  className="[&_[role=slider]]:border-toxic [&_[role=slider]]:bg-toxic"
                />
                <div className="flex justify-between text-[10px] tracking-widest text-muted-foreground">
                  <span>0.00</span>
                  <span>0.50</span>
                  <span>1.00</span>
                </div>
              </div>
            </Field>

            <Button
              type="submit"
              disabled={!valid || submitting}
              className="h-14 w-full border border-toxic/50 bg-toxic/15 text-sm font-bold tracking-[0.3em] text-toxic hover:bg-toxic/25 hover:text-toxic disabled:opacity-40"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  TRANSMITTING…
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  TRANSMIT TO COMMAND
                </>
              )}
            </Button>
          </form>
        </Card>

        <Card className="glass-panel h-fit p-0">
          <header className="border-b border-toxic/20 px-4 py-3">
            <p className="text-[10px] tracking-[0.3em] text-toxic-dim">PROTOCOL</p>
            <h2 className="text-sm font-semibold tracking-wider text-foreground">
              INTAKE GUIDELINES
            </h2>
          </header>
          <ul className="space-y-3 p-4 text-[11px] leading-relaxed text-muted-foreground">
            <li className="flex gap-2">
              <span className="text-toxic">▌</span>
              All submissions stream into the <code className="text-toxic">sightings</code>{" "}
              Delta table.
            </li>
            <li className="flex gap-2">
              <span className="text-toxic">▌</span>
              Entries appear in the Global Threat Map feed in real time.
            </li>
            <li className="flex gap-2">
              <span className="text-toxic">▌</span>
              Credibility &gt; 0.80 escalates to SIGINT triage queue.
            </li>
            <li className="flex gap-2">
              <span className="text-threat">▌</span>
              Falsifying reports is a federal offense under EO-13526.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Field({
  icon,
  label,
  hint,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-toxic-dim">
        <span className="text-toxic">{icon}</span>
        {label}
      </Label>
      {children}
      <p className="text-[10px] tracking-wider text-muted-foreground">{hint}</p>
    </div>
  );
}
