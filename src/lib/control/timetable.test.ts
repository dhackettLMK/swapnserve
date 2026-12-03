import { describe, expect, it } from "vitest";
import { buildSchedule, emptyState } from "./engine";
import { finishPace, paceLabel } from "./timetable";

describe("timetable pace", () => {
  const planned = new Date("2026-12-12T15:00:00");
  it("reports on pace at the planned time", () => {
    expect(paceLabel(planned, new Date("2026-12-12T15:00:00"))).toBe("On pace");
  });
  it("compares a late kick-off against the unchanged planned time", () => {
    const state = { ...emptyState(), eventDate: "2026-12-12", startTime: "15:00" };
    const schedule = buildSchedule(state, new Date("2026-12-12T15:05:00").getTime());
    expect(schedule[1].plannedKickoff.toTimeString().slice(0, 5)).toBe("15:06");
    expect(paceLabel(schedule[1].plannedKickoff, schedule[1].estimatedKickoff)).toBe("5 min behind");
    expect(finishPace(schedule)?.label).toBe("5 min behind");
  });
  it("reports an early kick-off as ahead", () => {
    expect(paceLabel(planned, new Date("2026-12-12T14:57:00"))).toBe("3 min ahead");
  });
});