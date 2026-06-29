import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Suspense, useMemo, useState } from "react";
import {
  AlertOctagon,
  Atom,
  Cpu,
  Globe2,
  Loader2,
  Radar,
  Ruler,
  Search,
  ShieldAlert,
  Skull,
  X,
} from "lucide-react";
import { getSpeciesCatalog, getSpeciesProfile } from "@/lib/aegis.functions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Species = {
  species_id: number;
  name: string;
  biology_type: string;
  tech_level: number;
  avg_height_cm: number;
  hostility: string;
};

const catalogQuery = queryOptions({
  queryKey: ["aegis", "species-catalog"],
  queryFn: () => getSpeciesCatalog(),
  staleTime: 60_000,
});

export const Route = createFileRoute("/catalog")({
  head: () => ({
    meta: [
      { title: "Species Catalog · Project AEGIS" },
      {
        name: "description",
        content:
          "Classified extraterrestrial database — biology, technology tier, and hostility profile for every documented species in the alien_contact lakehouse.",
      },
      { property: "og:title", content: "Species Catalog · AEGIS" },
      {
        property: "og:description",
        content:
          "Visual directory of catalogued extraterrestrial species with origin star systems and encounter history.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  component: CatalogPage,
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
          <span className="text-sm tracking-wider">CATALOG LINK INTERRUPTED</span>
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

function CatalogPage() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-toxic-dim">MODULE 05 // XENOBIOLOGY</p>
          <h1 className="text-2xl font-bold tracking-wider text-foreground">SPECIES CATALOG</h1>
        </div>
        <span className="text-[10px] tracking-[0.2em] text-muted-foreground">
          LIVE · DATABRICKS · alien_contact.species
        </span>
      </div>
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-xs text-toxic-dim">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="tracking-[0.2em]">Querying xenobiological registry...</span>
          </div>
        }
      >
        <CatalogGrid />
      </Suspense>
    </div>
  );
}

function CatalogGrid() {
  const { data } = useSuspenseQuery(catalogQuery);
  const species = data as Species[];
  const [q, setQ] = useState("");
  const [bio, setBio] = useState<string>("ALL");
  const [openId, setOpenId] = useState<number | null>(null);

  const bioTypes = useMemo(() => {
    const set = new Set(species.map((s) => s.biology_type));
    return ["ALL", ...Array.from(set).sort()];
  }, [species]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return species.filter(
      (s) =>
        (bio === "ALL" || s.biology_type === bio) &&
        (term === "" || s.name.toLowerCase().includes(term)),
    );
  }, [species, q, bio]);

  return (
    <>
      <Card className="glass-panel flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-toxic-dim" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter species designation..."
            className="h-10 border-toxic/30 bg-background/60 pl-9 font-mono text-xs tracking-wider text-foreground placeholder:text-toxic-dim/60 focus-visible:ring-toxic/40"
          />
        </div>
        <Select value={bio} onValueChange={setBio}>
          <SelectTrigger className="h-10 w-full border-toxic/30 bg-background/60 font-mono text-xs tracking-wider md:w-64">
            <SelectValue placeholder="Biology type" />
          </SelectTrigger>
          <SelectContent>
            {bioTypes.map((b) => (
              <SelectItem key={b} value={b} className="font-mono text-xs">
                {b === "ALL" ? "ALL BIOLOGIES" : b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="outline" className="border-toxic/30 text-toxic">
          {filtered.length} / {species.length}
        </Badge>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((s) => (
          <SpeciesCard
            key={s.species_id}
            species={s}
            onOpen={() => setOpenId(s.species_id)}
          />
        ))}
        {filtered.length === 0 && (
          <Card className="glass-panel col-span-full p-8 text-center text-xs text-toxic-dim">
            NO SPECIES MATCH CURRENT FILTERS
          </Card>
        )}
      </div>

      <SpeciesDrawer
        openId={openId}
        onClose={() => setOpenId(null)}
      />
    </>
  );
}

function hostilityTone(h: string): {
  border: string;
  accent: string;
  text: string;
  label: string;
  icon: React.ReactNode;
} {
  switch (h) {
    case "Hostile":
      return {
        border: "border-threat/60",
        accent: "bg-threat shadow-[0_0_18px_oklch(0.65_0.22_25)]",
        text: "text-threat",
        label: "HOSTILE",
        icon: <Skull className="h-3 w-3" />,
      };
    case "Neutral":
      return {
        border: "border-warn/60",
        accent: "bg-warn shadow-[0_0_18px_oklch(0.82_0.18_75)]",
        text: "text-warn",
        label: "NEUTRAL",
        icon: <ShieldAlert className="h-3 w-3" />,
      };
    case "Peaceful":
      return {
        border: "border-toxic/60",
        accent: "bg-toxic shadow-[0_0_18px_oklch(0.78_0.20_150)]",
        text: "text-toxic",
        label: "PEACEFUL",
        icon: <Atom className="h-3 w-3" />,
      };
    default:
      return {
        border: "border-toxic-dim/40",
        accent: "bg-toxic-dim",
        text: "text-toxic-dim",
        label: "UNKNOWN",
        icon: <Radar className="h-3 w-3" />,
      };
  }
}

function SpeciesCard({ species, onOpen }: { species: Species; onOpen: () => void }) {
  const tone = hostilityTone(species.hostility);
  const techPct = Math.min(100, Math.max(0, (species.tech_level / 10) * 100));
  // Normalize height: assume 0–400cm as the meaningful display window
  const heightPct = Math.min(100, Math.max(2, (species.avg_height_cm / 400) * 100));

  return (
    <button
      onClick={onOpen}
      className={`group relative overflow-hidden rounded-md border ${tone.border} bg-card/60 p-0 text-left transition-all hover:-translate-y-0.5 hover:bg-card/80 hover:shadow-[0_0_24px_-8px_oklch(0.78_0.20_150_/_0.55)]`}
    >
      <span className={`absolute inset-x-0 top-0 h-[2px] ${tone.accent}`} />
      <div className="space-y-4 p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[9px] tracking-[0.3em] text-toxic-dim">SPC-{String(species.species_id).padStart(4, "0")}</p>
            <h3 className="mt-1 font-mono text-base font-bold tracking-wider text-foreground">
              {species.name}
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded border ${tone.border} bg-background/40 px-1.5 py-0.5 text-[9px] tracking-[0.2em] ${tone.text}`}
          >
            {tone.icon}
            {tone.label}
          </span>
        </div>

        <div className="space-y-3 font-mono">
          <Metric
            label="BIOLOGY"
            icon={<Atom className="h-3 w-3" />}
            value={species.biology_type}
            badge
          />
          <Bar
            label="TECH TIER"
            icon={<Cpu className="h-3 w-3" />}
            value={`T${species.tech_level}`}
            pct={techPct}
          />
          <Bar
            label="AVG HEIGHT"
            icon={<Ruler className="h-3 w-3" />}
            value={`${species.avg_height_cm} cm`}
            pct={heightPct}
          />
        </div>
      </div>
    </button>
  );
}

function Metric({
  label,
  icon,
  value,
  badge,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  badge?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-1.5 text-[10px] tracking-[0.25em] text-toxic-dim">
        <span className="text-toxic">{icon}</span>
        {label}
      </span>
      {badge ? (
        <Badge variant="outline" className="border-toxic/30 font-mono text-[10px] text-toxic">
          {value}
        </Badge>
      ) : (
        <span className="text-[11px] text-foreground">{value}</span>
      )}
    </div>
  );
}

function Bar({
  label,
  icon,
  value,
  pct,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  pct: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] tracking-[0.25em] text-toxic-dim">
          <span className="text-toxic">{icon}</span>
          {label}
        </span>
        <span className="text-[11px] tabular-nums text-foreground">{value}</span>
      </div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-background/80">
        <div
          className="absolute inset-y-0 left-0 bg-toxic shadow-[0_0_8px_oklch(0.78_0.20_150_/_0.7)] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function SpeciesDrawer({ openId, onClose }: { openId: number | null; onClose: () => void }) {
  const profileFn = useServerFn(getSpeciesProfile);
  const { data, isFetching } = useQuery({
    queryKey: ["aegis", "species-profile", openId ?? 0],
    queryFn: () => profileFn({ data: { speciesId: openId! } }),
    enabled: openId !== null,
    staleTime: 60_000,
  });

  return (
    <Sheet open={openId !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="w-full border-l border-toxic/30 bg-card/95 p-0 text-foreground backdrop-blur-xl sm:max-w-md"
      >
        <SheetHeader className="border-b border-toxic/20 p-5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] tracking-[0.3em] text-toxic-dim">SPECIES PROFILE</p>
            <button
              onClick={onClose}
              className="text-toxic-dim hover:text-toxic"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <SheetTitle className="font-mono text-xl tracking-wider text-foreground">
            {isFetching && !data ? "LOADING…" : data?.species?.name ?? "—"}
          </SheetTitle>
        </SheetHeader>

        <div className="scanline h-[calc(100vh-7rem)] space-y-5 overflow-y-auto p-5 text-[12px]">
          {isFetching && !data ? (
            <div className="flex items-center gap-2 text-toxic-dim">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span className="tracking-[0.2em]">Querying lakehouse...</span>
            </div>
          ) : !data?.species ? (
            <p className="text-toxic-dim">No record located.</p>
          ) : (
            <>
              <Section title="BIOMETRICS">
                <Row k="Biology" v={data.species.biology_type} />
                <Row k="Tech Tier" v={`T${data.species.tech_level} / 10`} />
                <Row k="Avg Height" v={`${data.species.avg_height_cm} cm`} />
                <Row
                  k="Hostility"
                  v={
                    <span className={hostilityTone(data.species.hostility).text}>
                      {data.species.hostility?.toUpperCase()}
                    </span>
                  }
                />
              </Section>

              <Section title="ORIGIN · JOIN star_systems">
                {data.origin ? (
                  <>
                    <Row
                      k="System"
                      v={
                        <span className="inline-flex items-center gap-1.5 text-toxic">
                          <Globe2 className="h-3 w-3" />
                          {data.origin.name}
                        </span>
                      }
                    />
                    <Row k="Constellation" v={data.origin.constellation} />
                    <Row
                      k="Distance"
                      v={`${data.origin.distance_ly.toLocaleString()} ly`}
                    />
                    <Row k="System Threat" v={`${data.origin.threat_level} / 10`} />
                  </>
                ) : (
                  <p className="text-toxic-dim">Origin system not catalogued.</p>
                )}
              </Section>

              <Section title="ENCOUNTER LEDGER">
                <div className="flex items-baseline gap-3 rounded border border-toxic/30 bg-background/60 p-4">
                  <span className="font-mono text-4xl font-bold text-toxic">
                    {data.encounters.toLocaleString()}
                  </span>
                  <span className="text-[10px] tracking-[0.25em] text-toxic-dim">
                    LOGGED ENCOUNTERS
                  </span>
                </div>
              </Section>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-[10px] tracking-[0.3em] text-toxic-dim">{title}</h4>
      <div className="space-y-1.5 rounded border border-toxic/20 bg-background/40 p-3 font-mono">
        {children}
      </div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border/30 py-1.5 last:border-b-0">
      <span className="text-[10px] tracking-[0.25em] text-toxic-dim">{k}</span>
      <span className="text-[11px] text-foreground">{v}</span>
    </div>
  );
}
