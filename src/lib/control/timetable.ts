import { slotMin, type ScheduledMatch } from "./engine";

export const matchTime = (date: Date) => date.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });

/** Keep the original timetable as the benchmark, including when operators move a match. */
export function paceLabel(planned: Date, expected: Date): string {
  const difference = expected.getTime() - planned.getTime();
  const minutes = Math.ceil(Math.abs(difference) / 60_000);
  if (!minutes) return "On pace";
  return `${minutes} min ${difference > 0 ? "behind" : "ahead"}`;
}

export function finishPace(schedule: ScheduledMatch[]): { planned: Date; expected: Date; label: string } | null {
  const final = schedule.at(-1);
  if (!final) return null;
  const planned = new Date(final.plannedKickoff.getTime() + slotMin(final) * 60_000);
  return { planned, expected: final.estimatedEnd, label: paceLabel(planned, final.estimatedEnd) };
}