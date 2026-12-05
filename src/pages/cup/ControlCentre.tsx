import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Lock, Search, Trophy } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import { cn } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchRegisteredTeams, useControl, useNow } from "@/lib/control/useControl";
import {
  MATCHES, STAGE_LABEL, TEAM_COUNT, buildSchedule, champions, correctResult, downstreamCompleted, drawProblems,
  duplicateTeams, endMatch, generateDraw, hasActivity, pauseMatch, recordResult, registeredCount, resolveMatches,
  resultsCsv, resumeMatch, remainingMs, setKickoffOverride, setPitchReady, sourceLabel, startMatch, teamJourney,
  teamName, unlockDraw, type ControlState, type ScheduledMatch,
} from "@/lib/control/engine";
import { Bracket, MatchCard } from "@/components/control/Bracket";
import { MatchTimes, Timetable } from "@/components/control/Timetable";
import { paceLabel } from "@/lib/control/timetable";
import { Raffle } from "@/components/control/Raffle";
import { Button } from "@/components/ui/button";
import { namedPlayers, type RegisteredSquad } from "@/lib/control/rosters";
import { ResetTournament } from "@/components/control/ResetTournament";

const TOKEN_KEY = "cup_admin_token";
type Tab = "setup" | "draw" | "brackets" | "timetable" | "live" | "results";
const TABS: { id: Tab; label: string; admin?: boolean }[] = [
  { id: "setup", label: "Tournament Setup", admin: true },
  { id: "draw", label: "Team Draw", admin: true },
  { id: "brackets", label: "Brackets" },
  { id: "timetable", label: "Match Timetable" },
  { id: "live", label: "Live Match Centre" },
  { id: "results", label: "Results & Standings" },
];

const time = (d: Date) => d.toLocaleTimeString("en-IE", { hour: "numeric", minute: "2-digit" });
const clock = (ms: number) => {
  const neg = ms < 0; const s = Math.floor(Math.abs(ms) / 1000);
  return `${neg ? "+" : ""}${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const compLabel = (m: { competition: string; stage: keyof typeof STAGE_LABEL }) =>
  m.competition === "R1" ? "Round 1" : `${m.competition} ${STAGE_LABEL[m.stage]}`;

const btn = "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";
const primary = `${btn} bg-primary text-primary-foreground hover:bg-primary/90`;
const gold = `${btn} bg-accent text-accent-foreground hover:brightness-110`;
const ghost = `${btn} border border-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/10`;
const input = "w-full rounded-md border border-primary-foreground/15 bg-primary-foreground/5 px-3 py-2 text-sm text-primary-foreground placeholder:text-primary-foreground/30 focus:border-accent focus:outline-none";
const panel = "rounded-lg border border-primary-foreground/10 control-glass p-4 md:p-5";

type Update = (fn: (s: ControlState) => ControlState) => Promise<void>;
const guarded = (update: Update, fn: (s: ControlState) => ControlState, ok?: string) =>
  update((s) => fn(s)).then(() => ok && toast.success(ok)).catch((e: Error) => toast.error(e.message));
/** Runs the engine first so a rule violation shows a message instead of saving. */
function act(state: ControlState, update: Update, fn: (s: ControlState) => ControlState, ok?: string) {
  try { fn(state); } catch (e) { toast.error((e as Error).message); return; }
  guarded(update, fn, ok);
}

// ------------------------------------------------------------------ setup
function Setup({ state, update, token, squads }: { state: ControlState; update: Update; token: string; squads: RegisteredSquad[] }) {
  const [q, setQ] = useState("");
  const dups = new Set(duplicateTeams(state.teams));
  const count = registeredCount(state.teams);
  const locked = state.drawLocked;
  const edit = (n: number, patch: Partial<ControlState["teams"][number]>) =>
    update((s) => ({ ...s, teams: s.teams.map((t) => (t.number === n ? { ...t, ...patch } : t)) }));

  const importTeams = async () => {
    try {
      const { teams } = await fetchRegisteredTeams(token);
      const list = teams.slice(0, TEAM_COUNT);
      await update((s) => ({ ...s, teams: s.teams.map((t, i) => (list[i] ? { ...t, name: list[i].name, captain: list[i].captain, registrationId: list[i].id } : t)) }));
      toast.success(`Imported ${list.length} teams in sign-up order. Check them before generating the draw.`);
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-5">
      <div className={cn(panel, "flex flex-wrap items-end gap-4")}>
        <div>
          <p className="text-xs uppercase tracking-wider text-primary-foreground/50">Registered</p>
          <p className="font-section text-4xl font-bold tabular-nums text-primary-foreground">{count}<span className="text-primary-foreground/40">/{TEAM_COUNT}</span></p>
        </div>
        <label className="text-sm text-primary-foreground/70">Event date
          <input type="date" className={cn(input, "mt-1")} value={state.eventDate} disabled={hasActivity(state)} onChange={(e) => update((s) => ({ ...s, eventDate: e.target.value }))} />
        </label>
        <label className="text-sm text-primary-foreground/70">First kick-off
          <input type="time" className={cn(input, "mt-1")} value={state.startTime} disabled={hasActivity(state)} onChange={(e) => update((s) => ({ ...s, startTime: e.target.value }))} />
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          {!locked && <Button variant="ghost" className={ghost} onClick={importTeams}>Import Cup sign-ups</Button>}
        </div>
      </div>
      {locked && <p className="rounded-md border border-accent/40 bg-accent/10 px-4 py-2 text-sm text-primary-foreground">The draw is locked. Unlock it on the Team Draw tab to edit names.</p>}
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary-foreground/40" />
        <input aria-label="Search teams" className={cn(input, "pl-9")} placeholder="Search teams" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        {state.teams.filter((t) => !q || `${t.name} ${t.captain} team ${t.number}`.toLowerCase().includes(q.toLowerCase())).map((t) => (
          <div key={t.number} className={cn("flex flex-wrap items-center gap-2 rounded-lg border bg-primary-foreground/5 p-2", dups.has(t.number) ? "border-destructive/60" : "border-primary-foreground/10")}>
            <span className="w-16 shrink-0 text-xs font-bold uppercase tracking-wider text-accent">Team {t.number}</span>
            <input aria-label={`Team ${t.number} name`} className={cn(input, "min-w-0 flex-1")} placeholder="Team name" value={t.name} disabled={locked} onChange={(e) => edit(t.number, { name: e.target.value, duplicateApproved: false, registrationId: undefined })} />
            <input aria-label={`Team ${t.number} captain`} className={cn(input, "min-w-0 flex-1")} placeholder="Captain (optional)" value={t.captain} disabled={locked} onChange={(e) => edit(t.number, { captain: e.target.value })} />
            <span className={cn("w-20 text-right text-xs", t.name.trim() ? "text-success" : "text-primary-foreground/40")}>{t.name.trim() ? "Registered" : "Empty"}</span>
            {dups.has(t.number) && !locked && (
              <Button variant="ghost" className="w-full rounded bg-destructive/20 px-2 py-1 text-xs text-destructive-foreground" onClick={() => edit(t.number, { duplicateApproved: true })}>Duplicate name: approve anyway</Button>
            )}
            <div className="w-full border-t border-primary-foreground/10 px-1 pt-2"><p className="text-xs text-primary-foreground/45">Squad</p><p className="mt-1 break-words text-sm text-primary-foreground/80">{namedPlayers(t, squads).join(" · ") || "No player names recorded"}</p></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- draw
function Draw({ state, update, resolved, saving, squads, rosterError }: { state: ControlState; update: Update; saving: boolean; squads: RegisteredSquad[]; rosterError: string | null; resolved: Map<string, ReturnType<typeof resolveMatches> extends Map<string, infer R> ? R : never> }) {
  const problems = drawProblems(state);
  return (
    <div className="space-y-5">
      <div className={cn(panel, "flex flex-wrap items-center gap-4")}>
        {state.drawLocked ? (
          <>
            <p className="flex items-center gap-2 text-primary-foreground"><Lock size={16} className="text-accent" /> Draw locked{state.drawGeneratedAt && ` at ${time(new Date(state.drawGeneratedAt))}`}</p>
            <Button variant="ghost" className={cn(ghost, "ml-auto")} disabled={hasActivity(state)} title={hasActivity(state) ? "Matches have started" : undefined}
              onClick={() => window.confirm("Unlock the draw? Fixtures will be cleared until you generate it again.") && act(state, update, unlockDraw, "Draw unlocked")}>Unlock draw</Button>
          </>
        ) : (
          <>
            <div className="text-sm text-primary-foreground/70">{problems.length ? problems.map((p) => <p key={p}>{p}</p>) : <p>All 32 teams are in. Review the list, then lock the draw.</p>}</div>
            <Button variant="ghost" className={cn(gold, "ml-auto px-6 py-3 text-base")} disabled={problems.length > 0 || !!state.drawOrder} onClick={() => act(state, update, generateDraw, "Draw generated and locked")}>GENERATE TOURNAMENT DRAW</Button>
          </>
        )}
      </div>
      <Raffle state={state} update={update} saving={saving} squads={squads} rosterError={rosterError} />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {MATCHES.filter((m) => m.stage === "R1").map((d) => {
          const m = resolved.get(d.id);
          if (!m) return null;
          const a = d.a.kind === "team" ? d.a.team : 0; const b = d.b.kind === "team" ? d.b.team : 0;
          return state.drawLocked ? <MatchCard key={d.id} state={state} m={m} /> : (
            <div key={d.id} className="rounded-md border border-primary-foreground/10 bg-primary-foreground/5 p-2.5 text-sm text-primary-foreground/70">
              <p className="text-[10px] uppercase tracking-wider text-primary-foreground/40">{d.id}</p>
              <p>{state.drawOrder ? ((d.index - 1) * 2 < (state.raffleRevealed ?? 0) ? teamName(state, state.drawOrder[(d.index - 1) * 2]) : "To be revealed") : teamName(state, a)}</p><p className="text-primary-foreground/30">v</p><p>{state.drawOrder ? ((d.index - 1) * 2 + 1 < (state.raffleRevealed ?? 0) ? teamName(state, state.drawOrder[(d.index - 1) * 2 + 1]) : "To be revealed") : teamName(state, b)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------- live
function TeamCard({ label, name, number, winner, onWin, disabled }: { label: string; name: string; number: number | null; winner?: boolean; onWin?: () => void; disabled?: boolean }) {
  return (
    <div className={cn("flex flex-col justify-between gap-4 rounded-xl border p-5", winner ? "border-primary bg-primary/30" : "border-primary-foreground/15 bg-primary-foreground/5")}>
      <div>
        <p className="text-xs font-bold uppercase text-primary-foreground/50">{label}{number != null && ` · #${number}`}</p>
        <p className="mt-1 break-words font-section text-2xl font-bold text-primary-foreground md:text-4xl">{name}</p>
      </div>
      {onWin && <Button variant="ghost" className={cn(primary, "w-full py-4 text-lg")} disabled={disabled} onClick={onWin}>{label} WON</Button>}
    </div>
  );
}

function Live({ state, update, schedule, admin, now }: { state: ControlState; update: Update; schedule: ScheduledMatch[]; admin: boolean; now: number }) {
  const current = schedule.find((m) => m.status === "In progress") ?? schedule.find((m) => m.status === "Next up") ?? schedule.find((m) => m.status === "Awaiting teams");
  const [selected, setSelected] = useState<string | null>(null);
  const [penalties, setPenalties] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<string | null>(null);
  const m = schedule.find((x) => x.id === selected) ?? current;
  const following = m ? schedule.find((x) => x.id !== m.id && !x.result && x.estimatedKickoff >= m.estimatedKickoff && x.status !== "In progress") : undefined;
  const byes = schedule.filter((x) => x.bye).length;
  const played = schedule.filter((x) => x.result && !x.bye).length;
  const playable = schedule.length - byes;
  const finish = schedule[schedule.length - 1].estimatedEnd;
  const teamsKnown = m && m.teamA != null && m.teamB != null;

  const record = (side: "A" | "B") => {
    if (!m) return;
    const winner = side === "A" ? m.teamA : m.teamB; const loser = side === "A" ? m.teamB : m.teamA;
    const msg = m.stage === "F"
      ? `${teamName(state, winner)} are Swap'N'Serve ${m.competition} Champions!`
      : `${teamName(state, winner)} go to ${m.winnerTo}${m.loserTo ? `. ${teamName(state, loser)} go to ${m.loserTo} in the Plate` : `. ${teamName(state, loser)} are out`}.`;
    act(state, update, (s) => recordResult(s, m.id, side, penalties ? "penalties" : "normal"), "Result saved");
    setLastOutcome(msg); setPenalties(false); setSelected(null);
  };

  const correct = (id: string) => {
    const down = downstreamCompleted(state, id);
    const warn = down.length ? `\n\nWarning: ${down.join(", ")} already have results and will be reopened.` : "";
    if (!window.confirm(`Reverse the result of ${id}?${warn}`)) return;
    if (down.length && !window.confirm(`Confirm again: clear ${down.length} later result(s)?`)) return;
    act(state, update, (s) => correctResult(s, id).state, `${id} reopened`);
  };

  if (!state.drawLocked) return <p className={cn(panel, "text-primary-foreground/70")}>Generate the draw first. The Live Match Centre opens once all 32 teams are locked in.</p>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          ["Time now", time(new Date(now))],
          ["Played", `${played}/${playable}`],
          ["Byes", String(byes)],
          ["Remaining", String(playable - played)],
          ["Est. finish", time(finish)],
          ["Delay", `${current?.delayedMin ?? 0} min`],
        ].map(([k, v]) => (
          <div key={k} className={panel}><p className="text-[11px] uppercase tracking-wider text-primary-foreground/50">{k}</p><p className="font-section text-2xl font-bold tabular-nums text-primary-foreground">{v}</p></div>
        ))}
      </div>
      {state.tournamentPaused && <p className="rounded-md bg-accent/20 px-4 py-2 font-semibold text-accent">Tournament paused</p>}
      {lastOutcome && <p role="status" className="rounded-md border border-primary bg-primary/25 px-4 py-3 text-primary-foreground">{lastOutcome}</p>}

      {m ? (
        <section className={cn(panel, "space-y-5")} aria-label="Match control">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase text-accent">{m.status === "In progress" ? "Current match" : m.result ? "Completed" : "Next up"} · {m.id}</p>
              <h2 className="font-section text-3xl font-bold uppercase text-primary-foreground">{compLabel(m)}</h2>
              <p className="text-sm text-primary-foreground/60">{m.durationMin}-minute match{m.stage === "F" ? " + 2-minute half-time" : ""} · {paceLabel(m.plannedKickoff, m.estimatedKickoff)}</p>
              <div className="mt-3 text-primary-foreground"><MatchTimes match={m} /></div>
            </div>
            <p className={cn("font-section text-6xl font-bold tabular-nums md:text-8xl", remainingMs(m, m.timing, now) < 0 ? "text-destructive" : "text-primary-foreground")} aria-label="Time remaining">
              {clock(remainingMs(m, m.timing, now))}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <TeamCard label="TEAM A" number={m.teamA} name={m.teamA != null ? teamName(state, m.teamA) : `Awaiting ${sourceLabel(m.a).toLowerCase()}`} winner={m.winner != null && m.winner === m.teamA} onWin={m.result || !teamsKnown ? undefined : () => record("A")} disabled={state.tournamentPaused} />
            <TeamCard label="TEAM B" number={m.teamB} name={m.teamB != null ? teamName(state, m.teamB) : `Awaiting ${sourceLabel(m.b).toLowerCase()}`} winner={m.winner != null && m.winner === m.teamB} onWin={m.result || !teamsKnown ? undefined : () => record("B")} disabled={state.tournamentPaused} />
          </div>
          {!m.result && (
            <div className="flex flex-wrap items-center gap-2">
              {!m.timing.startedAt && <Button variant="ghost" className={gold} disabled={!teamsKnown || state.tournamentPaused} onClick={() => act(state, update, (s) => startMatch(s, m.id))}>Start match</Button>}
              {m.timing.startedAt && !m.timing.completedAt && (m.timing.pausedAt
                ? <Button variant="ghost" className={ghost} onClick={() => update((s) => resumeMatch(s, m.id))}>Resume timer</Button>
                : <Button variant="ghost" className={ghost} onClick={() => update((s) => pauseMatch(s, m.id))}>Pause timer</Button>)}
              {m.timing.startedAt && !m.timing.completedAt && <Button variant="ghost" className={ghost} onClick={() => update((s) => endMatch(s, m.id))}>End match</Button>}
              {teamsKnown && !m.timing.startedAt && <label className="flex items-center gap-2 text-sm text-primary-foreground/70"><input type="checkbox" checked={!!m.timing.pitchReady} onChange={(e) => update((s) => setPitchReady(s, m.id, e.target.checked))} /> Teams pitch-ready</label>}
              <label className="ml-auto flex items-center gap-2 text-sm text-primary-foreground/70"><input type="checkbox" checked={penalties} onChange={(e) => setPenalties(e.target.checked)} /> Decided on penalties</label>
            </div>
          )}
          {m.result && admin && <Button variant="ghost" className={ghost} onClick={() => correct(m.id)}>Correct result</Button>}
          {!teamsKnown && <p className="text-sm text-primary-foreground/60">This match cannot start until both teams are confirmed.</p>}
        </section>
      ) : (
        <p className={cn(panel, "text-primary-foreground")}>Every match has been played.</p>
      )}

      {following && (
        <section className={cn(panel, "border-accent/40")} aria-label="Next match">
          <p className="text-xs font-bold uppercase text-accent">Next match · {following.id} · {time(following.estimatedKickoff)}</p>
          <div className="my-3 text-primary-foreground"><MatchTimes match={following} /></div>
          <p className="mt-1 text-sm uppercase text-primary-foreground/60">{compLabel(following)}</p>
          <p className="font-section text-xl font-bold text-primary-foreground">
            {following.teamA != null ? teamName(state, following.teamA) : `Awaiting ${sourceLabel(following.a).toLowerCase()}`} <span className="text-primary-foreground/40">v</span> {following.teamB != null ? teamName(state, following.teamB) : `Awaiting ${sourceLabel(following.b).toLowerCase()}`}
          </p>
        </section>
      )}

      <section className={panel} aria-label="Running order">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-section text-lg font-bold text-primary-foreground">Running order</h3>
          {admin && <Button variant="ghost" className={ghost} onClick={() => update((s) => ({ ...s, tournamentPaused: !s.tournamentPaused }))}>{state.tournamentPaused ? "Resume tournament" : "Pause tournament"}</Button>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm text-primary-foreground/80">
            <thead className="text-left text-[11px] uppercase tracking-wider text-primary-foreground/40"><tr><th className="py-2">Planned</th><th>Expected / actual</th><th>Pace</th><th>Match</th><th>Round</th><th>Fixture</th><th>Status</th><th /></tr></thead>
            <tbody>
              {schedule.map((x) => (
                <tr key={x.id} className={cn("border-t border-primary-foreground/5", x.id === m?.id && "bg-primary-foreground/10")}>
                  <td className="py-1.5 tabular-nums font-semibold">{time(x.plannedKickoff)}</td>
                  <td className="tabular-nums">{time(x.estimatedKickoff)}</td>
                  <td className={cn("pr-3 text-xs whitespace-nowrap", x.delayedMin > 0 ? "text-destructive" : "text-success")}>{paceLabel(x.plannedKickoff, x.estimatedKickoff)}</td>
                  <td className="font-mono text-xs">{x.id}</td>
                  <td>{compLabel(x)}</td>
                  <td>{x.teamA != null ? teamName(state, x.teamA) : "TBC"} v {x.teamB != null ? teamName(state, x.teamB) : "TBC"}{x.winner != null && <span className="ml-2 text-success">({teamName(state, x.winner)})</span>}</td>
                  <td><span className={cn("rounded px-1.5 py-0.5 text-xs", x.status === "Completed" ? "bg-primary/40" : x.status === "In progress" ? "bg-accent/30" : x.status === "Next up" ? "bg-primary-foreground/15" : "text-primary-foreground/40")}>{x.status}{x.timing.pitchReady && !x.result ? " · pitch-ready" : ""}</span></td>
                  <td className="space-x-2 whitespace-nowrap text-right">
                    <Button variant="ghost" className="text-xs underline-offset-2 hover:underline" onClick={() => setSelected(x.id)}>Open</Button>
                    {admin && !x.timing.startedAt && (
                      <Button variant="ghost" className="text-xs text-primary-foreground/60 underline-offset-2 hover:underline" onClick={() => {
                        const v = window.prompt(`New kick-off for ${x.id} (HH:MM), blank to reset`, x.estimatedKickoff.toTimeString().slice(0, 5));
                        if (v === null) return;
                        if (v && !/^\d{2}:\d{2}$/.test(v)) return toast.error("Use HH:MM, for example 18:45.");
                        update((s) => setKickoffOverride(s, x.id, v ? new Date(`${s.eventDate}T${v}:00`).toISOString() : null));
                      }}>Move</Button>
                    )}
                    {admin && x.result && <Button variant="ghost" className="text-xs text-destructive underline-offset-2 hover:underline" onClick={() => correct(x.id)}>Correct</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- results
function Results({ state, schedule }: { state: ControlState; schedule: ScheduledMatch[] }) {
  const c = champions(state);
  const done = schedule.filter((m) => m.result);
  const started = schedule.map((m) => m.timing.startedAt).filter(Boolean).sort()[0];
  const finished = done.map((m) => m.timing.completedAt).filter(Boolean).sort().pop();
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([resultsCsv(state)], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "swapnserve-cup-results.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-5">
      {c.cup && c.plate && (
        <section className="rounded-2xl border-2 border-accent bg-gradient-to-br from-primary to-control-surface p-8 text-center">
          <Trophy className="mx-auto text-accent" size={40} />
          <p className="mt-3 text-xs font-bold uppercase text-accent">Tournament complete</p>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div><p className="text-sm uppercase text-primary-foreground/60">Swap'N'Serve Cup Champions</p><p className="font-section text-4xl font-bold text-primary-foreground">{teamName(state, c.cup)}</p></div>
            <div><p className="text-sm uppercase text-primary-foreground/60">Swap'N'Serve Plate Champions</p><p className="font-section text-4xl font-bold text-primary-foreground">{teamName(state, c.plate)}</p></div>
          </div>
        </section>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Teams", "32"], ["Matches", "46"], ["Completed", String(done.length)],
          ["Cup champion", c.cup ? teamName(state, c.cup) : "TBC"], ["Cup runner-up", c.cupRunnerUp ? teamName(state, c.cupRunnerUp) : "TBC"],
          ["Plate champion", c.plate ? teamName(state, c.plate) : "TBC"], ["Plate runner-up", c.plateRunnerUp ? teamName(state, c.plateRunnerUp) : "TBC"],
          ["Played", started ? `${time(new Date(started))} to ${finished ? time(new Date(finished)) : "now"}` : "Not started"],
        ].map(([k, v]) => <div key={k} className={panel}><p className="text-[11px] uppercase tracking-wider text-primary-foreground/50">{k}</p><p className="truncate font-section text-lg font-bold text-primary-foreground">{v}</p></div>)}
      </div>
      <div className="flex justify-end"><Button variant="ghost" className={gold} onClick={exportCsv}><Download size={16} /> Export results</Button></div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.teams.map((t) => {
          const j = teamJourney(state, t.number);
          return (
            <div key={t.number} className={panel}>
              <p className="text-xs text-primary-foreground/40">Team {t.number}</p>
              <p className="font-section font-bold text-primary-foreground">{teamName(state, t.number)}</p>
              <ul className="mt-2 space-y-0.5 text-sm">
                {j.steps.map((s) => <li key={s.matchId} className="flex justify-between"><span className="text-primary-foreground/70">{s.label}</span><span className={s.outcome === "Won" ? "text-success" : s.outcome === "Lost" ? "text-primary-foreground/40" : "text-primary-foreground/50"}>{s.outcome}</span></li>)}
              </ul>
              <p className="mt-2 text-sm font-semibold text-accent">{j.placement}</p>
            </div>
          );
        })}
      </div>
      <section className={panel}>
        <h3 className="mb-2 font-section font-bold text-primary-foreground">Match history</h3>
        <ul className="max-h-72 space-y-1 overflow-y-auto text-sm text-primary-foreground/70">
          {state.history.map((h, i) => <li key={i}><span className="mr-2 tabular-nums text-primary-foreground/40">{time(new Date(h.at))}</span>{h.text}</li>)}
          {!state.history.length && <li className="text-primary-foreground/40">Nothing recorded yet.</li>}
        </ul>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ shell
function Console({ token, onSignOut }: { token: string; onSignOut: () => void }) {
  const { state, update, error, saving, unauthorised } = useControl(token);
  const [squads, setSquads] = useState<RegisteredSquad[]>([]);
  const [rosterError, setRosterError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const load = () => fetchRegisteredTeams(token).then(({ teams }) => { if (active) { setSquads(teams); setRosterError(null); } }).catch(() => { if (active) setRosterError("Could not load squad names."); });
    load();
    const timer = window.setInterval(load, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token]);
  const [mode, setMode] = useState<"admin" | "live">("admin");
  const [tab, setTab] = useState<Tab>("setup");
  const now = useNow();
  const resolved = useMemo(() => (state ? resolveMatches(state) : null), [state]);
  const schedule = useMemo(() => (state ? buildSchedule(state, now) : []), [state, now]);
  useEffect(() => { if (state?.drawLocked && tab === "setup" && mode === "admin" && hasActivity(state)) setTab("live"); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [!!state]);
  useEffect(() => { if (unauthorised) onSignOut(); }, [unauthorised, onSignOut]);

  if (!state || !resolved) return <p className="p-10 text-center text-primary-foreground/60">{error ?? "Loading tournament"}</p>;
  const tabs = TABS.filter((t) => mode === "admin" || !t.admin);

  return (
    <div className="mx-auto w-full max-w-[140rem] px-4 py-5 md:px-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border border-primary-foreground/15 p-1 text-sm" role="group" aria-label="Mode">
          {(["admin", "live"] as const).map((m) => (
            <Button variant="ghost" key={m} aria-pressed={mode === m} onClick={() => { setMode(m); if (m === "live") setTab("live"); }} className={cn("rounded-full px-4 py-1.5 font-semibold", mode === m ? "bg-accent text-accent-foreground" : "text-primary-foreground/70")}>
              {m === "admin" ? "Admin mode" : "Live operator mode"}
            </Button>
          ))}
        </div>
        {mode === "admin" && <ResetTournament update={update} saving={saving} onReset={() => setTab("setup")} />}
        <p className="ml-auto text-xs text-primary-foreground/50" aria-live="polite">{saving ? "Saving" : error ? <span className="text-destructive">{error}</span> : "Saved and synced"}</p>
        <Button variant="ghost" className="text-xs text-primary-foreground/50 hover:text-primary-foreground" onClick={onSignOut}>Sign out</Button>
      </div>
      {rosterError && <p role="status" className="mb-4 text-sm text-accent">{rosterError} Retrying shortly.</p>}
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-primary-foreground/10" aria-label="Sections">
        {tabs.map((t) => (
          <Button variant="ghost" key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} className={cn("whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold", tab === t.id ? "border-accent text-primary-foreground" : "border-transparent text-primary-foreground/50 hover:text-primary-foreground")}>{t.label}</Button>
        ))}
      </nav>
      {tab === "setup" && mode === "admin" && <Setup state={state} update={update} token={token} squads={squads} />}
      {tab === "draw" && mode === "admin" && <Draw state={state} update={update} resolved={resolved} saving={saving} squads={squads} rosterError={rosterError} />}
      {tab === "timetable" && <Timetable state={state} schedule={schedule} now={now} />}
      {tab === "brackets" && (
        <div className="space-y-5">
          <section className={panel}><h3 className="mb-3 font-section text-lg font-bold text-primary-foreground">Round 1</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-8">{MATCHES.filter((m) => m.stage === "R1").map((d) => { const match = resolved.get(d.id); return match ? <MatchCard key={d.id} state={state} m={match} /> : null; })}</div>
          </section>
          <div className="grid gap-5 2xl:grid-cols-2"><Bracket state={state} resolved={resolved} competition="Cup" /><Bracket state={state} resolved={resolved} competition="Plate" /></div>
        </div>
      )}
      {tab === "live" && <Live state={state} update={update} schedule={schedule} admin={mode === "admin"} now={now} />}
      {tab === "results" && <Results state={state} schedule={schedule} />}
    </div>
  );
}

const ControlCentre = () => {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY));
  const [value, setValue] = useState("");
  useEffect(() => {
    const meta = document.createElement("meta"); meta.name = "robots"; meta.content = "noindex, nofollow"; document.head.appendChild(meta);
    const prev = document.title; document.title = "Tournament Control Centre";
    return () => { meta.remove(); document.title = prev; };
  }, []);
  const signOut = () => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); };

  return (
    <div className="min-h-screen control-shell font-cup-body text-primary-foreground">
      <header className="border-b border-primary-foreground/10 control-glass">
        <div className="mx-auto flex h-16 max-w-[140rem] items-center gap-3 px-4 md:px-8">
          <Link to="/cup" aria-label="Back to the Cup page"><img src={logo} alt="Swap'n'Serve logo" className="h-8 w-auto brightness-0 invert" /></Link>
          <div className="h-6 w-px bg-primary-foreground/15" />
          <h1 className="font-section text-sm font-bold uppercase md:text-base">Swap'N'Serve Cup <span className="text-accent">Tournament Control Centre</span></h1>
        </div>
      </header>
      {!isSupabaseConfigured ? <p className="p-10 text-center">The tournament store is not configured.</p> : token ? <Console token={token} onSignOut={signOut} /> : (
        <form className={cn(panel, "mx-auto mt-16 max-w-sm space-y-3")} onSubmit={(e) => { e.preventDefault(); const t = value.trim(); if (t) { sessionStorage.setItem(TOKEN_KEY, t); setToken(t); } }}>
          <p className="flex items-center gap-2 font-section font-bold"><Lock size={16} className="text-accent" /> Organiser access</p>
          <label className="block text-sm text-primary-foreground/70">Admin passcode<input type="password" className={cn(input, "mt-1")} value={value} onChange={(e) => setValue(e.target.value)} autoFocus /></label>
          <Button variant="ghost" type="submit" className={cn(primary, "w-full")}>Unlock</Button>
        </form>
      )}
    </div>
  );
};

export default ControlCentre;
