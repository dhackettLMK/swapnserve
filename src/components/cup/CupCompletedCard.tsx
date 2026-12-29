import { motion } from "framer-motion";
import { ArrowRight, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import cupSpray from "@/assets/cup-spraypaint.webp";
import cupWordmark from "@/assets/swapnserve-wordmark-cup.png";
import Banknote from "@/components/cup/Banknote";
import { CUP_WINNERS } from "@/content";

const PRIZES = [
  { amount: "1,000", label: "Cup winners", serial: "SNS No. 0417", winner: CUP_WINNERS.cup },
  { amount: "300", label: "Plate winners", serial: "SNS No. 0628", winner: CUP_WINNERS.plate },
  { amount: "100", label: "Player of the tournament", serial: "SNS No. 0193", winner: CUP_WINNERS.player },
];

export default function CupCompletedCard() {
  return (
    <motion.article initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="flex min-w-0 flex-col rounded-xl bg-primary p-6 text-primary-foreground md:p-10">
            <div className="mb-10 flex items-center justify-between border-b border-primary-foreground/20 pb-4 text-xs font-semibold">
              <span className="flex items-center gap-2"><Trophy size={16} /> Completed project / Community football</span>
              <span className="text-accent">2026 · Event complete</span>
            </div>
            <h3 className="sr-only">Swap'n'Serve Cup</h3>
            <div className="mb-8 w-fit">
              <img src={cupWordmark} alt="Swap'n'Serve" className="h-auto w-64 max-w-full" />
              <img src={cupSpray} alt="Cup" className="ml-auto h-16 w-auto" />
            </div>
            <p className="mb-5 max-w-3xl text-lg leading-relaxed text-primary-foreground/90">The 2026 Swap'n'Serve Cup has finished. Thank you to the players, volunteers and supporters who came together for a day of community football in Limerick.</p>
            <div className="mb-8 border-y border-primary-foreground/20 py-6">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-accent">The 2026 prize categories and winners</p>
              <div className="grid gap-4 sm:grid-cols-3">
                {PRIZES.map((prize) => (
                  <div key={prize.label} className="flex min-w-0 flex-col items-center text-center">
                    <Banknote value={prize.amount} label={prize.label} serial={prize.serial} />
                    <p className="mt-3 text-sm font-semibold text-primary-foreground">{prize.winner}</p>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-primary-foreground/55">2026 winners</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
              <div className="min-w-0">
                <p className="mb-6 text-sm text-primary-foreground/75">5 December 2026 · Summerville Rovers FC Astro</p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="secondary" size="lg"><Link to="/cup">Explore the Cup archive <ArrowRight /></Link></Button>
                  <Button asChild variant="ghost" size="lg" className="border border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/press/cup">The event story <ArrowRight /></Link></Button>
                </div>
                <Link to="/cup/format" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground/80 hover:text-primary-foreground">View the format guide <ArrowRight size={15} /></Link>
              </div>
              <div className="min-w-0 text-right">
                <p className="font-cup-display text-5xl font-bold uppercase leading-none tracking-tight text-primary-foreground md:text-6xl">2026 <span className="text-accent">Cup</span></p>
                <p className="mt-3 text-xs text-primary-foreground/70">5-a-side · 2 subs · rolling subs</p>
              </div>
            </div>
          </motion.article>
  );
}
