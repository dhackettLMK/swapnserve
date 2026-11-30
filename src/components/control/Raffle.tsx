import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Maximize, Minimize, Shuffle, X } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TEAM_COUNT, drawProblems, hasActivity, teamName, type ControlState } from "@/lib/control/engine";
import { beginRaffle, revealTeam } from "@/lib/control/raffle";

export function Raffle({ state, update, saving }: { state: ControlState; update: (fn: (s: ControlState) => ControlState) => Promise<void>; saving: boolean }) {
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout>>();
  const reduced = useReducedMotion();
  const count = state.raffleRevealed ?? 0;
  const order = state.drawOrder;
  const complete = !!order && count === TEAM_COUNT;
  const pair = Math.min(15, Math.floor(Math.max(0, count - 1) / 2));
  const latest = order && count > 0 ? teamName(state, order[count - 1]) : "The draw awaits";
  const problems = drawProblems(state);
  useEffect(() => () => clearTimeout(timeout.current), []);
  useEffect(() => {
    const onFullscreen = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.fullscreenElement) setOpen(false); };
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("fullscreenchange", onFullscreen); document.removeEventListener("keydown", escape); };
  }, []);
  const prepare = async () => {
    if (hasActivity(state)) return toast.error("Matches have started. The draw cannot change.");
    if (state.drawLocked && !order && !window.confirm("Replace the current draw with a random raffle? No matches have started, but the opening fixtures will change.")) return;
    try {
      if (!order) { const next = beginRaffle(state); await update(() => next); }
      setOpen(true);
    } catch (e) { toast.error((e as Error).message); }
  };
  const reveal = () => {
    if (spinning || saving || complete) return;
    setSpinning(true);
    timeout.current = setTimeout(async () => {
      try { await update((s) => revealTeam(s)); } catch (e) { toast.error((e as Error).message); }
      setSpinning(false);
    }, reduced ? 200 : 2800);
  };
  return <>
    <div className="flex flex-wrap items-center gap-3 border-b border-primary-foreground/15 pb-5 text-primary-foreground">
      <Button size="lg" onClick={prepare} disabled={saving || problems.length > 0 || hasActivity(state)}><Shuffle />{order ? "Open Raffle Mode" : "Raffle Mode"}</Button>
      <p className="text-sm opacity-70">{order ? `${count}/32 teams revealed${complete ? " · Draw locked" : ""}` : "32 teams. 16 fixtures. One reveal at a time."}</p>
    </div>
    {open && <div ref={stage} role="dialog" aria-modal="true" aria-label="Live raffle draw" className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-foreground font-cup-body text-primary-foreground">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-primary-foreground/15 px-5 py-4">
        <div className="flex items-center gap-3"><img src={logo} alt="Swap'N'Serve" className="h-9 w-auto brightness-0 invert" /><span className="font-section text-sm font-bold uppercase text-accent">Cup draw live</span></div>
        <div className="flex items-center gap-2"><span className="mr-2 text-xs tabular-nums opacity-70">{count}/32 revealed{saving ? " · Saving" : " · Saved"}</span><Button size="icon" variant="ghost" aria-label={fullscreen ? "Exit full screen" : "Full screen"} onClick={async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await stage.current?.requestFullscreen(); } catch { toast.error("Full screen is unavailable in this browser."); } }}>{fullscreen ? <Minimize /> : <Maximize />}</Button><Button size="icon" variant="ghost" aria-label="Close raffle" onClick={() => setOpen(false)}><X /></Button></div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-5 px-5 py-8 text-center md:gap-8">
        <p className="font-section text-sm font-bold uppercase text-accent">{complete ? "The draw is complete" : `Opening fixture ${pair + 1} of 16`}</p>
        <div className="relative flex min-h-64 w-full items-center justify-center overflow-hidden md:min-h-80" aria-live="polite" aria-busy={spinning}>
          <AnimatePresence mode="wait">
            {spinning ? <motion.div key="drum" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-5">
              <motion.div animate={reduced ? {} : { rotate: [0, 720, 1800], scale: [1, 1.08, 1] }} transition={{ duration: 2.8, ease: "easeInOut" }} className="relative grid h-48 w-48 place-items-center rounded-full border-4 border-accent bg-primary shadow-refined md:h-60 md:w-60">
                <div className="absolute inset-3 rounded-full border border-accent/50" /><Shuffle className="h-16 w-16 text-accent" strokeWidth={1} />
              </motion.div><p className="font-section text-sm uppercase text-accent">Drawing team {count + 1}</p>
            </motion.div> : <motion.div key={count} initial={reduced ? false : { opacity: 0, scale: 0.7, y: 35 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", damping: 16 }} className="w-full">
              <p className="mb-4 text-sm uppercase opacity-60">{count ? `Team ${count} revealed` : "Ready for the first reveal"}</p>
              <h2 className="break-words font-section text-4xl font-bold text-accent md:text-7xl">{latest}</h2>
            </motion.div>}
          </AnimatePresence>
        </div>
        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 border-y border-primary-foreground/20 py-5 md:gap-8">
          {[0, 1].map((side) => <div key={side} className={cn("contents")}>
            {side === 1 && <span className="font-section text-lg text-accent">v</span>}
            <div className="min-w-0"><p className="mb-2 text-xs uppercase opacity-50">Team {side === 0 ? "A" : "B"}</p><p className="break-words font-section text-xl font-bold md:text-3xl">{order && !spinning && pair * 2 + side < count ? teamName(state, order[pair * 2 + side]) : "To be revealed"}</p></div>
          </div>)}
        </div>
        <Button size="lg" className="min-w-60 bg-accent text-accent-foreground hover:bg-accent/90" onClick={reveal} disabled={saving || spinning || complete}>{spinning ? "Drawing…" : complete ? "All 32 teams revealed" : `Reveal team ${count + 1}`}<Shuffle /></Button>
        {complete && <p className="text-sm text-success">All 16 fixtures are locked and ready for the tournament.</p>}
        {order && count > 0 && <div className="grid w-full gap-x-6 gap-y-2 border-t border-primary-foreground/15 pt-5 text-left sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: Math.ceil(count / 2) }, (_, i) => <div key={i} className="min-w-0 border-b border-primary-foreground/10 py-2"><p className="text-xs text-accent">Match {String(i + 1).padStart(2, "0")}</p><p className="mt-1 break-words text-sm">{teamName(state, order[i * 2])} <span className="opacity-50">v</span> {i * 2 + 1 < count ? teamName(state, order[i * 2 + 1]) : "To be revealed"}</p></div>)}</div>}
      </main>
    </div>}
  </>;
}