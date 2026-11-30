import { summariseTeam } from "./teamStatus";

export type AdminDataRow = Record<string, unknown>;

/** Every private table represented in the organiser export. */
export interface AdminExportData {
  exported_at: string;
  teams: AdminDataRow[];
  players: AdminDataRow[];
  payments: AdminDataRow[];
  volunteer_applications: AdminDataRow[];
  volunteer_proposals: AdminDataRow[];
  cup_waitlist: AdminDataRow[];
  tournament: AdminDataRow[];
  groups: AdminDataRow[];
  group_teams: AdminDataRow[];
  matches: AdminDataRow[];
}

export interface AdminExportExtras {
  insights?: unknown;
  money?: unknown;
  moneyError?: string;
}

export interface AdminExportFile {
  name: string;
  contents: string;
  type: "text/csv;charset=utf-8" | "application/json;charset=utf-8" | "text/plain;charset=utf-8";
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const list = (value: unknown) =>
  Array.isArray(value) ? value.map(text).filter(Boolean) : [];
const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
const joined = (values: string[]) => unique(values).join("; ");

/** Prevent spreadsheet apps from executing user-entered cells as formulae. */
function safeCell(value: unknown): string {
  let cell: string;
  if (value == null) cell = "";
  else if (Array.isArray(value) || typeof value === "object") cell = JSON.stringify(value);
  else cell = String(value);
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return `"${cell.replace(/"/g, '""')}"`;
}

/** CSV with every column present in the data, including columns added later. */
export function tableCsv(rows: AdminDataRow[], preferredColumns: string[] = []): string {
  const discovered = rows.flatMap((row) => Object.keys(row));
  const columns = [...new Set([...preferredColumns, ...discovered])];
  if (columns.length === 0) return "";
  return [
    columns.map(safeCell).join(","),
    ...rows.map((row) => columns.map((column) => safeCell(row[column])).join(",")),
  ].join("\r\n");
}

interface Contact {
  name: string;
  email: string;
  phone: string;
  groups: string[];
  teams: string[];
  teamPayment: string[];
  roles: string[];
  availability: string[];
  ageGroups: string[];
  gardaVetting: string[];
  dates: string[];
  sources: string[];
  skills: string[];
  proposals: string[];
  under18: boolean;
}

function contactCsvRows(data: AdminExportData): AdminDataRow[] {
  const contacts = new Map<string, Contact>();
  const teamById = new Map(data.teams.map((team) => [text(team.id), team]));
  const teamPayment = new Map<string, string>();
  for (const team of data.teams) {
    const id = text(team.id);
    const summary = summariseTeam(
      team,
      data.players.filter((player) => text(player.team_id) === id),
      data.payments.filter((payment) => text(payment.team_id) === id).map((payment) => ({
        status: text(payment.status),
        amount_cents: Number(payment.amount_cents) || 0,
      })),
    );
    teamPayment.set(
      id,
      `${summary.status === "registered" ? "Fully registered" : summary.status === "collecting" ? "Part-paid" : "Not paid"}: €${(summary.paidCents / 100).toFixed(2)} of €70.00; ${summary.rosterCount}/7 named players`,
    );
  }

  const add = (row: AdminDataRow, details: Partial<Contact> & { groups: string[] }) => {
    const email = text(row.email).toLowerCase();
    if (!email) return;
    const current = contacts.get(email) ?? {
      name: "", email, phone: "", groups: [], teams: [], teamPayment: [], roles: [],
      availability: [], ageGroups: [], gardaVetting: [], dates: [], sources: [], skills: [],
      proposals: [], under18: false,
    };
    current.name ||= text(row.full_name) || text(row.captain_name);
    current.phone ||= text(row.phone) || text(row.captain_phone);
    current.groups.push(...details.groups);
    current.teams.push(...(details.teams ?? []));
    current.teamPayment.push(...(details.teamPayment ?? []));
    current.roles.push(...(details.roles ?? []));
    current.availability.push(...(details.availability ?? []));
    current.ageGroups.push(...(details.ageGroups ?? []));
    current.gardaVetting.push(...(details.gardaVetting ?? []));
    current.dates.push(...(details.dates ?? []));
    current.sources.push(...(details.sources ?? []));
    current.skills.push(...(details.skills ?? []));
    current.proposals.push(...(details.proposals ?? []));
    current.under18 ||= Boolean(details.under18);
    contacts.set(email, current);
  };

  for (const team of data.teams) {
    const id = text(team.id);
    add(
      { ...team, email: team.captain_email },
      {
        groups: ["Team captain"], teams: [text(team.name)],
        teamPayment: [teamPayment.get(id) ?? ""], dates: [text(team.created_at)],
      },
    );
  }

  for (const player of data.players) {
    const team = teamById.get(text(player.team_id));
    const groups = ["Team player"];
    if (player.is_captain) groups.push("Team captain");
    if (player.is_solo) groups.push("Individual sign-up");
    add(player, {
      groups, teams: [text(team?.name)], teamPayment: [teamPayment.get(text(player.team_id)) ?? ""],
      dates: [text(player.created_at)], sources: [text(player.signup_source)],
    });
  }

  for (const volunteer of data.volunteer_applications) {
    const ageGroup = text(volunteer.age_group);
    add(volunteer, {
      groups: ["Volunteer"], roles: list(volunteer.roles), availability: list(volunteer.availability),
      ageGroups: [ageGroup], gardaVetting: [text(volunteer.garda_vetting)],
      dates: [text(volunteer.created_at)], sources: [text(volunteer.referral)],
      skills: [text(volunteer.skills)], under18: ageGroup.toLowerCase().includes("under"),
    });
  }

  for (const proposal of data.volunteer_proposals) {
    const ageGroup = text(proposal.age_group);
    add(proposal, {
      groups: ["Idea proposer"], ageGroups: [ageGroup], dates: [text(proposal.created_at)],
      skills: [text(proposal.skills)], proposals: [text(proposal.proposal)],
      under18: ageGroup.toLowerCase().includes("under"),
    });
  }

  for (const entry of data.cup_waitlist) {
    add(entry, {
      groups: ["Cup waiting list"], teams: [text(entry.team_name)], dates: [text(entry.created_at)],
    });
  }

  return [...contacts.values()]
    .sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email))
    .map((contact) => ({
      Name: contact.name,
      Email: contact.email,
      Phone: contact.phone,
      "Contact groups": joined(contact.groups),
      Teams: joined(contact.teams),
      "Team payment": joined(contact.teamPayment),
      "Volunteer roles": joined(contact.roles),
      Availability: joined(contact.availability),
      "Age group": joined(contact.ageGroups),
      "Garda vetting": joined(contact.gardaVetting),
      "Latest sign-up": unique(contact.dates).sort().at(-1) ?? "",
      "Sign-up sources": joined(contact.sources),
      Skills: joined(contact.skills),
      Proposal: joined(contact.proposals),
      "Safeguarding note": contact.under18 ? "Under 18: involve a parent or guardian" : "",
      "Email check": /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email) ? "" : "Check this email address before sending",
    }));
}

/** Build human-friendly spreadsheets plus an unabridged JSON backup. */
export function buildAdminExport(data: AdminExportData, extras: AdminExportExtras = {}) {
  const contacts = contactCsvRows(data);
  const tables: Array<[string, AdminDataRow[]]> = [
    ["teams.csv", data.teams],
    ["players.csv", data.players],
    ["payments.csv", data.payments],
    ["volunteer-applications.csv", data.volunteer_applications],
    ["volunteer-proposals.csv", data.volunteer_proposals],
    ["cup-waiting-list.csv", data.cup_waitlist],
    ["tournaments.csv", data.tournament],
    ["groups.csv", data.groups],
    ["group-teams.csv", data.group_teams],
    ["matches.csv", data.matches],
  ];
  const files: AdminExportFile[] = [
    { name: "contacts.csv", contents: tableCsv(contacts), type: "text/csv;charset=utf-8" },
    {
      name: "email-list.txt",
      contents: contacts.map((contact) => text(contact.Email)).join("\n") + (contacts.length ? "\n" : ""),
      type: "text/plain;charset=utf-8",
    },
    ...tables.map(([name, rows]) => ({ name, contents: tableCsv(rows), type: "text/csv;charset=utf-8" as const })),
    {
      name: "all-admin-data.json",
      contents: JSON.stringify({ ...data, insights: extras.insights ?? null, money: extras.money ?? null }, null, 2),
      type: "application/json;charset=utf-8",
    },
  ];
  if (extras.money && typeof extras.money === "object" && "transactions" in extras.money) {
    const transactions = (extras.money as { transactions?: unknown }).transactions;
    if (Array.isArray(transactions)) {
      files.push({ name: "money-transactions.csv", contents: tableCsv(transactions), type: "text/csv;charset=utf-8" });
    }
  }
  const readme = [
    "Swap'N'Serve private admin export",
    `Prepared: ${data.exported_at}`,
    "",
    `${contacts.length} unique email contacts are in contacts.csv and email-list.txt.`,
    "Upload contacts.csv to Claude to draft personalised emails. Use email-list.txt for a simple address list.",
    "The other CSV files contain the full records shown in admin. all-admin-data.json is the complete backup.",
    extras.moneyError ? `Money transactions could not be included: ${extras.moneyError}` : "Money transactions and balances are included where available.",
    "",
    "PRIVATE DATA: this ZIP contains contact details, payment records and private team links. Store it securely and delete it when no longer needed.",
    "Only contact people about the activity they signed up for. Check your lawful basis before sending marketing email.",
    "For volunteers under 18, involve a parent or guardian. Claude drafts should be reviewed by a person before anything is sent.",
  ].join("\n");
  files.push({ name: "README.txt", contents: readme, type: "text/plain;charset=utf-8" });
  return { files, contactCount: contacts.length };
}
