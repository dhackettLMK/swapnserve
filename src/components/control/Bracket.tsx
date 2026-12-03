import { cn } from "@/lib/utils";
import {
  MATCHES, STAGE_LABEL, sourceLabel, teamName, type ControlState, type ResolvedMatch, type Stage,
} from "@/lib/control/engine";

const STAGES: Exclude<Stage, "R1">[] = ["R16", "QF", "SF", "F"];

function Slot({ state, team, match, fallback }: { state: ControlState; team: number | null; match: ResolvedMatch; fallback: string }) {
  const won = match.winner != null && match.winner === team;
  const lost = match.loser != null && match.loser === team;
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 px-2.5 py-1.5 text-sm",
        won && "bg-[#176044] font-semibold text-white",
        lost && "text-white/35 line-through decoration-white/20",
        team == null && "italic text-white/40",
      )}
    >
      <span className="truncate">{team == null ? fallback : teamName(state, team)}</span>
      {team != null && <span className="shrink-0 text-[10px] tabular-nums opacity-60">#{team}</span>}
    </div>
  );
}

export function MatchCard({ state, m }: { state: ControlState; m: ResolvedMatch }) {
  return (
    <div className={cn("overflow-hidden rounded-md border bg-white/[0.04]", m.stage === "F" ? "border-[hsl(var(--note-gold))]" : "border-white/10")}>
      <div className="flex justify-between border-b border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/50">
        <span>{m.id}</span>
        <span>{m.result ? (m.result.method === "penalties" ? "Pens" : m.result.method === "walkover" ? "Bye" : "FT") : m.teamA != null && m.teamB != null ? "Ready" : "Awaiting"}</span>
      </div>
      <Slot state={state} team={m.teamA} match={m} fallback={`Awaiting ${sourceLabel(m.a).toLowerCase()}`} />
      <div className="h-px bg-white/5" />
      <Slot state={state} team={m.teamB} match={m} fallback={`Awaiting ${sourceLabel(m.b).toLowerCase()}`} />
    </div>
  );
}

export function Bracket({ state, resolved, competition }: { state: ControlState; resolved: Map<string, ResolvedMatch>; competition: "Cup" | "Plate" }) {
  const final = resolved.get(competition === "Cup" ? "C-F" : "P-F")!;
  return (
    <section aria-label={`${competition} bracket`} className="rounded-xl border border-white/10 bg-[#0f1f18] p-4">
      <h3 className="mb-4 font-section text-lg font-bold tracking-tight text-white">
        Swap'N'Serve {competition}
      </h3>
      <div className="grid grid-cols-5 gap-3 overflow-x-auto" style={{ minWidth: 0 }}>
        {STAGES.map((stage) => (
          <div key={stage} className="flex min-w-[9.5rem] flex-col gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">{STAGE_LABEL[stage]}</p>
            <div className="flex flex-1 flex-col justify-around gap-2">
            {MATCHES.filter((d) => d.competition === competition && d.stage === stage)
              .sort((a, b) => a.index - b.index)
              .map((d) => <MatchCard key={d.id} state={state} m={resolved.get(d.id)!} />)}
            </div>
          </div>
        ))}
        <div className="flex min-w-[9.5rem] flex-col justify-center pt-6">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">Champions</p>
          <div className={cn("rounded-md border p-3 text-center", final.winner ? "border-[hsl(var(--note-gold))] bg-[hsl(var(--note-gold))]/15" : "border-white/10")}>
            <p className={cn("font-section font-bold", final.winner ? "text-[hsl(var(--note-gold-light))]" : "italic text-white/40")}>
              {final.winner ? teamName(state, final.winner) : "To be decided"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
