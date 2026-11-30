import { describe, expect, it } from "vitest";
import { emptyState, generateDraw, recordResult, resetTournament, type ControlState } from "./engine";
import { beginRaffle, revealTeam } from "./raffle";

function active(): ControlState {
  let state = emptyState();
  state.teams = state.teams.map((team) => ({ ...team, name: `Club ${team.number}`, captain: `Captain ${team.number}`, registrationId: `id-${team.number}` }));
  state = recordResult(generateDraw(state), "R1-01", "A");
  return { ...state, tournamentPaused: true, drawOrder: Array.from({ length: 32 }, (_, i) => i + 1), raffleRevealed: 32, timing: { "R1-01": { startedAt: "2026-12-12T15:00:00Z", overrideKickoff: "2026-12-12T15:05:00Z" } } };
}

describe("tournament testing reset", () => {
  it("clears all draw, raffle, result, timing, pause and history data even after matches start", () => {
    const reset = resetTournament(active());
    expect(reset.drawLocked).toBe(false);
    expect(reset.drawGeneratedAt).toBeUndefined();
    expect(reset.drawOrder).toBeUndefined();
    expect(reset.raffleRevealed).toBeUndefined();
    expect(reset.results).toEqual({});
    expect(reset.timing).toEqual({});
    expect(reset.tournamentPaused).toBeUndefined();
    expect(reset.history).toEqual([]);
  });
  it("keeps all 32 teams, captains and registration links by default and permits another raffle", () => {
    const before = active();
    const reset = resetTournament(before);
    expect(reset.teams).toEqual(before.teams);
    expect(reset.teams).not.toBe(before.teams);
    expect(revealTeam(beginRaffle(reset)).raffleRevealed).toBe(1);
    expect(before.results["R1-01"].winner).toBe(1);
  });
  it("optionally clears only the Control Centre team list to 32 empty places", () => {
    const reset = resetTournament(active(), false);
    expect(reset.teams).toEqual(Array.from({ length: 32 }, (_, i) => ({ number: i + 1, name: "", captain: "" })));
    expect(() => generateDraw(reset)).toThrow(/0\/32/);
  });
  it("preserves event date and first kick-off", () => {
    const reset = resetTournament({ ...active(), eventDate: "2026-12-12", startTime: "16:30" }, false);
    expect(reset.eventDate).toBe("2026-12-12");
    expect(reset.startTime).toBe("16:30");
  });
});