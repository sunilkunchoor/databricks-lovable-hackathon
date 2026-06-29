import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, User, UserCheck, Loader2 } from "lucide-react";
import { searchEntities } from "@/lib/aegis.functions";
import { Input } from "@/components/ui/input";

export function GlobalSearch() {
  const search = useServerFn(searchEntities);
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, isFetching } = useQuery({
    queryKey: ["aegis-search", debounced],
    queryFn: () => search({ data: { q: debounced } }),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  });

  return (
    <div className="relative w-full max-w-md">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-toxic-dim" />
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search database · agents · abductees"
          className="h-9 border-toxic/30 bg-background/60 pl-8 pr-8 font-mono text-xs tracking-wider text-toxic placeholder:text-toxic-dim/60 focus-visible:ring-toxic"
        />
        {isFetching && (
          <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-toxic-dim" />
        )}
      </div>

      {open && debounced.length >= 2 && (
        <div className="glass-panel absolute top-11 z-50 w-full overflow-hidden rounded-md">
          {data && data.length > 0 ? (
            <ul className="max-h-72 overflow-y-auto py-1 text-xs">
              {data.map((r) => (
                <li
                  key={`${r.kind}-${r.id}`}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-accent/60"
                >
                  {r.kind === "Agent" ? (
                    <UserCheck className="h-3.5 w-3.5 text-toxic" />
                  ) : (
                    <User className="h-3.5 w-3.5 text-warn" />
                  )}
                  <span className="flex-1 truncate text-foreground">{r.label}</span>
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    {r.kind} · {r.sub}
                  </span>
                </li>
              ))}
            </ul>
          ) : !isFetching ? (
            <div className="px-3 py-3 text-xs text-muted-foreground">
              No personnel matches found.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
