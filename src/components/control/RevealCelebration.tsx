import { useEffect, useRef } from "react";

/** Cinematic media plays once per reveal; progress is independent of media availability. */
export function RevealCelebration({ sequence, reduced, src, poster, onComplete, onUnavailable }: {
  sequence: number;
  reduced: boolean;
  src: string;
  poster: string;
  onComplete: () => void;
  onUnavailable: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const complete = useRef(onComplete);
  const unavailable = useRef(onUnavailable);
  complete.current = onComplete;
  unavailable.current = onUnavailable;
  useEffect(() => {
    const element = video.current;
    if (!element || !sequence || reduced) return;
    let cancelled = false;
    let finished = false;
    const finish = () => { if (!cancelled && !finished) { finished = true; complete.current(); } };
    const fail = () => { if (!cancelled && !finished) unavailable.current(); finish(); };
    const ended = () => finish();
    const watchdog = window.setTimeout(fail, 15000);
    element.addEventListener("ended", ended);
    element.addEventListener("error", fail);
    element.currentTime = 0;
    element.play().catch(fail);
    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      element.removeEventListener("ended", ended);
      element.removeEventListener("error", fail);
      element.pause();
    };
  }, [sequence, reduced, src]);
  return <div aria-hidden="true" className="cinematic-media pointer-events-none fixed inset-0">
    {reduced ? <img src={poster} alt="" className="cinematic-film" /> : <video ref={video} src={src} poster={poster} muted playsInline preload="auto" className="cinematic-film" />}
  </div>;
}
