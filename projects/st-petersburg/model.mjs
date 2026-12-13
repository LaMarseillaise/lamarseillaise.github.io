// Integer cents throughout. No DOM, network, or hidden state.
export const MAX_ROUNDS = 100_000;
function integer(value, min, max, name) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${name} must be an integer from ${min} to ${max}.`);
  return value;
}
export function moneyToCents(text) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(text.trim())) throw new RangeError('Use a nonnegative amount with at most two decimal places.');
  const [whole, fraction = ''] = text.trim().split('.');
  return integer(Number(whole) * 100 + Number(fraction.padEnd(2, '0')), 0, 100_000_000, 'Amount in cents');
}
export function validate(config) {
  integer(config.fee, 0, 1_000_000, 'Entry price in cents');
  integer(config.bankroll, 0, 100_000_000, 'Bankroll in cents');
  integer(config.cap, 1, 20, 'Ceiling exponent');
  integer(config.seed, 0, 4_294_967_295, 'Seed');
  if (!['independent', 'bankroll'].includes(config.mode)) throw new RangeError('Unknown experiment mode.');
  return { ...config };
}
// Mulberry32: reproducible pseudorandom trials, not cryptographic randomness.
export function seededRandom(seed) {
  let state = integer(seed, 0, 4_294_967_295, 'Seed');
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
export function distribution(cap) {
  integer(cap, 1, 20, 'Ceiling exponent');
  return Array.from({ length: cap }, (_, index) => {
    const level = index + 1;
    // All first-head positions at or beyond cap collapse into the last bucket.
    const probability = level === cap ? 2 ** (1 - cap) : 2 ** -level;
    return { level, payout: 100 * 2 ** level, probability };
  });
}
export function draw(cap, random) {
  integer(cap, 1, 20, 'Ceiling exponent');
  let level = 1;
  while (level < cap) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random draws must be in [0, 1).');
    if (value < 0.5) break;
    level++;
  }
  return { level, payout: 100 * 2 ** level, ceiling: level === cap };
}
export function createExperiment(config) {
  const settings = validate(config);
  return { config: settings, random: seededRandom(settings.seed), rounds: 0, total: 0, profitable: 0, balance: settings.bankroll, counts: Array(settings.cap).fill(0), history: [], recent: [] };
}
export function advance(state, requested) {
  integer(requested, 1, MAX_ROUNDS, 'Batch size');
  let completed = 0;
  while (completed < requested && state.rounds < MAX_ROUNDS) {
    if (state.config.mode === 'bankroll' && state.balance < state.config.fee) break;
    const outcome = draw(state.config.cap, state.random);
    state.rounds++;
    completed++;
    state.total += outcome.payout;
    state.balance += outcome.payout - state.config.fee;
    state.profitable += Number(outcome.payout > state.config.fee);
    state.counts[outcome.level - 1]++;
    state.history.push(state.total / state.rounds);
    state.recent.unshift({ ...outcome, round: state.rounds, net: outcome.payout - state.config.fee });
    state.recent.length = Math.min(state.recent.length, 8);
  }
  const reason = state.rounds >= MAX_ROUNDS ? 'limit' : state.config.mode === 'bankroll' && state.balance < state.config.fee ? 'funds' : 'ready';
  return { completed, reason };
}
export function summarize(state) {
  const nth = position => {
    let count = 0;
    for (let i = 0; i < state.counts.length; i++) {
      count += state.counts[i];
      if (count >= position) return 100 * 2 ** (i + 1);
    }
  };
  const n = state.rounds;
  return {
    mean: n ? state.total / n : null,
    median: n ? (nth(Math.floor((n + 1) / 2)) + nth(Math.floor((n + 2) / 2))) / 2 : null,
    net: state.total - n * state.config.fee,
    expected: 100 * (state.config.cap + 1),
    profitable: n ? state.profitable / n : null,
  };
}
