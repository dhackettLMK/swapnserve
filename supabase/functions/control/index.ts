// Tournament Control Centre store. Organiser-only (ADMIN_TOKEN passcode).
// The progression engine runs in the browser; this function persists the whole
// tournament state with optimistic versioning so concurrent operators never
// silently overwrite each other.
import { z } from "npm:zod@3.23.8";
import { json, preflight } from "../_shared/cors.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { registeredTeamIds } from "../_shared/registeredTeams.ts";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("get") }),
  z.object({ action: z.literal("registered-teams") }),
  z.object({
    action: z.literal("save"),
    expected_version: z.number().int().min(0),
    state: z.record(z.unknown()),
  }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  const adminToken = Deno.env.get("ADMIN_TOKEN");
  if (!adminToken) return json({ error: "Admin is not configured." }, 503);
  if (req.headers.get("x-admin-token") !== adminToken) return json({ error: "Not authorised." }, 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid request.", fields: parsed.error.flatten().fieldErrors }, 400);
  const body = parsed.data;
  const supabase = supabaseAdmin();

  try {
    if (body.action === "get") {
      const { data } = await supabase.from("control_centre").select("state, version, updated_at").eq("id", "main").maybeSingle();
      return json(data ?? { state: null, version: 0, updated_at: null });
    }

    if (body.action === "registered-teams") {
      const [{ data: teams, error: teamsError }, { data: payments, error: paymentsError }, { data: players, error: playersError }] = await Promise.all([
        supabase.from("teams").select("id, name, status, captain_name, created_at").order("created_at"),
        supabase.from("payments").select("team_id, amount_cents, status, covers_player_ids, player_id"),
        supabase.from("players").select("team_id, full_name, created_at").order("created_at"),
      ]);
      if (teamsError || paymentsError || playersError) throw teamsError ?? paymentsError ?? playersError;
      const ids = new Set(registeredTeamIds(teams ?? [], (payments ?? []) as never));
      return json({
        teams: (teams ?? []).map((t) => ({
          id: t.id, name: t.name, captain: t.captain_name, registered: ids.has(t.id),
          players: (players ?? []).filter((p) => p.team_id === t.id && p.full_name?.trim()).map((p) => p.full_name.trim()),
        })),
      });
    }

    const size = JSON.stringify(body.state).length;
    if (size > 500_000) return json({ error: "Tournament data is too large." }, 400);

    const { data: current } = await supabase.from("control_centre").select("version").eq("id", "main").maybeSingle();
    const currentVersion = current?.version ?? 0;
    if (currentVersion !== body.expected_version) {
      return json({ error: "Another operator has just updated the tournament. Reloading the latest version.", conflict: true }, 409);
    }
    const next = currentVersion + 1;
    if (!current) {
      const { error } = await supabase.from("control_centre").insert({ id: "main", state: body.state, version: next });
      if (error) return json({ error: "Another operator has just updated the tournament.", conflict: true }, 409);
    } else {
      const { data, error } = await supabase
        .from("control_centre")
        .update({ state: body.state, version: next, updated_at: new Date().toISOString() })
        .eq("id", "main").eq("version", currentVersion).select("version");
      if (error) throw error;
      if (!data?.length) return json({ error: "Another operator has just updated the tournament.", conflict: true }, 409);
    }
    return json({ version: next });
  } catch (e) {
    console.error(e);
    return json({ error: "Could not reach the tournament store." }, 500);
  }
});
