import { motion } from "framer-motion";
import { ArrowLeftRight, Code, Shirt, Terminal } from "lucide-react";
import { useMemo } from "react";
import hackathonLogo from "@/assets/swapnserve-hackathon-logo.png";
import fashionShowLogo from "@/assets/fashion-show-logo-light.png";
import fashionShowLogoSmall from "@/assets/fashion-show-logo-light-sm.png";
import fitnessLogo from "@/assets/swapnserve-fitness-gold.png.asset.json";


const MatrixRain = () => {
  const columns = useMemo(() => {
    const chars = ".*+oOo.*".split("");
    return Array.from({ length: 14 }).map((_, i) => ({
      left: (i / 14) * 100 + Math.random() * 3,
      duration: 6 + Math.random() * 6,
      delay: Math.random() * 5,
      glyphs: Array.from({ length: 18 }).map(() => chars[Math.floor(Math.random() * chars.length)]),
    }));
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.16] transition-opacity duration-500 group-hover:opacity-[0.32]">
      {columns.map((col, i) => (
        <motion.div key={i} className="absolute -top-1/2 whitespace-pre font-mono text-[11px] leading-[1.1] text-accent" style={{ left: `${col.left}%` }} animate={{ y: ["0%", "220%"] }} transition={{ duration: col.duration, repeat: Infinity, ease: "linear", delay: col.delay }}>
          {col.glyphs.map((g, j) => <div key={j} style={{ opacity: 1 - j / col.glyphs.length }}>{g}</div>)}
        </motion.div>
      ))}
    </div>
  );
};

const Cursor = () => (
  <motion.span aria-hidden="true" className="ml-1 inline-block h-[14px] w-[7px] bg-accent align-middle" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} />
);

const HackathonCard = () => (
  <motion.article initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }} whileHover={{ y: -4 }} className="programme-card-depth group relative overflow-hidden rounded-xl border border-primary-foreground/10 bg-primary p-6 text-primary-foreground md:p-8">
    <MatrixRain />
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: "repeating-linear-gradient(0deg, hsl(var(--accent) / 0.08) 0px, hsl(var(--accent) / 0.08) 1px, transparent 1px, transparent 3px)" }} />
    {["left-3 top-3 border-l border-t", "right-3 top-3 border-r border-t", "bottom-3 left-3 border-b border-l", "bottom-3 right-3 border-b border-r"].map((c) => <div key={c} aria-hidden="true" className={`absolute h-3 w-3 border-accent/60 ${c}`} />)}
    <div className="relative">
      <div className="mb-4 flex items-center justify-between gap-3 text-xs font-semibold text-primary-foreground/70"><span className="flex items-center gap-2"><Code size={16} className="text-accent" /> 01</span></div>
      <h3 className="sr-only">Swap'n'Serve Hackathon</h3>
      <div className="hackathon-logo-stage mb-6 flex justify-center rounded-lg border border-primary-foreground/20 px-3">
      <div className="hackathon-logo-depth relative w-[260px] max-w-full sm:w-[320px]">
      <img
        src={hackathonLogo}
        alt="Swap'n'Serve Hackathon"
        className="hackathon-logo-static h-auto w-full"
        loading="lazy"
        decoding="async"
        width={1024}
        height={1024}
      />
      <img
        src={hackathonLogo}
        alt=""
        aria-hidden="true"
        className="hackathon-logo-dash pointer-events-none absolute inset-0 h-auto w-full"
        loading="lazy"
        decoding="async"
        width={1024}
        height={1024}
      />
      </div>
      </div>
      <div className="mb-4 flex items-center font-mono text-[12px] text-accent/90"><Terminal size={12} className="mr-1.5" /><span className="opacity-70">$</span><span className="ml-1.5">status --coming-soon</span><Cursor /></div>
      <p className="hackathon-description text-base leading-relaxed text-primary-foreground">Teams build digital solutions to real problems, then pitch to a panel of judges for a cash prize. The aim is to bring the concept of a computer science hackathon into a more mainstream view and include a range of sectors such as Marketing , Finance &amp; Engineering students &amp; graduates into the space to solve these problems , compete and collaborate. Hopefully this may spark new start-ups, Employers will be present reviewing the talent and if suitable will be offering opportunities such as Internships, Placements &amp; Grants. Ultimately these teams will be competing for major cash prizes or valuable items like laptop's.</p>
    </div>
  </motion.article>
);

const RAIL_GARMENTS = [
  (x: number) => `M${x - 8} 76 L${x - 14} 82 L${x - 11} 86 L${x - 9} 84 L${x - 9} 106 L${x + 9} 106 L${x + 9} 84 L${x + 11} 86 L${x + 14} 82 L${x + 8} 76 Q${x} 80 ${x - 8} 76 Z`,
  (x: number) => `M${x - 7} 76 L${x + 7} 76 L${x + 5} 88 L${x + 10} 110 L${x - 10} 110 L${x - 5} 88 Z`,
  (x: number) => `M${x - 7} 76 L${x + 7} 76 L${x + 6} 86 L${x + 5} 108 L${x + 1} 108 L${x} 90 L${x - 1} 108 L${x - 5} 108 L${x - 6} 86 Z`,
];

type Garment = "jersey" | "dress" | "jacket";

const GARMENT_SHAPES: Record<Garment, { body: string; detail: string }> = {
  jersey: {
    body: "M16 23 L11 25 L7 34 L12 36 L14 32 L14 52 L34 52 L34 32 L36 36 L41 34 L37 25 L32 23 C29 27 19 27 16 23 Z",
    detail: "M18 30 H30",
  },
  dress: {
    body: "M17 23 L31 23 L28 36 L33 58 L15 58 L20 36 Z",
    detail: "M20 36 H28",
  },
  jacket: {
    body: "M16 23 L10 27 L12 56 L36 56 L38 27 L32 23 L24 32 Z",
    detail: "M13 42 H35",
  },
};

const Hanger = ({ delay, left, top, duration, garment }: { delay: number; left: string; top: string; duration: number; garment: Garment }) => (
  <motion.div aria-hidden="true" className="pointer-events-none absolute opacity-25 transition-opacity duration-500 group-hover:opacity-45" style={{ left, top }} animate={{ y: [0, -12, 0], rotate: [0, 5, -5, 0] }} transition={{ duration, repeat: Infinity, ease: "easeInOut", delay }}>
    <svg width="46" height="66" viewBox="0 0 48 64" fill="none" stroke="hsl(var(--accent))" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 12 V7.6 C24 4.5 25.9 3.1 27.7 3.7 C29.3 4.3 29.5 6.2 28.3 7.1" />
      <path d="M24 12 L10 22 H38 Z" />
      <path d={GARMENT_SHAPES[garment].body} fill="hsl(var(--accent) / 0.08)" />
      <path d={GARMENT_SHAPES[garment].detail} strokeWidth="1" opacity="0.7" />
      {garment === "jersey" && <text x="24" y="46" textAnchor="middle" fontSize="13" fill="hsl(var(--accent))" stroke="none">3</text>}
      {garment === "jacket" && (
        <>
          <circle cx="24" cy="37" r="1" fill="hsl(var(--accent))" stroke="none" />
          <circle cx="24" cy="48" r="1" fill="hsl(var(--accent))" stroke="none" />
        </>
      )}
    </svg>
  </motion.div>
);

const SwapCard = () => (
  <motion.article initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }} whileHover={{ y: -4 }} className="programme-card-depth group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-primary-foreground/10 bg-primary p-6 text-primary-foreground md:p-8">
    <svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]">
      <g stroke="hsl(var(--primary-foreground))" strokeWidth="2" strokeLinecap="round" fill="none">
        <line x1="40" y1="60" x2="360" y2="60" /><line x1="40" y1="60" x2="40" y2="260" /><line x1="360" y1="60" x2="360" y2="260" />
        {[80, 130, 180, 230, 280, 330].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 60 L${x} 75 M${x - 10} 75 Q${x} 65 ${x + 10} 75`} />
            <path d={RAIL_GARMENTS[i % 3](x)} />
          </g>
        ))}
      </g>
    </svg>
    <Hanger delay={0} left="72%" top="10%" duration={5} garment="jersey" />
    <Hanger delay={1.5} left="86%" top="44%" duration={6} garment="dress" />
    <Hanger delay={3} left="58%" top="70%" duration={7} garment="jacket" />
    <motion.div aria-hidden="true" className="pointer-events-none absolute right-[12%] top-[30%]" animate={{ x: [0, 30, 0], opacity: [0.2, 0.6, 0.2] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}><ArrowLeftRight size={26} className="text-accent" /></motion.div>
    <motion.div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-30" style={{ background: "radial-gradient(circle, hsl(var(--accent) / 0.45), transparent 70%)" }} animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
    <motion.div aria-hidden="true" className="pointer-events-none absolute top-0 h-full w-[40%] opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" style={{ background: "linear-gradient(90deg, transparent, hsl(var(--accent) / 0.25), transparent)" }} animate={{ left: ["-40%", "100%"] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }} />
    <div className="relative flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between gap-3 text-xs font-semibold"><span className="flex items-center gap-2 text-primary-foreground/70"><Shirt size={16} className="text-accent" /> 02</span>
        <span className="flex items-center gap-2 uppercase tracking-[0.16em] text-accent"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-accent" /></span>Coming Soon</span></div>
      <h3 className="sr-only">Swap'N'Serve 3 &amp; Fashion Show</h3>
      <div className="mb-6 border-b border-primary-foreground/15 pb-6">
      <img
        src={fashionShowLogo}
        srcSet={`${fashionShowLogoSmall} 758w, ${fashionShowLogo} 1516w`}
        sizes="256px"
        alt="Swap'N'Serve 3 and Fashion Show"
        className="programme-logo-depth h-auto w-56 max-w-full sm:w-64"
        loading="lazy"
        decoding="async"
        width={1516}
        height={526}
      />
      </div>
      <p className="text-sm leading-relaxed text-primary-foreground/85">Our flagship clothing redistribution event. Quality donated clothing, sorted by volunteers and offered at €1 per item or free where appropriate. No sign-up, no means testing. Every leftover piece is shared with local charities.<br /><br />We aim to deliver a new cool side project under this event&nbsp; by which as means of promotion we will use all of our donations as stock to facilitate a local fashion show, fully made out of donated second hand clothing.<br /><br />There will be lots of different opportunities for volunteers to make this come to life!</p>
    </div>
  </motion.article>
);

export default function ProgrammesSection() {
  return (
    <section id="programmes" className="border-b border-border bg-background py-16 md:py-24">
      <div className="container">
        <div className="mb-10 grid gap-6 border-b border-border pb-8 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-12">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Looking ahead / 2027</p>
            <h2 className="max-w-xl font-section text-4xl font-semibold leading-tight md:text-5xl">Our plans for 2027</h2>
          </div>
          <div className="max-w-lg space-y-4">
            <p className="text-base leading-relaxed text-muted-foreground">Ideas we're exploring for Limerick. These are ambitions, not confirmed events, and would depend on the people, support and resources available.</p>
            <p className="border-l-2 border-primary/25 pl-4 text-sm font-medium text-primary">A direction to work towards, not a promise to deliver.</p>
          </div>
        </div>
        <div className="flex flex-col gap-8">
          <div className="grid min-w-0 gap-6 md:grid-cols-2 md:items-start">
            <HackathonCard />
            <SwapCard />
          </div>
          <section aria-labelledby="fitness-heading" className="programme-card-depth grid min-w-0 items-center gap-8 overflow-hidden rounded-xl border border-primary-foreground/10 bg-primary p-6 text-primary-foreground md:grid-cols-[0.8fr_1.2fr] md:gap-12 md:p-8">
            <div className="hackathon-logo-stage flex min-w-0 items-center justify-center rounded-lg border border-primary-foreground/20 px-5 py-2 md:py-6">
              <img src={fitnessLogo.url} alt="Swap'N'Serve Fitness" width={1920} height={1920} loading="lazy" decoding="async" className="fitness-logo-depth h-auto w-64 max-w-full md:w-80" />
            </div>
            <div className="max-w-xl">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Community movement / Being explored</p>
              <h3 id="fitness-heading" className="mb-5 font-section text-3xl font-semibold leading-tight text-primary-foreground md:text-4xl">Monthly pop-up fitness events</h3>
              <p className="text-base leading-relaxed text-primary-foreground">We're exploring informal fitness pop-ups as another way to bring people together in Limerick, get moving and meet others.</p>
              <p className="mt-6 border-t border-primary-foreground/20 pt-5 text-sm leading-relaxed text-primary-foreground/80">Monthly sessions are an ambition, not a confirmed schedule. Dates, locations and the format would depend on the support and resources available.</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
