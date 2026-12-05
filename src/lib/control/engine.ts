// Swap'N'Serve Tournament Control Centre: deterministic progression engine.
// Fixtures are a fixed graph of match IDs; teams are never typed into later
// rounds. Every slot is resolved from the winner or loser of a feeder match, so
// one result (or correction) updates everything downstream automatically.

export type Competition = "R1" | "Cup" | "Plate";
export type Stage = "R1" | "R16" | "QF" | "SF" | "F";
export type Side = "A" | "B";
export type Source = { kind: "team"; team: number } | { kind: "winner" | "loser"; match: string };

export interface MatchDef {
  id: string;
  competition: Competition;
  stage: Stage;
  /** 1-based position within its stage and competition. */
  index: number;
  a: Source;
  b: Source;
  durationMin: number;
  /** Match receiving this fixture's winner (and loser, for Round 1). */
  winnerTo?: string;
  loserTo?: string;
}

export interface TeamEntry {
  number: number;
  name: string;
  captain: string;
  /** Links a named squad without changing stable tournament numbering or draw order. */
  registrationId?: string;
  /** Organiser approved a name that matches another entry. */
  duplicateApproved?: boolean;
  /** Pulled out after the draw: keeps their name and past results, gives future opponents a bye. */
  withdrawn?: boolean;
}

export interface MatchResult {
  /** Team number of the winner, so a stale result can be detected after a correction. */
  winner: number;
  method: "normal" | "penalties" | "walkover";
  recordedAt: string;
}

export interface MatchTiming {
  startedAt?: string;
  completedAt?: string;
  pausedMs?: number;
  pausedAt?: string;
  /** Manual kick-off override, ISO time. */
  overrideKickoff?: string;
  pitchReady?: boolean;
}

export interface HistoryEntry { at: string; text: string }

export interface ControlState {
  teams: TeamEntry[];
  drawLocked: boolean;
  drawGeneratedAt?: string;
  /** Raffle order maps opening fixture slots to stable team numbers. */
  drawOrder?: number[];
  raffleRevealed?: number;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  tournamentPaused?: boolean;
  results: Record<string, MatchResult>;
  timing: Record<string, MatchTiming>;
  history: HistoryEntry[];
  /** Organiser re-pairings: replaces a fixture's feeder sources without moving teams by hand. */
  sourceOverrides?: Record<string, { a?: Source; b?: Source }>;
}

export const TEAM_COUNT = 32;
export const CHANGEOVER_MIN = 0;
/** Half-time break added to the final's slot (not to its playing clock). */
export const FINAL_HALF_TIME_MIN = 2;
/** Minutes a fixture occupies the pitch, including any half-time break. */
export const slotMin = (d: MatchDef) => d.durationMin + (d.stage === "F" ? FINAL_HALF_TIME_MIN : 0);

/** Withdrawn places are entered as "n/a" (or variants like "n/aa", "N/A"). */
export const isWithdrawnName = (name: string) => /^\s*n\s*\/?\s*a+\s*$/i.test(name);
export const isWithdrawn = (state: ControlState, n: number | null) =>
  n != null && (!!state.teams[n - 1]?.withdrawn || isWithdrawnName(state.teams[n - 1]?.name ?? ""));
export const STAGE_DURATION: Record<Stage, number> = { R1: 6, R16: 8, QF: 8, SF: 8, F: 12 };
export const STAGE_LABEL: Record<Stage, string> = {
  R1: "Round 1",
  R16: "Round of 16",
  QF: "Quarter-final",
  SF: "Semi-final",
  F: "Final",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const r1Id = (i: number) => `R1-${pad(i)}`;
const prefix = (c: "Cup" | "Plate") => (c === "Cup" ? "C" : "P");
export const koId = (c: "Cup" | "Plate", stage: Exclude<Stage, "R1">, i: number) =>
  stage === "F" ? `${prefix(c)}-F` : `${prefix(c)}-${stage}-${pad(i)}`;

function buildDefs(): MatchDef[] {
  const defs: MatchDef[] = [];
  for (let i = 1; i <= 16; i++) {
    defs.push({
      id: r1Id(i), competition: "R1", stage: "R1", index: i,
      a: { kind: "team", team: 2 * i - 1 }, b: { kind: "team", team: 2 * i },
      durationMin: STAGE_DURATION.R1,
    });
  }
  const comp = (c: "Cup" | "Plate"): Record<Stage, MatchDef[]> => {
    const feed = c === "Cup" ? "winner" : "loser";
    const r16 = Array.from({ length: 8 }, (_, k): MatchDef => ({
      id: koId(c, "R16", k + 1), competition: c, stage: "R16", index: k + 1,
      a: { kind: feed, match: r1Id(k + 1) }, b: { kind: feed, match: r1Id(k + 9) },
      durationMin: STAGE_DURATION.R16,
    }));
    const next = (stage: Exclude<Stage, "R1" | "R16">, prev: MatchDef[]) =>
      Array.from({ length: prev.length / 2 }, (_, k): MatchDef => ({
        id: koId(c, stage, k + 1), competition: c, stage, index: k + 1,
        a: { kind: "winner", match: prev[2 * k].id }, b: { kind: "winner", match: prev[2 * k + 1].id },
        durationMin: STAGE_DURATION[stage],
      }));
    const qf = next("QF", r16);
    const sf = next("SF", qf);
    const f = next("F", sf);
    return { R1: [], R16: r16, QF: qf, SF: sf, F: f };
  };
  const cup = comp("Cup");
  const plate = comp("Plate");
  // Running order: alternate Cup and Plate; finals are Plate then Cup.
  for (const stage of ["R16", "QF", "SF"] as const) {
    cup[stage].forEach((m, k) => defs.push(m, plate[stage][k]));
  }
  defs.push(plate.F[0], cup.F[0]);
  // Wire forward links from the sources.
  const byId = new Map(defs.map((d) => [d.id, d]));
  for (const d of defs) {
    for (const s of [d.a, d.b]) {
      if (s.kind === "team") continue;
      const feeder = byId.get(s.match)!;
      if (s.kind === "winner") feeder.winnerTo = d.id;
      else feeder.loserTo = d.id;
    }
  }
  return defs;
}

/** All 46 fixtures in running order. */
export const MATCHES: readonly MatchDef[] = buildDefs();
export const MATCH_BY_ID: ReadonlyMap<string, MatchDef> = new Map(MATCHES.map((m) => [m.id, m]));

export function emptyState(): ControlState {
  return {
    teams: Array.from({ length: TEAM_COUNT }, (_, i) => ({ number: i + 1, name: "", captain: "" })),
    drawLocked: false,
    eventDate: new Date().toISOString().slice(0, 10),
    startTime: "15:00",
    results: {},
    timing: {},
    history: [],
  };
}

/** Clears tournament activity only; registration records and payments are never changed. */
export function resetTournament(state: ControlState, keepTeams = true): ControlState {
  const fresh = emptyState();
  return {
    ...fresh,
    eventDate: state.eventDate,
    startTime: state.startTime,
    teams: keepTeams ? state.teams.map((team) => ({ ...team })) : fresh.teams,
  };
}

/** Coerces stored JSON into a complete state, tolerating older or partial rows. */
export function normaliseState(raw: unknown): ControlState {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<ControlState>;
  const teams = base.teams.map((t, i) => ({ ...t, ...(r.teams?.[i] ?? {}), number: i + 1 }));
  return {
    ...base,
    ...r,
    teams,
    results: r.results ?? {},
    timing: r.timing ?? {},
    history: r.history ?? [],
  };
}

// ------------------------------------------------------------ registration

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Team numbers whose name clashes with another entry and is not approved. */
export function duplicateTeams(teams: readonly TeamEntry[]): number[] {
  const seen = new Map<string, number[]>();
  for (const t of teams) {
    if (!t.name.trim()) continue;
    const k = norm(t.name);
    seen.set(k, [...(seen.get(k) ?? []), t.number]);
  }
  const out: number[] = [];
  for (const nums of seen.values()) {
    // The first entry keeps the name; each later entry needs explicit approval.
    for (const n of nums.slice(1)) if (!teams[n - 1].duplicateApproved) out.push(n);
  }
  return out.sort((a, b) => a - b);
}

export const registeredCount = (teams: readonly TeamEntry[]) => teams.filter((t) => t.name.trim()).length;

export function drawProblems(state: ControlState): string[] {
  const problems: string[] = [];
  const count = registeredCount(state.teams);
  if (count !== TEAM_COUNT) problems.push(`${count}/${TEAM_COUNT} teams registered. All 32 slots need a team name.`);
  const dups = duplicateTeams(state.teams);
  if (dups.length) problems.push(`Duplicate team names need approval: Team ${dups.join(", Team ")}.`);
  return problems;
}

const log = (s: ControlState, text: string, now: Date): HistoryEntry[] =>
  [{ at: now.toISOString(), text }, ...s.history].slice(0, 500);

/**
 * Withdrawn ("n/a") teams must never meet each other: not in Round 1, and not in
 * the Plate Round of 16 (losers of R1-k and R1-k+8 meet), so every one is a bye.
 */
export function withdrawnClash(state: ControlState, order: readonly number[]): boolean {
  const w = (slot: number) => isWithdrawn(state, order[slot] ?? slot + 1);
  for (let i = 0; i < 16; i++) {
    if (w(2 * i) && w(2 * i + 1)) return true;
  }
  for (let k = 0; k < 8; k++) {
    if ([2 * k, 2 * k + 1].some(w) && [2 * (k + 8), 2 * (k + 8) + 1].some(w)) return true;
  }
  return false;
}

export function generateDraw(state: ControlState, now = new Date()): ControlState {
  const problems = drawProblems(state);
  if (problems.length) throw new Error(problems[0]);
  if (state.drawLocked) throw new Error("The draw is already locked.");
  if (state.drawOrder && state.raffleRevealed !== TEAM_COUNT) throw new Error("Reveal all 32 teams before locking the raffle draw.");
  const order = state.drawOrder ?? Array.from({ length: TEAM_COUNT }, (_, i) => i + 1);
  if (withdrawnClash(state, order)) throw new Error("Two withdrawn (n/a) teams would play each other. Use Raffle Mode, or renumber so each n/a team faces a real team.");
  return { ...state, drawLocked: true, drawGeneratedAt: now.toISOString(), history: log(state, "Draw generated and locked", now) };
}

export function hasActivity(state: ControlState): boolean {
  return Object.keys(state.results).length > 0 || Object.values(state.timing).some((t) => t.startedAt);
}

export function unlockDraw(state: ControlState, now = new Date()): ControlState {
  if (hasActivity(state)) throw new Error("Matches have already started. Results must be cleared before the draw can be unlocked.");
  return { ...state, drawLocked: false, drawGeneratedAt: undefined, drawOrder: undefined, raffleRevealed: undefined, history: log(state, "Draw unlocked", now) };
}

// ------------------------------------------------------------- resolution

export interface ResolvedMatch extends MatchDef {
  teamA: number | null;
  teamB: number | null;
  winner: number | null;
  loser: number | null;
  result?: MatchResult;
}

/** Resolves every slot from the draw and results. Stale results are ignored. */
export function resolveMatches(state: ControlState): Map<string, ResolvedMatch> {
  const out = new Map<string, ResolvedMatch>();
  const slot = (s: Source): number | null => {
    if (!state.drawLocked) return null;
    if (s.kind === "team") return state.drawOrder?.[s.team - 1] ?? s.team;
    const m = out.get(s.match);
    return m ? (s.kind === "winner" ? m.winner : m.loser) : null;
  };
  // Defs are not topologically sorted by array order alone? They are: feeders always come earlier.
  for (const d of MATCHES) {
    const o = state.sourceOverrides?.[d.id];
    const teamA = slot(o?.a ?? d.a);
    const teamB = slot(o?.b ?? d.b);
    let res = state.results[d.id];
    // A withdrawn team gives its opponent a bye: the real team advances automatically.
    if (!res && teamA != null && teamB != null) {
      const wa = isWithdrawn(state, teamA), wb = isWithdrawn(state, teamB);
      if (wa !== wb) res = { winner: wa ? teamB : teamA, method: "walkover", recordedAt: "" };
      // Two withdrawn places: a withdrawn place carries on so the next round still resolves as a bye.
      else if (wa && wb) res = { winner: teamA, method: "walkover", recordedAt: "" };
    }
    const valid = res && teamA != null && teamB != null && (res.winner === teamA || res.winner === teamB);
    out.set(d.id, {
      ...d, teamA, teamB,
      winner: valid ? res!.winner : null,
      loser: valid ? (res!.winner === teamA ? teamB : teamA) : null,
      result: valid ? res : undefined,
    });
  }
  return out;
}

/** Drops results (and timings) that no longer match their resolved teams. */
export function pruneStale(state: ControlState): { state: ControlState; removed: string[] } {
  let current = state;
  const removed: string[] = [];
  for (;;) {
    const resolved = resolveMatches(current);
    const stale = Object.keys(current.results).filter((id) => !resolved.get(id)?.result);
    if (!stale.length) break;
    const results = { ...current.results };
    const timing = { ...current.timing };
    for (const id of stale) { delete results[id]; delete timing[id]; removed.push(id); }
    current = { ...current, results, timing };
  }
  // Clear un-resulted timings for matches whose teams are no longer both known.
  const resolved = resolveMatches(current);
  const timing = { ...current.timing };
  for (const [id, t] of Object.entries(timing)) {
    const m = resolved.get(id);
    if (m && !m.result && (m.teamA == null || m.teamB == null) && t.startedAt) delete timing[id];
  }
  return { state: { ...current, timing }, removed };
}

/** Completed matches downstream of `matchId` that a correction would reopen. */
export function downstreamCompleted(state: ControlState, matchId: string): string[] {
  const out: string[] = [];
  const visit = (id: string) => {
    const d = MATCH_BY_ID.get(id);
    if (!d) return;
    for (const next of [d.winnerTo, d.loserTo]) {
      if (!next) continue;
      if (state.results[next]) out.push(next);
      visit(next);
    }
  };
  visit(matchId);
  return out;
}

export const teamName = (state: ControlState, n: number | null) =>
  n == null ? "" : state.teams[n - 1]?.name.trim() || `Team ${n}`;

export function recordResult(
  state: ControlState,
  matchId: string,
  side: Side,
  method: MatchResult["method"] = "normal",
  now = new Date(),
): ControlState {
  const m = resolveMatches(state).get(matchId);
  if (!m) throw new Error("Unknown match.");
  if (m.teamA == null || m.teamB == null) throw new Error("Both teams must be confirmed before a result is recorded.");
  if (state.results[matchId]) throw new Error("This match already has a result. Use Correct result instead.");
  if (m.result?.method === "walkover") throw new Error("This is a bye against a withdrawn team. The other team goes through automatically.");
  const winner = side === "A" ? m.teamA : m.teamB;
  const t = state.timing[matchId] ?? {};
  const timing = {
    ...state.timing,
    [matchId]: { ...t, startedAt: t.startedAt ?? now.toISOString(), completedAt: t.completedAt ?? now.toISOString(), pausedAt: undefined },
  };
  return {
    ...state,
    results: { ...state.results, [matchId]: { winner, method, recordedAt: now.toISOString() } },
    timing,
    history: log(state, `${matchId}: ${teamName(state, winner)} beat ${teamName(state, side === "A" ? m.teamB : m.teamA)}${method === "penalties" ? " on penalties" : ""}`, now),
  };
}

/** Removes a result and reopens every downstream fixture it fed. */
export function correctResult(state: ControlState, matchId: string, now = new Date()): { state: ControlState; reopened: string[] } {
  if (!state.results[matchId]) throw new Error("This match has no result to correct.");
  const results = { ...state.results };
  delete results[matchId];
  const t = { ...(state.timing[matchId] ?? {}) };
  delete t.completedAt;
  const next = { ...state, results, timing: { ...state.timing, [matchId]: t } };
  const { state: pruned, removed } = pruneStale(next);
  return {
    state: { ...pruned, history: log(state, `${matchId}: result reversed${removed.length ? `, reopened ${removed.join(", ")}` : ""}`, now) },
    reopened: removed,
  };
}

// ----------------------------------------------------------------- timer

export function startMatch(state: ControlState, matchId: string, now = new Date()): ControlState {
  const m = resolveMatches(state).get(matchId);
  if (!m || m.teamA == null || m.teamB == null) throw new Error("Both teams must be confirmed before kick-off.");
  if (m.result) throw new Error("This match is already completed.");
  const t = state.timing[matchId] ?? {};
  if (t.startedAt) throw new Error("This match has already started.");
  return { ...state, timing: { ...state.timing, [matchId]: { ...t, startedAt: now.toISOString(), pausedMs: 0 } }, history: log(state, `${matchId} kicked off`, now) };
}

export function pauseMatch(state: ControlState, matchId: string, now = new Date()): ControlState {
  const t = state.timing[matchId];
  if (!t?.startedAt || t.pausedAt || t.completedAt) return state;
  return { ...state, timing: { ...state.timing, [matchId]: { ...t, pausedAt: now.toISOString() } } };
}

export function resumeMatch(state: ControlState, matchId: string, now = new Date()): ControlState {
  const t = state.timing[matchId];
  if (!t?.pausedAt) return state;
  const extra = now.getTime() - Date.parse(t.pausedAt);
  return { ...state, timing: { ...state.timing, [matchId]: { ...t, pausedAt: undefined, pausedMs: (t.pausedMs ?? 0) + extra } } };
}

export function endMatch(state: ControlState, matchId: string, now = new Date()): ControlState {
  const t = state.timing[matchId];
  if (!t?.startedAt || t.completedAt) return state;
  const resumed = resumeMatch(state, matchId, now);
  return { ...resumed, timing: { ...resumed.timing, [matchId]: { ...resumed.timing[matchId], completedAt: now.toISOString() } }, history: log(state, `${matchId} full time`, now) };
}

/** Milliseconds left on the clock (negative once over time). */
export function remainingMs(def: MatchDef, t: MatchTiming | undefined, now: number): number {
  const total = def.durationMin * 60_000;
  if (!t?.startedAt) return total;
  const end = t.completedAt ? Date.parse(t.completedAt) : now;
  const pausedNow = t.pausedAt && !t.completedAt ? now - Date.parse(t.pausedAt) : 0;
  return total - (end - Date.parse(t.startedAt) - (t.pausedMs ?? 0) - pausedNow);
}

// -------------------------------------------------------------- schedule

export type MatchStatus = "Awaiting teams" | "Ready" | "Next up" | "In progress" | "Completed";

export interface ScheduledMatch extends ResolvedMatch {
  plannedKickoff: Date;
  estimatedKickoff: Date;
  estimatedEnd: Date;
  status: MatchStatus;
  delayedMin: number;
  /** Walkover against a withdrawn team: no pitch time is used. */
  bye: boolean;
  timing: MatchTiming;
}

export function startDate(state: ControlState): Date {
  return new Date(`${state.eventDate}T${state.startTime}:00`);
}

const MIN = 60_000;

/** Sequential one-pitch schedule. With `now`, late starts push every later kick-off back. */
export function buildSchedule(state: ControlState, now?: number): ScheduledMatch[] {
  const resolved = resolveMatches(state);
  const start = startDate(state).getTime();
  let planned = start;
  let cursor = start;
  let nextUpAssigned = false;
  let firstPending = true;
  const out: ScheduledMatch[] = [];
  for (const d of MATCHES) {
    const m = resolved.get(d.id)!;
    const t = state.timing[d.id] ?? {};
    const plannedKickoff = planned;
    const bye = m.result?.method === "walkover";
    const slot = bye ? 0 : slotMin(d);
    if (!bye) planned += (slot + CHANGEOVER_MIN) * MIN;

    let kickoff = t.overrideKickoff ? Date.parse(t.overrideKickoff) : cursor;
    if (t.startedAt) kickoff = Date.parse(t.startedAt);
    else if (now != null && firstPending && !m.result) kickoff = Math.max(kickoff, now);
    const end = t.completedAt
      ? Date.parse(t.completedAt)
      : t.startedAt
        ? Math.max(now ?? 0, kickoff + slot * MIN + (t.pausedMs ?? 0))
        : kickoff + slot * MIN;
    if (!bye) cursor = end + CHANGEOVER_MIN * MIN;
    if (!m.result && !t.startedAt) firstPending = false;

    let status: MatchStatus;
    if (m.result) status = "Completed";
    else if (t.startedAt) status = "In progress";
    else if (m.teamA == null || m.teamB == null) status = "Awaiting teams";
    else if (!nextUpAssigned) { status = "Next up"; nextUpAssigned = true; }
    else status = "Ready";

    out.push({
      ...m,
      timing: t,
      bye,
      plannedKickoff: new Date(plannedKickoff),
      estimatedKickoff: new Date(kickoff),
      estimatedEnd: new Date(end),
      status,
      delayedMin: Math.max(0, Math.round((kickoff - plannedKickoff) / MIN)),
    });
  }
  return out;
}

export function setKickoffOverride(state: ControlState, matchId: string, iso: string | null, now = new Date()): ControlState {
  const t = { ...(state.timing[matchId] ?? {}) };
  if (iso) t.overrideKickoff = iso; else delete t.overrideKickoff;
  return { ...state, timing: { ...state.timing, [matchId]: t }, history: log(state, iso ? `${matchId} kick-off moved` : `${matchId} kick-off reset`, now) };
}

export function setPitchReady(state: ControlState, matchId: string, ready: boolean): ControlState {
  return { ...state, timing: { ...state.timing, [matchId]: { ...(state.timing[matchId] ?? {}), pitchReady: ready } } };
}

/** Human label for an unresolved slot, e.g. "Winner of R1-03". */
export function sourceLabel(s: Source): string {
  if (s.kind === "team") return `Team ${s.team}`;
  return `${s.kind === "winner" ? "Winner" : "Loser"} of ${s.match}`;
}

// ------------------------------------------------------------- standings

export function champions(state: ControlState) {
  const r = resolveMatches(state);
  const cf = r.get("C-F")!;
  const pf = r.get("P-F")!;
  return { cup: cf.winner, cupRunnerUp: cf.loser, plate: pf.winner, plateRunnerUp: pf.loser };
}

const PLACEMENT: Record<Stage, string> = { R1: "Round 1", R16: "Round of 16", QF: "Quarter-finalist", SF: "Semi-finalist", F: "Runner-up" };

export interface JourneyStep { matchId: string; label: string; outcome: "Won" | "Lost" | "To play" }

export function teamJourney(state: ControlState, team: number): { steps: JourneyStep[]; placement: string } {
  const resolved = resolveMatches(state);
  const steps: JourneyStep[] = [];
  let placement = "Still in contention";
  for (const m of resolved.values()) {
    if (m.teamA !== team && m.teamB !== team) continue;
    const label = m.competition === "R1" ? "Round 1" : `${m.competition} ${STAGE_LABEL[m.stage]}`;
    const outcome = m.winner == null ? "To play" : m.winner === team ? "Won" : "Lost";
    steps.push({ matchId: m.id, label, outcome });
    if (m.competition !== "R1" && outcome === "Lost") placement = `${m.competition} ${PLACEMENT[m.stage]}`;
    if (m.stage === "F" && outcome === "Won") placement = `${m.competition} Champions`;
  }
  return { steps, placement };
}

export function resultsCsv(state: ControlState): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [["Match", "Competition", "Round", "Team A", "Team B", "Winner", "Method", "Started", "Finished"]];
  for (const m of resolveMatches(state).values()) {
    const t = state.timing[m.id] ?? {};
    rows.push([m.id, m.competition === "R1" ? "Round 1" : m.competition, STAGE_LABEL[m.stage], teamName(state, m.teamA), teamName(state, m.teamB), teamName(state, m.winner), m.result?.method === "penalties" ? "Penalties" : m.result?.method === "walkover" ? "Bye (withdrawn opponent)" : m.result ? "Normal time" : "", t.startedAt ?? "", t.completedAt ?? ""]);
  }
  rows.push([]);
  rows.push(["Team number", "Team", "Final placement", "Journey"]);
  for (const t of state.teams) {
    const j = teamJourney(state, t.number);
    rows.push([String(t.number), teamName(state, t.number), j.placement, j.steps.map((s) => `${s.label}: ${s.outcome}`).join("; ")]);
  }
  return rows.map((r) => r.map((c) => esc(c)).join(",")).join("\n");
}
