import { describe, expect, it } from "vitest";
import { emptyState, recordResult, resolveMatches } from "./engine";
import { beginRaffle, randomOrder, revealTeam } from "./raffle";

const ready = () => {
  const state = emptyState();
  state.teams = state.teams.map((t) => ({ ...t, name: `Club ${t.number}` }));
  return state;
};
describe("raffle draw", () => {
  it("includes every one of the 32 teams once", () => {
    expect(randomOrder().sort((a, b) => a - b)).toEqual(Array.from({ length: 32 }, (_, i) => i + 1));
  });
  it("reveals one team per press and locks only after all 32", () => {
    let state = beginRaffle(ready(), Array.from({ length: 32 }, (_, i) => 32 - i));
    state = revealTeam(state);
    expect(state.raffleRevealed).toBe(1);
    expect(state.drawLocked).toBe(false);
    for (let i = 1; i < 32; i++) state = revealTeam(state);
    expect(state.drawLocked).toBe(true);
    expect(state.raffleRevealed).toBe(32);
    const first = resolveMatches(state).get("R1-01");
    expect([first?.teamA, first?.teamB]).toEqual([32, 31]);
    expect(() => revealTeam(state)).toThrow();
  });
  it("advances the raffled team, not the old sequential slot", () => {
    let state = beginRaffle(ready(), Array.from({ length: 32 }, (_, i) => 32 - i));
    for (let i = 0; i < 32; i++) state = revealTeam(state);
    state = recordResult(state, "R1-01", "A");
    expect(resolveMatches(state).get("C-R16-01")?.teamA).toBe(32);
    expect(resolveMatches(state).get("P-R16-01")?.teamA).toBe(31);
    expect(() => beginRaffle(state)).toThrow(/started/);
  });
  it("rejects incomplete or duplicate draw orders", () => {
    expect(() => beginRaffle(ready(), [1, 2])).toThrow();
    expect(() => beginRaffle(ready(), Array(32).fill(1))).toThrow();
  });
});