import { describe, expect, it } from "vitest";
import { buildAdminExport, tableCsv, type AdminExportData } from "./adminExport";

const data: AdminExportData = {
  exported_at: "2026-11-30T18:00:00.000Z",
  teams: [{
    id: "team-1", name: "Test FC", captain_name: "Alex Example", captain_email: "ALEX@example.com",
    captain_phone: "0800000000", created_at: "2026-11-01T10:00:00.000Z", private_note: "keep in full backup",
  }],
  players: [{
    id: "player-1", team_id: "team-1", full_name: "Alex Example", email: "alex@example.com",
    phone: "0800000000", is_captain: true, is_solo: false, created_at: "2026-11-01T10:01:00.000Z",
    signup_source: "hero",
  }],
  payments: [{ id: "payment-1", team_id: "team-1", amount_cents: 7000, status: "paid", created_at: "2026-11-01T10:02:00.000Z" }],
  volunteer_applications: [{
    id: "volunteer-1", full_name: "Sam Example", email: "sam@example.com", phone: "0811111111",
    age_group: "Under 18", roles: ["Food Team", "Events & Logistics"], availability: ["Weekends"],
    garda_vetting: "No", skills: "Organising", created_at: "2026-11-15T10:00:00.000Z",
  }],
  volunteer_proposals: [],
  cup_waitlist: [{ id: "wait-1", full_name: "Jordan Example", email: "jordan@example.com", phone: "0822222222", team_name: "Waiting FC", created_at: "2026-11-20T10:00:00.000Z" }],
  tournament: [], groups: [], group_teams: [], matches: [],
};

describe("admin export", () => {
  it("deduplicates captain and player records while retaining both contact groups", () => {
    const result = buildAdminExport(data);
    expect(result.contactCount).toBe(3);
    const contacts = result.files.find((file) => file.name === "contacts.csv")?.contents ?? "";
    expect(contacts.match(/alex@example\.com/g)).toHaveLength(1);
    expect(contacts).toContain("Team captain; Team player");
    expect(contacts).toContain("Fully registered: €70.00 of €70.00; 1/7 named players");
    expect(result.files.find((file) => file.name === "email-list.txt")?.contents.split("\n").filter(Boolean)).toHaveLength(3);
  });

  it("includes waiting-list contacts and flags under-18 volunteers for safeguarding", () => {
    const contacts = buildAdminExport(data).files.find((file) => file.name === "contacts.csv")?.contents ?? "";
    expect(contacts).toContain("Cup waiting list");
    expect(contacts).toContain("Waiting FC");
    expect(contacts).toContain("Under 18: involve a parent or guardian");
    expect(contacts).toContain("Food Team; Events & Logistics");
  });

  it("escapes spreadsheet formulae and preserves quotes", () => {
    const csv = tableCsv([{ name: "=HYPERLINK(\"https://example.com\")", note: "He said \"yes\"" }]);
    expect(csv).toContain("\"'=HYPERLINK(\"\"https://example.com\"\")\"");
    expect(csv).toContain("\"He said \"\"yes\"\"\"");
  });

  it("includes complete records, money transactions and privacy guidance", () => {
    const result = buildAdminExport(data, {
      insights: { visitors: { pageViews: 12 } },
      money: { transactions: [{ id: "txn-1", amount: 1000, fee: 49, net: 951 }], available: 951 },
    });
    const backup = result.files.find((file) => file.name === "all-admin-data.json")?.contents ?? "";
    expect(backup).toContain("private_note");
    expect(backup).toContain("pageViews");
    expect(result.files.some((file) => file.name === "money-transactions.csv")).toBe(true);
    expect(result.files.find((file) => file.name === "README.txt")?.contents).toContain("Store it securely");
  });
});
