import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Maximize, Minimize, Shuffle, Trophy, Users, X } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import cup from "@/assets/cup-spraypaint.webp";
import { Button } from "@/components/ui/button";
import { TEAM_COUNT, drawProblems, hasActivity, teamName, type ControlState } from "@/lib/control/engine";
import { beginRaffle, revealMatchup } from "@/lib/control/raffle";
import { namedPlayers, type RegisteredSquad } from "@/lib/control/rosters";
import { RevealCelebration } from "./RevealCelebration";
import { revealFilm, revealStill } from "@/lib/control/revealMedia";

function PackArtwork() {
  return <div className="flex flex-col items-center gap-3 px-6 text-center">
    <img src={logo} alt="Swap'N'Serve" className="w-48 max-w-full brightness-0 invert" />
    <img src={cup} alt="Cup" className="h-16 w-auto object-contain" />
    <div className="my-4 h-px w-16 bg-accent/60" />
    <span className="font-section text-xs font-semibold uppercase text-accent">Limerick · Team draw</span>
  </div>;
}

export function Raffle({ state, update, saving, squads, rosterError }: {
  state: ControlState; update: (fn: (s: ControlState) => ControlState) => Promise<void>;
  saving: boolean; squads: RegisteredSquad[]; rosterError?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [inspected, setInspected] = useState<number | null>(null);
  const [celebration, setCelebration] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout>>();
  const revealing = useRef(false);
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  const count = state.raffleRevealed ?? 0;
  const order = state.drawOrder;
  const complete = !!order && count === TEAM_COUNT;
  const shown = inspected ?? count;
  const pair = Math.min(15, Math.floor(Math.max(0, shown - 1) / 2));
  const fixtureTeams = [0, 1].map((side) => {
    const slot = pair * 2 + side;
    return order && slot < count ? state.teams.find((t) => t.number === order[slot]) : undefined;
  });
  const problems = drawProblems(state);
  useEffect(() => () => clearTimeout(timeout.current), []);
  useEffect(() => {
    const onFullscreen = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);
  const close = (next: boolean) => {
    if (!next) { clearTimeout(timeout.current); revealing.current = false; setSpinning(false); setCelebration(0); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
    setOpen(next);
  };
  const prepare = async () => {
    if (hasActivity(state)) return toast.error("Matches have started. The draw cannot change.");
    if (state.drawLocked && !order && !window.confirm("Replace the current draw with a random raffle? No matches have started, but the opening fixtures will change.")) return;
    try {
      if (!order) { const next = beginRaffle(state); await update(() => next); }
      setInspected(null); setOpen(true);
    } catch (e) { toast.error((e as Error).message); }
  };
  const finishReveal = async () => {
    if (!revealing.current) return;
    revealing.current = false;
    try { await update((s) => revealMatchup(s)); } catch (e) { toast.error((e as Error).message); }
    setSpinning(false);
  };
  const reveal = () => {
    if (revealing.current || spinning || saving || complete) return;
    revealing.current = true;
    setInspected(null); setSpinning(true); setCelebration((value) => value + 1);
    if (reduced) timeout.current = setTimeout(finishReveal, 200);
  };
  return <>
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-primary-foreground/15 pb-5 text-primary-foreground">
      <div><p className="mb-1 font-section text-lg font-semibold">The live draw</p><p className="text-sm text-primary-foreground/65">{order ? `${Math.floor(count / 2)}/16 match-ups revealed${complete ? " · Draw locked" : ""}` : "32 teams. 16 opening fixtures."}</p></div>
      <Button size="lg" className="border border-accent/40 bg-accent text-accent-foreground hover:bg-accent/90" onClick={prepare} disabled={saving || problems.length > 0 || hasActivity(state)}><Shuffle />{order ? "Open Raffle Mode" : "Raffle Mode"}<ArrowRight /></Button>
    </div>
    <Dialog.Root open={open} onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Content ref={stage} data-opening={spinning} className="raffle-stage cinematic-stage fixed inset-0 z-50 flex flex-col overflow-y-auto font-cup-body text-primary-foreground focus:outline-none">
          <Dialog.Title className="sr-only">Live raffle draw</Dialog.Title>
          <Dialog.Description className="sr-only">Cup match-up reveals and both named squads.</Dialog.Description>
          <RevealCelebration sequence={celebration} reduced={!!reduced} src={revealFilm} poster={revealStill} onComplete={finishReveal} onUnavailable={() => toast.error("The film could not play. Revealing your match-up without it.")} />
          <header className="raffle-glass relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-primary-foreground/15 px-4 py-3 md:px-8">
            <div className="flex items-center gap-3"><Trophy className="text-accent" size={22} /><div><p className="font-section text-sm font-bold uppercase">Swap'N'Serve Cup</p><p className="text-xs text-accent">Live team draw · Limerick</p></div></div>
            <div className="flex items-center gap-1"><span className="mr-2 text-xs tabular-nums text-primary-foreground/65">{Math.floor(count / 2)}/16{saving ? " · Saving" : " · Saved"}</span><Button size="icon" variant="ghost" aria-label={fullscreen ? "Exit full screen" : "Full screen"} onClick={async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await stage.current?.requestFullscreen(); } catch { toast.error("Full screen is unavailable in this browser."); } }}>{fullscreen ? <Minimize /> : <Maximize />}</Button><Dialog.Close asChild><Button size="icon" variant="ghost" aria-label="Close raffle"><X /></Button></Dialog.Close></div>
          </header>
          <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-6 px-4 pb-28 pt-6 md:gap-8 md:px-8 md:pb-28 md:pt-10">
            <div className="text-center"><p className="font-section text-xs font-semibold uppercase text-accent">{complete ? "All teams drawn" : "The opening round"}</p><h2 className="mt-2 font-section text-2xl font-bold md:text-4xl">Fixture {String(pair + 1).padStart(2, "0")} <span className="text-primary-foreground/45">/ 16</span></h2></div>
            <div className="raffle-reveal w-full" aria-live="polite" aria-busy={spinning}>
              <AnimatePresence mode="wait">
                {spinning ? <motion.div key="opening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.08, filter: "blur(8px)" }} transition={{ duration: 0.45 }} className="flex h-full flex-col items-center justify-center gap-4">
                  <div className="h-80 w-full md:h-96" />
                  <p className="cinematic-caption font-section text-sm font-semibold uppercase text-accent">Drawing match-up {Math.floor(count / 2) + 1}…</p>
                </motion.div> : <motion.div key={`fixture-${pair}-${count === 0}`} initial={reduced ? false : { opacity: 0, y: 18, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }} className="grid h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 md:gap-8">
                  {fixtureTeams.map((team, side) => {
                    const players = namedPlayers(team, squads);
                    return <div key={side} className="contents">
                      {side === 1 && <div className="cinematic-caption self-start pt-28 font-section text-xl font-bold text-accent md:pt-36 md:text-4xl">VS</div>}
                      <section aria-label={`Team ${side === 0 ? "A" : "B"}`} className="min-w-0 text-center">
                        <motion.div initial={reduced ? false : { opacity: 0, x: side === 0 ? -40 : 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="flex min-h-64 flex-col items-center justify-center gap-4 py-4 md:min-h-80">
                          <p className="font-section text-xs font-semibold uppercase text-accent">Team {side === 0 ? "A" : "B"}{team ? ` · ${String(team.number).padStart(2, "0")}` : ""}</p>
                          {team ? <>
                            <img src={logo} alt="Swap'N'Serve" className="w-24 max-w-full brightness-0 invert md:w-36" />
                            <img src={cup} alt="Cup" className="h-10 w-auto md:h-14" />
                            <h3 className="cinematic-caption w-full break-words font-section text-xl font-bold text-accent md:text-4xl">{team.name}</h3>
                          </> : <PackArtwork />}
                        </motion.div>
                        {team ? <>
                          <div className="flex items-center justify-center gap-2 border-y border-primary-foreground/20 py-3 text-xs text-primary-foreground/65 md:text-sm"><Users size={16} />{players.length} named {players.length === 1 ? "player" : "players"}</div>
                          {players.length ? <ol aria-label={`${team.name} squad`} className="mt-2 text-left">{players.map((name, i) => <motion.li key={`${i}-${name}`} initial={reduced ? false : { opacity: 0, x: side === 0 ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduced ? 0 : 0.3 + i * 0.08 }} className="flex min-w-0 items-start gap-2 border-b border-primary-foreground/10 py-3 text-xs md:gap-3 md:text-base"><span className="pt-0.5 text-xs tabular-nums text-accent/70">{String(i + 1).padStart(2, "0")}</span><span className="break-words font-semibold">{name}</span></motion.li>)}</ol> : <p className="mt-4 text-sm text-primary-foreground/65">{rosterError ? "Squad names are unavailable. Close and reopen the Team Draw to retry." : "No player names recorded for this team."}</p>}
                        </> : <p className="text-sm text-primary-foreground/65">To be revealed</p>}
                      </section>
                    </div>;
                  })}
                </motion.div>}
              </AnimatePresence>
            </div>
            {complete && <p className="text-center text-sm text-accent">All 16 fixtures are locked and ready.</p>}
            {order && count > 0 && <section className="cinematic-secondary w-full border-t border-primary-foreground/15 pt-5" aria-label="Revealed fixtures"><h3 className="mb-4 font-section text-sm font-semibold text-primary-foreground/65">Draw so far</h3><div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: Math.ceil(count / 2) }, (_, i) => <div key={i} className="min-w-0 border-b border-primary-foreground/10 pb-3"><p className="mb-1 text-xs text-accent">Match {String(i + 1).padStart(2, "0")}</p>{[0, 1].map((side) => i * 2 + side < count ? <Button key={side} variant="ghost" size="sm" disabled={spinning} onClick={() => setInspected(i * 2 + 2)} className="h-auto w-full justify-start whitespace-normal break-words px-0 py-1 text-left text-sm text-primary-foreground hover:bg-primary-foreground/10">{teamName(state, order[i * 2 + side])}</Button> : <p key={side} className="py-1 text-sm text-primary-foreground/45">To be revealed</p>)}</div>)}</div></section>}
          </main>
          <footer className="raffle-glass fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-primary-foreground/15 px-4 py-3">
            <Button size="lg" className="w-full max-w-sm border border-accent/50 bg-accent text-accent-foreground hover:bg-accent/90" onClick={reveal} disabled={saving || spinning || complete}>{spinning ? "Revealing match-up…" : complete ? "Draw complete" : `Reveal match-up ${Math.floor(count / 2) + 1}`}{complete ? <Trophy /> : <ArrowRight />}</Button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
