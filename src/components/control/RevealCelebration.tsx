import { useEffect, useRef } from "react";

/** A single bounded canvas keeps stream effects smooth and away from interactive content. */
export function RevealCelebration({ sequence, reduced }: { sequence: number; reduced: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !sequence || reduced) return;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(element);
    const colour = (token: string) => `hsl(${css.getPropertyValue(token).trim()})`;
    const colours = [colour("--note-gold-light"), colour("--accent"), colour("--primary-foreground"), colour("--success")];
    let w = 0, h = 0, frame = 0;
    const resize = () => {
      w = element.clientWidth; h = element.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      element.width = w * dpr; element.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const start = performance.now();
    const burstTimes = [2.75, 3.15, 3.65, 4.25, 4.9, 5.5, 6.1];
    const body = new Path2D("M-64 -16 C-49 -32 -17 -28 5 -25 C18 -37 19 -64 32 -76 L48 -82 L58 -75 L67 -61 L60 -53 L48 -57 L38 -43 L32 -14 C19 2 -8 7 -33 0 C-50 0 -66 -3 -64 -16 Z");
    const mane = new Path2D("M9 -26 Q14 -59 32 -77 L45 -84 Q22 -68 23 -34 L16 -17 Z");
    function horse(x: number, y: number, scale: number, direction: number, t: number, index: number) {
      if (!ctx) return;
      ctx.save(); ctx.translate(x, y + Math.sin(t * 15 + index) * 4 * scale); ctx.scale(scale * direction, scale);
      ctx.globalAlpha = Math.min(1, Math.max(0, (t - 2.7) * 2)) * Math.min(1, (8.2 - t) * 2);
      const metal = ctx.createLinearGradient(-65, -70, 60, 20); metal.addColorStop(0, colours[1]); metal.addColorStop(0.5, colours[0]); metal.addColorStop(1, colours[1]);
      ctx.fillStyle = metal; ctx.strokeStyle = colours[0]; ctx.lineCap = "round"; ctx.lineJoin = "round";
      // Each leg has a hip, knee and hoof, animated out of phase for a real gallop.
      for (let leg = 0; leg < 4; leg++) {
        const front = leg > 1, hip = front ? 19 : -49;
        const phase = t * 15 + leg * 1.8 + index;
        const kneeX = hip + Math.sin(phase) * 20;
        const kneeY = 21 + Math.cos(phase) * 9;
        const hoofX = kneeX + Math.sin(phase + 1.3) * 25;
        ctx.globalAlpha *= leg % 2 ? 1 : 0.72;
        ctx.lineWidth = front ? 7 : 9;
        ctx.beginPath(); ctx.moveTo(hip, -7); ctx.quadraticCurveTo(hip + 6, 13, kneeX, kneeY); ctx.lineTo(hoofX, kneeY + 25); ctx.stroke();
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hoofX - 3, kneeY + 26); ctx.lineTo(hoofX + 5, kneeY + 26); ctx.stroke();
      }
      ctx.globalAlpha = Math.min(1, Math.max(0, (t - 2.7) * 2)) * Math.min(1, (8.2 - t) * 2);
      ctx.fill(body); ctx.fillStyle = colours[1]; ctx.fill(mane);
      ctx.lineWidth = 3;
      for (let strand = 0; strand < 5; strand++) { ctx.beginPath(); ctx.moveTo(-61, -19); ctx.bezierCurveTo(-80, -35, -80, 6 + strand * 3, -101 + Math.sin(t * 17 + strand) * 5, -7 + strand * 4); ctx.stroke(); }
      ctx.fillStyle = colour("--control-background"); ctx.beginPath(); ctx.arc(50, -68, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    function draw(now: number) {
      if (!ctx || !element) return;
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);
      // Curving light ribbons build anticipation, opening outward instead of breaking into blocks.
      if (t < 4.7) {
        ctx.save(); ctx.globalAlpha = Math.sin(Math.min(1, t / 4.7) * Math.PI) * 0.55;
        for (let side = -1; side <= 1; side += 2) {
          ctx.strokeStyle = colours[0]; ctx.lineWidth = 1.5;
          for (let ribbon = 0; ribbon < 7; ribbon++) {
            const spread = Math.pow(Math.min(1, t / 4.3), 2) * w * 0.48;
            ctx.beginPath(); ctx.moveTo(w / 2, h * 0.7);
            ctx.bezierCurveTo(w / 2 + side * (spread + ribbon * 5), h * 0.64, w / 2 - side * spread * 0.2, h * 0.2, w / 2 + side * spread, h * 0.12); ctx.stroke();
          }
        }
        ctx.restore();
      }
      // Fireworks use decelerating radial sparks, gravity and short trails, never strobes.
      burstTimes.forEach((at, b) => {
        const age = t - at;
        if (age < 0 || age > 2.2) return;
        const x = w * (b % 2 ? 0.83 : 0.17), y = h * (0.17 + (b % 3) * 0.12);
        ctx.save(); ctx.globalAlpha = Math.pow(1 - age / 2.2, 1.4); ctx.lineWidth = 1.5;
        for (let i = 0; i < 54; i++) {
          const angle = i / 54 * Math.PI * 2 + b;
          const speed = (45 + (i % 5) * 13) * Math.min(w / 700, 1.25);
          const radius = speed * (1 - Math.exp(-age * 1.7));
          ctx.strokeStyle = colours[(i + b) % 3];
          ctx.beginPath(); ctx.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius + age * age * 19);
          ctx.lineTo(x + Math.cos(angle) * (radius - 4), y + Math.sin(angle) * (radius - 4) + age * age * 19 - 2); ctx.stroke();
        }
        ctx.restore();
      });
      // Balloons float along the edges so player names and controls stay legible.
      for (let i = 0; i < 12; i++) {
        const age = t - 3.3 - (i % 6) * 0.22;
        if (age < 0) continue;
        const radius = Math.min(w * 0.028, 25) * (0.7 + (i % 3) * 0.12);
        const x = w * (i % 2 ? 0.92 : 0.08) + Math.sin(age * 1.3 + i) * w * 0.035;
        const y = h + 90 - age * (h / 4.8 + i * 3);
        ctx.save(); ctx.globalAlpha = Math.min(0.88, age);
        const fill = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.4, 0, x, y, radius * 1.4);
        fill.addColorStop(0, colours[2]); fill.addColorStop(0.25, colours[i % 2 ? 1 : 3]); fill.addColorStop(1, colour("--control-surface"));
        ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, radius, radius * 1.25, -0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = colours[0]; ctx.globalAlpha *= 0.5; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(x, y + radius * 1.25); ctx.bezierCurveTo(x - 10, y + 35, x + Math.sin(age) * 16, y + 60, x + 3, y + 90); ctx.stroke(); ctx.restore();
      }
      // Two mirrored groups sweep diagonally from the side entrances towards the foreground.
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 2; i++) {
          const progress = Math.max(0, (t - 2.9 - i * 0.35) / 3.1);
          if (progress <= 0 || progress > 1.3) continue;
          const x = side < 0 ? -w * 0.15 + progress * w * 0.85 : w * 1.15 - progress * w * 0.85;
          const y = h * (0.42 + progress * 0.58) + i * 25;
          horse(x, y, Math.min(w / 750, 1.3) * (0.65 + progress * 0.65), -side, t, i);
        }
      }
      if (t < 9) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, w, h);
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); ctx.clearRect(0, 0, w, h); };
  }, [sequence, reduced]);
  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[2] h-full w-full" />;
}
