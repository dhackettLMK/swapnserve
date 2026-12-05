import { describe, expect, it } from "vitest";
import {
  MATCHES, buildSchedule, champions, correctResult, downstreamCompleted, drawProblems, emptyState,
  generateDraw, recordResult, resolveMatches, startDate, unlockDraw, type ControlState,
} from "./engine";

const T0 = new Date("2026-12-12T12:00:00");

function registered(): ControlState {
  const s = emptyState();
  s.eventDate = "2026-12-12";
  s.teams = s.teams.map((t) => ({ ...t, name: `Team ${t.number} FC` }));
  return s;
}
const drawn = () => generateDraw(registered(), T0);

/** Plays every match in running order; team A always wins unless `pick` says otherwise. */
function playAll(s: ControlState, pick: (id: string) => "A" | "B" = () => "A"): ControlState {
  for (const m of MATCHES) s = recordResult(s, m.id, pick(m.id), "normal", T0);
  return s;
}

const fx = (s: ControlState, id: string) => { const m = resolveMatches(s).get(id)!; return [m.teamA, m.teamB]; };

describe("registration and draw", () => {
  it("requires all 32 teams", () => {
    const s = registered();
    s.teams[31].name = "";
    expect(drawProblems(s)[0]).toMatch("31/32");
    expect(() => generateDraw(s)).toThrow();
  });
  it("blocks unapproved duplicate names", () => {
    const s = registered();
    s.teams[1].name = "Team 1 fc";
    expect(() => generateDraw(s)).toThrow(/Duplicate/);
    s.teams[1].duplicateApproved = true;
    expect(() => generateDraw(s)).not.toThrow();
  });
  it("has 46 matches: 16 Round 1 and 15 per competition", () => {
    expect(MATCHES).toHaveLength(46);
    expect(MATCHES.filter((m) => m.competition === "R1")).toHaveLength(16);
    expect(MATCHES.filter((m) => m.competition === "Cup")).toHaveLength(15);
    expect(MATCHES.filter((m) => m.competition === "Plate")).toHaveLength(15);
  });
  it("pairs Team 1 v 2 through Team 31 v 32", () => {
    const s = drawn();
    expect(fx(s, "R1-01")).toEqual([1, 2]);
    expect(fx(s, "R1-09")).toEqual([17, 18]);
    expect(fx(s, "R1-16")).toEqual([31, 32]);
  });
  it("cannot unlock once a result exists", () => {
    const s = recordResult(drawn(), "R1-01", "A", "normal", T0);
    expect(() => unlockDraw(s)).toThrow();
  });
});

describe("progression", () => {
  it("sends Round 1 winners to the Cup and losers to the Plate", () => {
    let s = drawn();
    s = recordResult(s, "R1-01", "A", "normal", T0); // 1 beats 2
    s = recordResult(s, "R1-09", "B", "normal", T0); // 18 beats 17
    expect(fx(s, "C-R16-01")).toEqual([1, 18]);
    expect(fx(s, "P-R16-01")).toEqual([2, 17]);
  });
  it("puts exactly 16 different teams in each competition, none in both", () => {
    const s = playAll(drawn(), (id) => (id.endsWith("3") ? "B" : "A"));
    const r = resolveMatches(s);
    const teamsIn = (c: string) => new Set(MATCHES.filter((m) => m.competition === c && m.stage === "R16").flatMap((m) => [r.get(m.id)!.teamA, r.get(m.id)!.teamB]));
    const cup = teamsIn("Cup"); const plate = teamsIn("Plate");
    expect(cup.size).toBe(16); expect(plate.size).toBe(16);
    expect([...cup].filter((t) => plate.has(t))).toEqual([]);
  });
  it("follows the quarter-final, semi-final and final mapping", () => {
    const s = playAll(drawn());
    // A always wins: R1 winners are odd teams 1..31; C-R16-0k = 2k-1 v 2k+15
    expect(fx(s, "C-QF-01")).toEqual([1, 3]);
    expect(fx(s, "C-QF-04")).toEqual([13, 15]);
    expect(fx(s, "C-SF-02")).toEqual([9, 13]);
    expect(fx(s, "C-F")).toEqual([1, 9]);
    expect(fx(s, "P-F")).toEqual([2, 10]);
    expect(champions(s)).toEqual({ cup: 1, cupRunnerUp: 9, plate: 2, plateRunnerUp: 10 });
  });
  it("gives every team at least two matches", () => {
    const s = playAll(drawn(), (id) => (id.length % 2 ? "A" : "B"));
    const r = [...resolveMatches(s).values()];
    for (let t = 1; t <= 32; t++) expect(r.filter((m) => m.teamA === t || m.teamB === t).length).toBeGreaterThanOrEqual(2);
  });
  it("refuses a second result for the same match", () => {
    const s = recordResult(drawn(), "R1-01", "A", "normal", T0);
    expect(() => recordResult(s, "R1-01", "B")).toThrow();
  });
});

describe("result corrections", () => {
  it("reverses a winner and reopens downstream fixtures", () => {
    let s = drawn();
    s = recordResult(s, "R1-01", "A", "normal", T0);
    s = recordResult(s, "R1-09", "A", "normal", T0);
    s = recordResult(s, "C-R16-01", "A", "normal", T0); // team 1 wins
    expect(downstreamCompleted(s, "R1-01")).toEqual(["C-R16-01", "P-R16-01"].filter((id) => s.results[id]));
    const { state, reopened } = correctResult(s, "R1-01", T0);
    expect(reopened).toContain("C-R16-01");
    const fixed = recordResult(state, "R1-01", "B", "normal", T0);
    expect(fx(fixed, "C-R16-01")).toEqual([2, 17]);
    expect(fx(fixed, "P-R16-01")).toEqual([1, 18]);
    // No team in two live fixtures in the same stage
    const r = resolveMatches(fixed);
    expect(r.get("C-R16-01")!.result).toBeUndefined();
  });
});

describe("scheduling", () => {
  it("kicks off Round 1 every 6 minutes from 3pm and finishes with the final and half-time", () => {
    const s = drawn();
    const sch = buildSchedule(s);
    const hm = (d: Date) => d.toTimeString().slice(0, 5);
    expect(hm(startDate(s))).toBe("15:00");
    expect(hm(sch[1].plannedKickoff)).toBe("15:06");
    expect(hm(sch[15].plannedKickoff)).toBe("16:30");
    expect(hm(sch[15].estimatedEnd)).toBe("16:36");
    expect(sch[16].id).toBe("C-R16-01");
    expect(sch[17].id).toBe("P-R16-01");
    expect(sch.slice(-2).map((m) => m.id)).toEqual(["P-F", "C-F"]);
    expect(hm(sch[45].estimatedEnd)).toBe("20:48");
  });
  it("pushes later kick-offs back when a match starts late", () => {
    const s = drawn();
    const late = new Date("2026-12-12T15:05:00").getTime();
    const sch = buildSchedule(s, late);
    expect(sch[0].delayedMin).toBe(5);
    expect(sch[1].estimatedKickoff.toTimeString().slice(0, 5)).toBe("15:11");
  });
});

describe("withdrawn teams", () => {
  const withNa = () => {
    const s = drawn();
    s.teams[30].name = "n/a"; s.teams[31].name = "n/aa";
    return s;
  };
  it("refuses a draw where two n/a teams meet", () => {
    const s = withNa(); s.drawLocked = false;
    expect(() => generateDraw(s)).toThrow(/withdrawn/);
  });
  it("gives the real opponent a bye that uses no pitch time", () => {
    const s = drawn(); s.teams[1].name = "N/A";
    const r = resolveMatches(s).get("R1-01")!;
    expect(r.winner).toBe(1);
    expect(r.result?.method).toBe("walkover");
    const sch = buildSchedule(s);
    expect(sch[0].bye).toBe(true);
    expect(sch[1].plannedKickoff.toTimeString().slice(0, 5)).toBe("15:00");
  });
});

describe("organiser re-pairing", () => {
  it("re-pairs a Plate tie from chosen feeders", () => {
    const s = drawn();
    for (let i = 1; i <= 16; i++) s.results[`R1-${String(i).padStart(2, "0")}`] = { winner: 2 * i - 1, method: "normal", recordedAt: "" };
    s.sourceOverrides = { "P-R16-01": { b: { kind: "loser", match: "R1-02" } } };
    const r = resolveMatches(s).get("P-R16-01")!;
    expect([r.teamA, r.teamB]).toEqual([2, 4]);
  });
  it("two withdrawn places carry a withdrawn place forward so later rounds still give a bye", () => {
    const s = drawn();
    for (let i = 1; i <= 16; i++) s.results[`R1-${String(i).padStart(2, "0")}`] = { winner: 2 * i - 1, method: "normal", recordedAt: "" };
    s.teams[1].withdrawn = true; s.teams[17].withdrawn = true; // losers of R1-01 and R1-09
    const p = resolveMatches(s).get("P-R16-01")!;
    expect(p.result?.method).toBe("walkover");
    expect(p.winner).toBe(2);
  });
});
