import type { TeamEntry } from "./engine";

export interface RegisteredSquad {
  id: string;
  name: string;
  captain: string;
  registered: boolean;
  players: string[];
}

/** Legacy manually entered teams match only one exact name; imported teams use their stable ID. */
export function squadForTeam(team: TeamEntry | undefined, squads: RegisteredSquad[]): RegisteredSquad | undefined {
  if (!team) return undefined;
  if (team.registrationId) return squads.find((s) => s.id === team.registrationId);
  const matches = squads.filter((s) => s.name.trim().toLocaleLowerCase("en-IE") === team.name.trim().toLocaleLowerCase("en-IE"));
  return matches.length === 1 ? matches[0] : undefined;
}

export function namedPlayers(team: TeamEntry | undefined, squads: RegisteredSquad[]): string[] {
  return (squadForTeam(team, squads)?.players ?? []).map((name) => name.trim()).filter(Boolean);
}