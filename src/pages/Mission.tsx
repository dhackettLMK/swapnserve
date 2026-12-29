import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import SiteFooter from "@/components/SiteFooter";
import { OFFICIAL_STATEMENT } from "@/content/mission";
import wordmark from "@/assets/swapnserve-wordmark-cup.png";

export default function Mission() {
  useEffect(() => {
    const previous = document.title;
    document.title = "Our Mission Statement | Swap'n'Serve";
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <>
      <header className="border-b border-primary-foreground/20 bg-primary text-primary-foreground">
        <div className="container flex min-h-20 items-center justify-between gap-4 py-4">
          <Link to="/" aria-label="Swap'n'Serve home">
            <img src={wordmark} className="h-7 w-auto sm:h-10" alt="Swap'n'Serve" />
          </Link>
          <Button asChild variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Link to="/">
              <ArrowLeft size={16} />
              Back to home
            </Link>
          </Button>
        </div>
      </header>
      <main>
        <section aria-labelledby="statement-title" className="bg-background py-14 md:py-20">
          <div className="container grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
            <div>
              <p className="mb-4 text-xs font-semibold uppercase text-primary">Our purpose. Our responsibility.</p>
              <h1 id="statement-title" className="max-w-lg font-section text-3xl font-semibold leading-tight md:text-5xl">
                Our mission statement
              </h1>
            </div>
            <div className="max-w-3xl">
              <div className="space-y-6 text-base leading-loose text-foreground md:text-lg">
                {OFFICIAL_STATEMENT.split(/\n\s*\n/).map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-wrap">{paragraph}</p>
                ))}
              </div>
              <p className="mt-10 border-t border-border pt-6 font-display text-base font-semibold text-primary">
                Swap'N'Serve Chairman - David Hackett
              </p>
              <Button asChild size="lg" className="mt-10">
                <Link to="/volunteer">Want to Volunteer</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
