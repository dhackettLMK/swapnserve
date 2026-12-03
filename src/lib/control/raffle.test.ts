import { describe, expect, it } from "vitest";
import { emptyState, recordResult, resolveMatches } from "./engine";
import { beginRaffle, randomOrder, revealMatchup, revealTeam } from "./raffle";

const ready = () => {
  const state = emptyState();
  state.teams = state.teams.map((t) => ({ ...t, name: `Club ${t.number}` }));
  return state;
};
describe("raffle draw", () => {
  it("reveals two teams as one fixture per press and locks after 16 match-ups", () => {
    let state = beginRaffle(ready(), Array.from({ length: 32 }, (_, i) => 32 - i));
    for (let fixture = 1; fixture <= 16; fixture++) {
      state = revealMatchup(state);
      expect(state.raffleRevealed).toBe(fixture * 2);
      expect(state.drawLocked).toBe(fixture === 16);
    }
    const first = resolveMatches(state).get("R1-01");
    expect([first?.teamA, first?.teamB]).toEqual([32, 31]);
    expect(() => revealMatchup(state)).toThrow();
  });
  it("completes a saved half-revealed fixture without skipping its opponent", () => {
    const partial = revealTeam(beginRaffle(ready()));
    const resumed = revealMatchup(partial);
    expect(resumed.raffleRevealed).toBe(2);
    expect(resumed.drawOrder).toEqual(partial.drawOrder);
    expect(revealMatchup(resumed).raffleRevealed).toBe(4);
  });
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
describe("withdrawn teams in the raffle", () => {
  it("never pairs two n/a teams, in Round 1 or the Plate", async () => {
    const { withdrawnClash } = await import("./engine");
    const s = ready(); s.teams[30].name = "n/a"; s.teams[31].name = "n/aa";
    for (let i = 0; i < 200; i++) {
      const st = beginRaffle(s);
      expect(withdrawnClash(s, st.drawOrder!)).toBe(false);
    }
    expect(() => beginRaffle(s, Array.from({ length: 32 }, (_, i) => i + 1))).toThrow(/withdrawn/);
  });
});
