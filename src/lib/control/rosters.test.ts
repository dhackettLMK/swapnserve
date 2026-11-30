import { describe, expect, it } from "vitest";
import { namedPlayers, squadForTeam, type RegisteredSquad } from "./rosters";

const squads: RegisteredSquad[] = [
  { id: "favdan", name: "FavDan FC", captain: "Captain", registered: true, players: ["Player One", "Darren Dazie", "  "] },
  { id: "plot", name: "Plot Armour FC", captain: "Captain", registered: true, players: ["Velli Valentino"] },
];
describe("named tournament squads", () => {
  it("shows every named player of the selected team, without blank prepaid slots", () => {
    expect(namedPlayers({ number: 7, name: "FavDan FC", captain: "" }, squads)).toEqual(["Player One", "Darren Dazie"]);
  });
  it("uses the imported ID even after a tournament team is renamed", () => {
    expect(namedPlayers({ number: 3, name: "Renamed team", captain: "", registrationId: "plot" }, squads)).toEqual(["Velli Valentino"]);
  });
  it("never assigns another squad when a linked registration is absent", () => {
    expect(squadForTeam({ number: 1, name: "FavDan FC", captain: "", registrationId: "deleted" }, squads)).toBeUndefined();
  });
  it("does not guess between duplicate manually entered team names", () => {
    expect(namedPlayers({ number: 1, name: "favdan fc", captain: "" }, [...squads, { ...squads[0], id: "duplicate" }])).toEqual([]);
  });
});