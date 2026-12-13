import assert from 'node:assert/strict';
import { createExperiment, draw, advance, summarize, distribution, moneyToCents, MAX_ROUNDS } from './model.mjs';
const base = { fee: 500, bankroll: 10000, cap: 16, seed: 1713, mode: 'independent' };
// Enumerate every equally likely length-(cap-1) coin string independently.
for (let cap = 1; cap <= 12; cap++) {
  const counts = Array(cap).fill(0), paths = 2 ** (cap - 1);
  let total = 0;
  for (let bits = 0; bits < paths; bits++) {
    let used = 0;
    const outcome = draw(cap, () => ((bits >>> used++) & 1) ? .75 : .25);
    counts[outcome.level - 1]++;
    total += outcome.payout;
    assert.ok(used <= cap - 1);
  }
  assert.equal(total / paths, (cap + 1) * 100);
  const expected = distribution(cap);
  assert.equal(expected.reduce((sum, row) => sum + row.probability, 0), 1);
  expected.forEach((row, i) => assert.equal(counts[i] / paths, row.probability));
}
for (let cap = 1; cap <= 20; cap++) {
  assert.equal(distribution(cap).reduce((sum, row) => sum + row.probability * row.payout, 0), 100 * (cap + 1));
}
assert.deepEqual(draw(4, () => .25), { level: 1, payout: 200, ceiling: false });
assert.deepEqual(draw(4, () => .75), { level: 4, payout: 1600, ceiling: true });
assert.deepEqual(draw(1, () => { throw Error('Unneeded coin flip'); }), { level: 1, payout: 200, ceiling: true });
// Four manually specified outcomes: $2, $4, $8, $16.
const manual = createExperiment({ ...base, cap: 4 });
const sequence = [.25, .75, .25, .75, .75, .25, .75, .75, .75];
manual.random = () => sequence.shift();
advance(manual, 4);
assert.deepEqual(summarize(manual), { mean: 750, median: 600, net: 1000, expected: 500, profitable: .5 });
assert.equal(manual.balance, 11000);
const bankrupt = createExperiment({ ...base, fee: 500, bankroll: 500, cap: 1, mode: 'bankroll' });
assert.deepEqual(advance(bankrupt, 100), { completed: 1, reason: 'funds' });
assert.equal(bankrupt.balance, 200);
assert.deepEqual(advance(bankrupt, 1), { completed: 0, reason: 'funds' });
const empty = createExperiment({ ...base, bankroll: 0, mode: 'bankroll' });
assert.equal(advance(empty, 1).completed, 0);
const free = createExperiment({ ...base, bankroll: 0, fee: 0, mode: 'bankroll' });
assert.equal(advance(free, 100).completed, 100);
const exact = createExperiment({ ...base, fee: 200, bankroll: 200, cap: 1, mode: 'bankroll' });
assert.equal(advance(exact, 100).completed, 100);
assert.equal(exact.balance, 200);
assert.equal(summarize(exact).profitable, 0);
const replayA = createExperiment(base), replayB = createExperiment(base);
advance(replayA, 1000);
for (let i = 0; i < 10; i++) advance(replayB, 100);
assert.deepEqual(replayA.history, replayB.history);
assert.deepEqual(replayA.counts, replayB.counts);
assert.deepEqual(summarize(replayA), summarize(replayB));
assert.equal(replayA.recent.length, 8);
assert.equal(summarize(createExperiment(base)).median, null);
const maximum = createExperiment({ ...base, cap: 20 });
maximum.random = () => .75;
assert.equal(advance(maximum, MAX_ROUNDS).reason, 'limit');
assert.equal(advance(maximum, 1).completed, 0);
assert.ok(Number.isSafeInteger(maximum.total));
assert.equal(maximum.total, 100 * 2 ** 20 * MAX_ROUNDS);
for (const [input, cents] of [['0', 0], ['5.01', 501], ['0.1', 10], ['1000000', 100000000]]) assert.equal(moneyToCents(input), cents);
for (const input of ['', '-1', '1.001', 'NaN', 'Infinity', '1e3', '1000001']) assert.throws(() => moneyToCents(input));
for (const [key, value] of [['fee', -1], ['fee', 1.5], ['bankroll', Infinity], ['cap', 0], ['cap', 21], ['seed', -1], ['seed', 2 ** 32], ['mode', 'credit']]) assert.throws(() => createExperiment({ ...base, [key]: value }));
for (const value of [-1, 1, NaN, Infinity]) assert.throws(() => draw(2, () => value));
for (const value of [0, -1, 1.5, MAX_ROUNDS + 1]) assert.throws(() => advance(createExperiment(base), value));
console.log('PASS: exhaustive coin paths through ceiling 2^12; exact distributions/expectations through 2^20; manual payout/median/net; bankroll and free-entry boundaries; seeded batch replay; 100,000-round exact-integer limit; invalid inputs.');
