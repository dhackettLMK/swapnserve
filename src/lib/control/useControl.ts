import { useCallback, useEffect, useRef, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { normaliseState, type ControlState } from "./engine";
import type { RegisteredSquad } from "./rosters";

async function call<T>(token: string, body: unknown): Promise<T> {
  const { data, error } = await getSupabase().functions.invoke("control", { body, headers: { "x-admin-token": token } });
  if (error) {
    const payload = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
    const err = new Error(payload?.error ?? "Could not reach the tournament store.") as Error & { status?: number };
    err.status = error instanceof FunctionsHttpError ? error.context.status : undefined;
    throw err;
  }
  return data as T;
}

export const fetchRegisteredTeams = (token: string) =>
  call<{ teams: RegisteredSquad[] }>(token, { action: "registered-teams" });

/** Loads the shared tournament, polls for other operators' changes and saves with version checks. */
export function useControl(token: string) {
  const [state, setState] = useState<ControlState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [unauthorised, setUnauthorised] = useState(false);
  const stateRef = useRef<ControlState | null>(null);
  const version = useRef(0);
  const inflight = useRef(false);
  const dirty = useRef(false);
  const timer = useRef<number>();

  const load = useCallback(async () => {
    if (inflight.current || dirty.current) return;
    try {
      const res = await call<{ state: unknown; version: number }>(token, { action: "get" });
      if (inflight.current || dirty.current) return;
      if (res.version !== version.current || !stateRef.current) {
        version.current = res.version;
        stateRef.current = normaliseState(res.state);
        setState(stateRef.current);
      }
      setError(null);
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) setUnauthorised(true);
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 3000);
    return () => window.clearInterval(id);
  }, [load]);

  const flush = useCallback(async () => {
    if (inflight.current || !dirty.current || !stateRef.current) return;
    inflight.current = true;
    dirty.current = false;
    setSaving(true);
    try {
      const res = await call<{ version: number }>(token, { action: "save", expected_version: version.current, state: stateRef.current });
      version.current = res.version;
      setError(null);
    } catch (e) {
      setError((e as Error).message);
      dirty.current = false;
      version.current = -1; // another operator saved first: take their version
    } finally {
      inflight.current = false;
      if (dirty.current) flush();
      else { setSaving(false); if (version.current === -1) load(); }
    }
  }, [token, load]);

  /** Applies a change locally at once and queues a save; rapid edits are batched. */
  const update = useCallback(
    async (fn: (s: ControlState) => ControlState) => {
      if (!stateRef.current) return;
      stateRef.current = fn(stateRef.current);
      setState(stateRef.current);
      dirty.current = true;
      setSaving(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, 300);
    },
    [flush],
  );

  return { state, update, error, saving, unauthorised };
}

/** Re-renders every `ms` so clocks and countdowns stay live. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}
