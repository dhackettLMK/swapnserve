import { TEAM_COUNT, drawProblems, generateDraw, hasActivity, withdrawnClash, type ControlState } from "./engine";

/** Unbiased Fisher-Yates draw using rejection-sampled browser randomness. */
export function randomOrder(): number[] {
  const order = Array.from({ length: TEAM_COUNT }, (_, i) => i + 1);
  const value = new Uint32Array(1);
  for (let i = order.length - 1; i > 0; i--) {
    const range = i + 1;
    const limit = Math.floor(0x100000000 / range) * range;
    do { crypto.getRandomValues(value); } while (value[0] >= limit);
    const j = value[0] % range;
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Random order that keeps withdrawn teams apart (falls back if too many withdrew). */
export function safeOrder(state: ControlState, random = randomOrder): number[] {
  let order = random();
  for (let tries = 0; tries < 5000 && withdrawnClash(state, order); tries++) order = random();
  return order;
}

export function beginRaffle(state: ControlState, order = safeOrder(state)): ControlState {
  if (hasActivity(state)) throw new Error("Matches have started. The draw cannot change.");
  const problems = drawProblems(state);
  if (problems.length) throw new Error(problems[0]);
  if (order.length !== TEAM_COUNT || new Set(order).size !== TEAM_COUNT || order.some((n) => !Number.isInteger(n) || n < 1 || n > TEAM_COUNT)) throw new Error("The raffle must include every team exactly once.");
  if (withdrawnClash(state, order)) throw new Error("Two withdrawn (n/a) teams would play each other.");
  return { ...state, drawLocked: false, drawGeneratedAt: undefined, drawOrder: [...order], raffleRevealed: 0 };
}

export function revealTeam(state: ControlState, now = new Date()): ControlState {
  if (!state.drawOrder || state.drawLocked || hasActivity(state)) throw new Error("No active raffle to reveal.");
  const count = (state.raffleRevealed ?? 0) + 1;
  if (count > TEAM_COUNT) throw new Error("Every team has already been revealed.");
  const next = { ...state, raffleRevealed: count };
  return count === TEAM_COUNT ? generateDraw(next, now) : next;
}

/** Reveal a complete opening fixture atomically, including an older half-revealed pair. */
export function revealMatchup(state: ControlState, now = new Date()): ControlState {
  const next = revealTeam(state, now);
  return (next.raffleRevealed ?? 0) % 2 === 0 ? next : revealTeam(next, now);
}