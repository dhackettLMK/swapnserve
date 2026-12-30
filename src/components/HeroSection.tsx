import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Recycle, Heart, Users, Leaf } from "lucide-react";
import heroBg from "@/assets/hero-cup-2026.jpg";
import heroBgSmall from "@/assets/hero-cup-2026-sm.jpg";
import { MISSION_SUMMARY } from "@/content/mission";

const chips = [
  { label: "Youth-led, Limerick-born", icon: Users },
  { label: "Community-led projects", icon: Recycle },
  { label: "Lasting regeneration", icon: Leaf },
  { label: "Opportunity without judgement", icon: Heart },
];

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden">
      <div className="relative h-[420px] overflow-hidden bg-primary sm:h-[500px] md:h-[600px] 2xl:h-[700px]">
        <img
          src={heroBg}
          srcSet={`${heroBgSmall} 632w, ${heroBg} 1264w`}
          sizes="100vw"
          alt="Swap'n'Serve Cup teams and volunteers together on the pitch after the 2026 tournament"
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          width={1264}
          height={810}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-secondary/45 via-primary/15 to-secondary/45" />

        <div className="container relative z-10 pt-24 md:pt-28">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="font-display text-4xl font-bold leading-tight text-primary-foreground sm:text-5xl md:text-6xl"
          >
            Swap'n'Serve
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-2 text-base font-medium text-primary-foreground/90 md:text-xl"
          >
            For the betterment of Limerick City.
          </motion.p>
        </div>
      </div>

      <div className="relative bg-secondary">
        <div className="container py-8 md:py-12">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-3 inline-flex items-center gap-3 text-xs font-semibold uppercase text-primary-foreground/80"
          >
            LIMERICK · COMMUNITY · OPPORTUNITY
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mb-5 max-w-2xl text-sm leading-relaxed text-primary-foreground/90 md:mb-6 md:text-lg 2xl:max-w-3xl"
          >
            {MISSION_SUMMARY}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mb-6 flex flex-col gap-3 sm:flex-row"
          >
            <Button variant="cta" size="lg" asChild className="min-w-[220px] rounded-lg">
              <Link to="/mission">Read our mission statement</Link>
            </Button>
            <Button
              variant="ghost"
              size="lg"
              asChild
              className="min-w-[200px] rounded-lg border border-primary-foreground/35 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            >
              <Link to="/volunteer" aria-label="Want to volunteer with Swap'n'Serve">
                Want to Volunteer
              </Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-wrap gap-x-6 gap-y-2 border-t border-primary-foreground/20 pt-5"
          >
            {chips.map((chip, i) => (
              <motion.span
                key={chip.label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + i * 0.08 }}
                whileHover={{ scale: 1.05 }}
                className="inline-flex items-center gap-1.5 rounded-lg px-0 py-1.5 text-xs font-medium text-primary-foreground/90 cursor-default"
              >
                <chip.icon size={13} />
                {chip.label}
              </motion.span>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
