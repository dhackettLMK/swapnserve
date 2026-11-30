import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { STAGE_LABEL, sourceLabel, teamName, type ControlState, type ScheduledMatch } from "@/lib/control/engine";
import { finishPace, matchTime, paceLabel } from "@/lib/control/timetable";
import { Input } from "@/components/ui/input";

export function MatchTimes({ match }: { match: ScheduledMatch }) {
  return <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
    <div><dt className="text-xs opacity-60">Planned kick-off</dt><dd className="font-semibold">{matchTime(match.plannedKickoff)}</dd></div>
    <div><dt className="text-xs opacity-60">{match.timing.startedAt ? "Actual kick-off" : "Expected kick-off"}</dt><dd className="font-semibold">{matchTime(match.estimatedKickoff)}</dd></div>
  </dl>;
}

export function Timetable({ state, schedule, now }: { state: ControlState; schedule: ScheduledMatch[]; now: number }) {
  const [query, setQuery] = useState("");
  const finish = finishPace(schedule);
  const fixture = (m: ScheduledMatch) => `${m.teamA == null ? sourceLabel(m.a) : teamName(state, m.teamA)} v ${m.teamB == null ? sourceLabel(m.b) : teamName(state, m.teamB)}`;
  const matches = schedule.filter((m) => `${m.id} ${m.competition} ${STAGE_LABEL[m.stage]} ${fixture(m)}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="space-y-5 text-primary-foreground" aria-label="Match timetable">
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-primary-foreground/15 pb-5">
      <div><h2 className="font-section text-2xl font-bold">Match timetable</h2><p className="mt-1 text-sm opacity-70">{new Date(`${state.eventDate}T12:00:00`).toLocaleDateString("en-IE", { day: "numeric", month: "long", year: "numeric" })} · First kick-off {state.startTime} · Time now {matchTime(new Date(now))}</p></div>
      {finish && <div className="text-sm"><p className={cn("font-section text-xl font-bold", finish.label.includes("behind") ? "text-destructive" : "text-success")}>{finish.label}</p><p className="mt-1 opacity-70">Planned finish {matchTime(finish.planned)} · {schedule.every((m) => m.result) ? "Actual" : "Expected"} finish {matchTime(finish.expected)}</p></div>}
    </div>
    <div className="relative max-w-md"><Search className="absolute left-3 top-3 h-4 w-4 opacity-60" /><Input aria-label="Find a team or match" placeholder="Find a team or match" value={query} onChange={(e) => setQuery(e.target.value)} className="border-primary-foreground/20 bg-transparent pl-9 text-primary-foreground placeholder:text-primary-foreground/50" /></div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[48rem] text-left text-sm" aria-label="Planned and expected match times">
        <thead className="text-xs uppercase text-primary-foreground/60"><tr><th className="py-3 pr-4">Planned</th><th className="pr-4">Expected / actual</th><th className="pr-4">Pace</th><th className="pr-4">Match</th><th className="pr-4">Round</th><th className="pr-4">Teams</th><th>Status</th></tr></thead>
        <tbody>{matches.map((m) => {
          const pace = paceLabel(m.plannedKickoff, m.estimatedKickoff);
          return <tr key={m.id} className={cn("border-t border-primary-foreground/10", m.status === "In progress" && "bg-primary-foreground/10")}>
            <td className="py-3 pr-4 font-bold tabular-nums">{matchTime(m.plannedKickoff)}</td>
            <td className="pr-4 tabular-nums">{matchTime(m.estimatedKickoff)}{m.timing.startedAt && <span className="ml-1 text-xs opacity-60">actual</span>}</td>
            <td className={cn("whitespace-nowrap pr-4 text-xs font-semibold", pace.includes("behind") ? "text-destructive" : "text-success")}>{pace}</td>
            <td className="pr-4 font-mono text-xs">{m.id}</td><td className="pr-4">{m.competition === "R1" ? "Round 1" : `${m.competition} ${STAGE_LABEL[m.stage]}`}</td>
            <td className="min-w-56 pr-4">{fixture(m)}</td><td className="whitespace-nowrap text-xs opacity-70">{m.status}</td>
          </tr>;
        })}</tbody>
      </table>
      {!matches.length && <p className="py-8 text-sm opacity-70">No matches found.</p>}
    </div>
  </section>;
}