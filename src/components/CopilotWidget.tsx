import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bot, Send, X, Minimize2 } from "lucide-react";
import { copilotSynthesize } from "@/lib/aegis.functions";

type Msg = { role: "user" | "bot"; text: string; meta?: string };

const GREETING: Msg = {
  role: "bot",
  text:
    "AEGIS COPILOT online. Intelligence analyst standing by.\nQuery an abductee or star system by name — e.g. \"Tell me about Zeta Reticuli\" or \"What do we know about subject Vasquez?\"",
  meta: "SYS · LLM-7b · UNITY CATALOG GROUNDED",
};

function extractQuery(input: string): string {
  // strip common chat filler, keep proper nouns / capitalized tokens
  const stop = new Set([
    "tell","me","about","what","do","we","know","on","the","a","an","of",
    "give","summary","for","please","subject","star","system","abductee","whats",
    "is","there","any","info","information","brief","intel",
  ]);
  const tokens = input.replace(/[?.,!]/g, " ").split(/\s+/).filter(Boolean);
  const kept = tokens.filter((t) => !stop.has(t.toLowerCase()));
  return (kept.join(" ") || input).trim();
}

export function CopilotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const mut = useMutation({
    mutationFn: (q: string) => copilotSynthesize({ data: { q } }),
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, mut.isPending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function send() {
    const text = input.trim();
    if (!text || mut.isPending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    const q = extractQuery(text);
    try {
      const res = await mut.mutateAsync(q);
      setMessages((m) => [...m, synthesize(res, text)]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "bot", text: `// UPLINK FAULT — ${(e as Error).message}` },
      ]);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="glass-panel fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-toxic/40 bg-background/90 px-4 py-2.5 text-[11px] tracking-[0.25em] text-toxic shadow-[0_0_24px_-6px_var(--toxic)] transition hover:bg-toxic/10"
      >
        <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
        <Bot className="h-4 w-4" />
        AEGIS COPILOT
      </button>
    );
  }

  return (
    <div className="glass-panel fixed bottom-5 right-5 z-50 flex h-[520px] w-[380px] flex-col overflow-hidden rounded-lg border border-toxic/40 bg-background/95 shadow-[0_0_40px_-10px_var(--toxic)]">
      <div className="flex items-center justify-between border-b border-toxic/30 bg-toxic/5 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="pulse-dot inline-block h-2 w-2 rounded-full bg-toxic" />
          <span className="text-[10px] tracking-[0.3em] text-toxic">AEGIS COPILOT</span>
          <span className="text-[9px] tracking-[0.2em] text-toxic-dim">// ANALYST</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setOpen(false)}
            className="rounded p-1 text-toxic-dim hover:bg-toxic/10 hover:text-toxic"
            aria-label="Minimize"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => {
              setOpen(false);
              setTimeout(() => setMessages([GREETING]), 200);
            }}
            className="rounded p-1 text-toxic-dim hover:bg-threat/10 hover:text-threat"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-3 text-[12px]">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div
              className={
                m.role === "user"
                  ? "max-w-[85%] rounded border border-toxic/40 bg-toxic/10 px-2.5 py-1.5 text-foreground"
                  : "max-w-[92%] whitespace-pre-wrap rounded border border-toxic/15 bg-card/60 px-2.5 py-2 text-foreground/90"
              }
            >
              {m.meta && (
                <div className="mb-1 text-[9px] tracking-[0.25em] text-toxic-dim">{m.meta}</div>
              )}
              {m.text}
            </div>
          </div>
        ))}
        {mut.isPending && (
          <div className="flex items-center gap-2 text-[10px] tracking-[0.3em] text-toxic-dim">
            <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-toxic" />
            SYNTHESIZING · UNITY CATALOG JOIN
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-center gap-2 border-t border-toxic/30 bg-background/80 px-2 py-2"
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Query an abductee or star system…"
          className="flex-1 bg-transparent px-2 py-1.5 text-[12px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || mut.isPending}
          className="rounded border border-toxic/40 bg-toxic/10 p-1.5 text-toxic hover:bg-toxic/20 disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

type SynthResult = Awaited<ReturnType<typeof copilotSynthesize>>;

function synthesize(res: SynthResult, original: string): Msg {
  if (res.kind === "empty") {
    return { role: "bot", text: "Provide a designation — abductee name or star system." };
  }
  if (res.kind === "none") {
    return {
      role: "bot",
      text: `No matching entity for "${original}" in Unity Catalog.\nTry an exact designation from the Species Catalog or witness ledger.`,
      meta: "NO MATCH · 0 ROWS",
    };
  }
  if (res.kind === "abductee") {
    const a = res.subject;
    const stmts = res.statements
      .map((s, i) => `  [${i + 1}] (${String(s.recorded_on).slice(0, 10)}) "${truncate(s.statement, 180)}"`)
      .join("\n") || "  — no witness statements on file —";
    const reports = res.reports
      .map((r, i) => `  [${i + 1}] ${r.title} :: ${truncate(r.body, 140)}`)
      .join("\n") || "  — no correlating field reports —";
    return {
      role: "bot",
      meta: `ABDUCTEE #${a.abductee_id} · CRED ${a.credibility}/10 · ${a.region}`,
      text:
        `ASSESSMENT — Subject ${a.name}.\n` +
        `Region of contact: ${a.region}. Credibility index ${a.credibility}/10.\n\n` +
        `▸ WITNESS STATEMENTS\n${stmts}\n\n` +
        `▸ CORRELATED FIELD REPORTS\n${reports}\n\n` +
        `Analyst note: cross-referenced via Unity Catalog join (abductees ⋈ witness_statements; field_reports LIKE name).`,
    };
  }
  // system
  const s = res.subject;
  const reports = res.reports
    .map((r, i) => `  [${i + 1}] ${r.title} :: ${truncate(r.body, 140)}`)
    .join("\n") || "  — no field reports mention this system —";
  const stmts = res.statements
    .map((w, i) => `  [${i + 1}] (${String(w.recorded_on).slice(0, 10)}) "${truncate(w.statement, 160)}"`)
    .join("\n") || "  — no witness statements reference this system —";
  return {
    role: "bot",
    meta: `STAR SYSTEM #${s.system_id} · ${s.constellation} · THREAT ${s.threat_level}`,
    text:
      `ASSESSMENT — ${s.name} (${s.constellation}), ${s.distance_ly} ly.\n` +
      `Threat level: ${s.threat_level}.\n\n` +
      `▸ FIELD REPORTS\n${reports}\n\n` +
      `▸ WITNESS CORROBORATION\n${stmts}\n\n` +
      `Analyst note: synthesized from field_reports + witness_statements where designation matches.`,
  };
}

function truncate(s: string, n: number) {
  if (!s) return "";
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}
