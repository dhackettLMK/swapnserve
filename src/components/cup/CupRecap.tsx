import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CUP_WINNER_LIST } from "@/content";
import wordmark from "@/assets/swapnserve-wordmark-cup.png";
import cupSpray from "@/assets/cup-spraypaint.webp";

/** Public archive only. Private team links and organiser records stay separate. */
export default function CupRecap({ results = false }: { results?: boolean }) {
  return (
    <>
      <section className="bg-primary text-primary-foreground">
        <div className="container grid items-center gap-12 py-14 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-8 text-xs font-semibold uppercase tracking-[0.18em] text-accent">5 December 2026 · Event complete</p>
            <div className="max-w-sm">
              <img src={wordmark} alt="Swap'n'Serve" className="w-full" />
              <img src={cupSpray} alt="Cup" className="ml-auto -mt-2 w-32" />
            </div>
            <h1 className="mt-8 max-w-2xl font-cup-display text-4xl font-semibold leading-tight md:text-6xl">
              {results ? "The 2026 Cup archive" : "The final whistle. A city brought together."}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-primary-foreground/80">
              The Swap'n'Serve Cup has finished. Thank you to every player, volunteer, supporter and performer who was part of the day in Limerick.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="secondary" size="lg"><Link to="/press/cup">Explore the event <ArrowRight size={16} /></Link></Button>
              <Button asChild variant="outline" size="lg" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/press/blog">Read our stories <ArrowRight size={16} /></Link></Button>
            </div>
          </div>
          <div className="border-y border-primary-foreground/25 py-8 lg:py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">More than a tournament</p>
            <h2 className="mt-5 font-cup-display text-3xl leading-tight md:text-4xl">Football. Community. Limerick.</h2>
            <p className="mt-5 leading-relaxed text-primary-foreground/75">A community 5-a-side tournament at Summerville Rovers FC Astro, bringing sport, local music, poetry and food together under one shared purpose.</p>
            <dl className="mt-8 space-y-4 text-sm">
              <div className="flex justify-between gap-4 border-t border-primary-foreground/15 pt-4"><dt className="text-primary-foreground/65">Edition</dt><dd>2026</dd></div>
              <div className="flex justify-between gap-4 border-t border-primary-foreground/15 pt-4"><dt className="text-primary-foreground/65">Competitions</dt><dd>Cup &amp; Plate</dd></div>
              <div className="flex justify-between gap-4 border-t border-primary-foreground/15 pt-4"><dt className="text-primary-foreground/65">Registration</dt><dd>Event finished</dd></div>
            </dl>
          </div>
        </div>
      </section>
      <section className="container py-12 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Final results</p>
        <h2 className="mt-3 font-cup-display text-3xl md:text-4xl">The 2026 winners</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {CUP_WINNER_LIST.map((winner) => (
            <div key={winner.label} className="rounded-xl border border-border bg-card p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{winner.label}</p>
              <p className="mt-3 font-cup-display text-2xl leading-tight text-foreground md:text-3xl">{winner.name}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="container grid gap-8 py-14 md:grid-cols-2 md:py-20">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Thank you, Limerick</p><h2 className="mt-3 font-cup-display text-3xl md:text-4xl">Keep the community moving.</h2></div>
        <div><p className="max-w-xl leading-relaxed text-muted-foreground">The Cup is one part of Swap'n'Serve's work for the betterment of Limerick. Discover our other programmes or lend a hand with what comes next.</p><div className="mt-6 flex flex-wrap gap-5"><Link to="/volunteer" className="inline-flex items-center gap-2 font-semibold text-primary">Explore volunteer roles <ArrowRight size={16} /></Link><Link to="/" className="inline-flex items-center gap-2 font-semibold text-primary">Back to Swap'n'Serve <ArrowRight size={16} /></Link></div></div>
      </section>
    </>
  );
}