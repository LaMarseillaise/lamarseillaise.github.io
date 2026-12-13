import { createExperiment, advance, summarize, distribution, moneyToCents, MAX_ROUNDS } from './model.mjs';
const cash = cents => cents === null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const number = value => new Intl.NumberFormat('en-US').format(value);
const styles = `
:host{display:block;color:#16313d;font:inherit}*{box-sizing:border-box}h2{font:500 clamp(1.6rem,4vw,2.2rem)/1.2 Georgia,serif;margin:0 0 1rem}h3{font-size:1.1rem;margin:0 0 .5rem}p{margin:.6rem 0 1rem}form,.panel{padding:clamp(1rem,3vw,2rem);border:1px solid #8baebc;border-radius:1rem;background:#fff}fieldset{border:0;padding:0;margin:0}legend{font-weight:650;margin-bottom:1rem}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:1rem}label{display:flex;flex-direction:column;gap:.3rem;font-weight:600}input,select,button{font:inherit;font-size:1rem;border:1px solid #627f8c;border-radius:.4rem;min-height:44px}input,select{background:white;color:#16313d;padding:.5rem;width:100%;min-width:0}button{padding:.6rem 1rem;background:#16313d;color:white;cursor:pointer}button.secondary{background:white;color:#16313d}button:disabled{cursor:default;background:#e8eef0;color:#506570}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #14657b;outline-offset:3px}.actions{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem}.hint{color:#425f6b;font-size:.95rem}.error{color:#8b1830;font-weight:650}.panel{margin-top:1.5rem}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:1rem}dl{margin:0}dt{font-size:.9rem;color:#425f6b}dd{font-size:clamp(1.2rem,3vw,1.4rem);font-variant-numeric:tabular-nums;margin:.2rem 0;overflow-wrap:anywhere}.plot{width:100%;height:auto;display:block}.table-wrap{overflow:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}caption{text-align:left;font-weight:650;padding:1rem 0}th,td{text-align:right;padding:.5rem;border-bottom:1px solid #bfd6df}th:first-child,td:first-child{text-align:left}summary{cursor:pointer;min-height:44px;padding:.5rem 0}.status{min-height:3.5em}svg text{font:14px sans-serif;fill:#425f6b}@media(max-width:600px){svg text{display:none}}@media(forced-colors:active){.sample{stroke:CanvasText}.expected{stroke:LinkText}}`;
export class StPetersburgLottery extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${styles}</style>
      <form><fieldset><legend>Set up an experiment</legend><div class="fields">
        <label>Entry price ($)<input name="fee" type="number" value="5" min="0" max="10000" step="0.01" required></label>
        <label>Payout ceiling<select name="cap"><option value="1">$2</option><option value="4">$16</option><option value="8">$256</option><option value="12">$4,096</option><option value="16" selected>$65,536</option><option value="20">$1,048,576</option></select></label>
        <label>How to play<select name="mode"><option value="independent">Independent trials</option><option value="bankroll">Limited bankroll</option></select></label>
        <label>Starting bankroll ($)<input name="bankroll" type="number" value="100" min="0" max="1000000" step="0.01" required disabled></label>
        <label>Replay seed<input name="seed" type="number" value="1713" min="0" max="4294967295" step="1" required aria-describedby="seed-help"></label>
      </div></fieldset>
      <p class="hint" id="seed-help">Same seed and settings, same sequence. Change the seed to explore a different sequence. This is pseudorandom play money.</p>
      <p class="hint">Independent trials can continue through losses without a funding limit. Limited bankroll stops before you cannot pay the next entry price. The payout ceiling is per round; the house has no overall funding limit.</p>
      <button type="submit">Start / reset experiment</button><p class="hint" id="pending">Changing settings pauses play. Start a new experiment to apply them and clear results.</p><p id="error" class="error" role="alert"></p></form>
      <section class="panel" aria-labelledby="play-title"><h2 id="play-title">What would you pay?</h2><p id="settings"></p>
      <div class="actions"><button type="button" data-rounds="1">Play one round</button><button type="button" data-rounds="100">Run 100</button><button type="button" data-rounds="10000">Run 10,000</button></div>
      <p id="status" class="status" role="status" aria-live="polite" aria-atomic="true"></p>
      <div class="metrics"><dl><dt>Rounds played</dt><dd id="rounds">0</dd></dl><dl><dt>Average payout</dt><dd id="mean">—</dd></dl><dl><dt>Median payout</dt><dd id="median">—</dd></dl><dl><dt>Total net gain / loss</dt><dd id="net">$0.00</dd></dl><dl><dt>Profitable rounds</dt><dd id="profitable">—</dd></dl><dl><dt id="balance-label">Bankroll</dt><dd id="balance">—</dd></dl></div>
      <p class="hint">Payout is before the entry price. A profitable round pays strictly more than its price; a break-even round is not counted as profitable.</p></section>
      <section class="panel" aria-labelledby="chart-title"><h2 id="chart-title">The average can take its time</h2><p id="expectation"></p>
      <svg class="plot" viewBox="0 0 640 250" role="img" aria-label="Running average payout chart"><title>Running average payout</title><desc id="chart-description">No rounds yet.</desc><line x1="65" y1="210" x2="620" y2="210" stroke="#627f8c"/><line x1="65" y1="20" x2="65" y2="210" stroke="#627f8c"/><path class="expected" stroke="#7a3b00" stroke-width="2" stroke-dasharray="6 4" fill="none"/><path class="sample" stroke="#14657b" stroke-width="3" fill="none"/><text x="65" y="240">Round 1</text><text id="last-round" x="620" y="240" text-anchor="end">0</text><text id="chart-max" x="60" y="25" text-anchor="end">0</text><text x="60" y="211" text-anchor="end">$0</text></svg>
      <p id="chart-range" class="hint"></p><p class="hint">Solid: observed average payout. Dashed: exact expected payout with this ceiling. The vertical scale adapts to the results. The numbers above and outcome table below provide a text alternative.</p>
      <p class="hint">On narrow screens, scroll a table sideways to see every column.</p><details><summary>Inspect outcomes and probabilities</summary><div class="table-wrap" tabindex="0" role="region" aria-label="Payout distribution"><table><caption>All payout buckets in this experiment</caption><thead><tr><th scope="col">Payout</th><th scope="col">Probability</th><th scope="col">Observed count</th></tr></thead><tbody id="distribution"></tbody></table></div></details>
      <details open><summary>Latest rounds</summary><div class="table-wrap" tabindex="0" role="region" aria-label="Latest rounds"><table><caption>Up to eight most recent rounds, newest first</caption><thead><tr><th scope="col">Round</th><th scope="col">Coin sequence</th><th scope="col">Payout</th><th scope="col">Net</th></tr></thead><tbody id="recent"></tbody></table></div><p class="hint">T = tails; H = heads. At the ceiling we stop without another flip: later heads cannot increase the payout.</p></details></section>`;
    this.form = root.querySelector('form');
    this.form.addEventListener('input', () => {
      this.form.elements.bankroll.disabled = this.form.elements.mode.value !== 'bankroll';
      this.buttonsDisabled(true);
      this.set('status', 'Settings changed. Start a new experiment to play with these settings.');
    });
    this.form.addEventListener('submit', event => { event.preventDefault(); this.reset(); });
    root.querySelectorAll('[data-rounds]').forEach(button => button.addEventListener('click', () => this.play(Number(button.dataset.rounds))));
    this.reset();
  }
  set(id, value) { this.shadowRoot.getElementById(id).textContent = value; }
  buttonsDisabled(value) { this.shadowRoot.querySelectorAll('[data-rounds]').forEach(b => { b.disabled = value; }); }
  reset() {
    try {
      const f = this.form.elements;
      this.state = createExperiment({ fee: moneyToCents(f.fee.value), bankroll: f.mode.value === 'bankroll' ? moneyToCents(f.bankroll.value) : 0, cap: Number(f.cap.value), seed: Number(f.seed.value), mode: f.mode.value });
      this.set('error', '');
      this.render();
      const blocked = this.state.config.mode === 'bankroll' && this.state.balance < this.state.config.fee;
      this.buttonsDisabled(blocked);
      this.set('status', blocked ? 'Your bankroll cannot cover one entry. Change the price or bankroll and reset.' : 'Ready. Play one round or run a batch.');
    } catch (error) { this.set('error', error.message); this.buttonsDisabled(true); }
  }
  play(count) {
    const result = advance(this.state, count);
    this.render();
    let message = `${number(result.completed)} round${result.completed === 1 ? '' : 's'} played. Total net ${cash(summarize(this.state).net)}.`;
    if (count === 1 && result.completed) {
      const last = this.state.recent[0];
      message += ` Payout ${cash(last.payout)}; ${last.ceiling ? 'ceiling reached.' : `first heads on flip ${last.level}.`}`;
    }
    if (result.reason === 'funds') message += ' Stopped: bankroll cannot cover the next entry.';
    if (result.reason === 'limit') message += ` Experiment limit of ${number(MAX_ROUNDS)} rounds reached. Reset to play again.`;
    this.buttonsDisabled(result.reason !== 'ready');
    this.set('status', message);
  }
  render() {
    const s = this.state, c = s.config, stats = summarize(s);
    this.set('settings', `${cash(c.fee)} entry · ${cash(100 * 2 ** c.cap)} ceiling · seed ${c.seed} · ${c.mode === 'bankroll' ? 'limited bankroll' : 'independent trials'}`);
    for (const [id, value] of Object.entries({ rounds: number(s.rounds), mean: cash(stats.mean), median: cash(stats.median), net: cash(stats.net), profitable: stats.profitable === null ? '—' : `${(100 * stats.profitable).toFixed(1)}%`, balance: c.mode === 'bankroll' ? cash(s.balance) : 'Not limited' })) this.set(id, value);
    this.set('expectation', `With this ceiling, the exact expected payout is ${cash(stats.expected)} per round; expected net is ${cash(stats.expected - c.fee)}. That is a probability-weighted average, not a promised result for your session.`);
    this.shadowRoot.getElementById('distribution').innerHTML = distribution(c.cap).map((row, i) => `<tr><th scope="row">${cash(row.payout)}${i === c.cap - 1 ? ' (ceiling)' : ''}</th><td>1 in ${number(1 / row.probability)}</td><td>${number(s.counts[i])}</td></tr>`).join('');
    this.shadowRoot.getElementById('recent').innerHTML = s.recent.length ? s.recent.map(r => `<tr><th scope="row">${number(r.round)}</th><td>${'T '.repeat(r.level - 1)}${r.ceiling ? 'ceiling' : 'H'}</td><td>${cash(r.payout)}</td><td>${cash(r.net)}</td></tr>`).join('') : '<tr><td colspan="4">No rounds yet.</td></tr>';
    // All values are inspected for the scale; downsampling is display-only.
    const top = s.history.reduce((m, v) => Math.max(m, v), stats.expected) * 1.12;
    const x = index => 65 + (s.rounds > 1 ? index / (s.rounds - 1) : 0) * 555;
    const y = value => 210 - value / top * 190;
    const points = s.history.map((v, i) => ({ v, i })).filter(p => p.i % Math.max(1, Math.ceil(s.rounds / 800)) === 0 || p.i === s.rounds - 1);
    this.shadowRoot.querySelector('.sample').setAttribute('d', points.map((p, i) => `${i ? 'L' : 'M'}${x(p.i).toFixed(2)},${y(p.v).toFixed(2)}`).join(' ') + (s.rounds === 1 ? ' l2,0' : ''));
    this.shadowRoot.querySelector('.expected').setAttribute('d', `M65,${y(stats.expected)} H620`);
    this.set('chart-range', `Rounds ${s.rounds ? '1–' + number(s.rounds) : 'not started'} · Vertical scale ${cash(0)}–${cash(top)}.`);
    this.set('last-round', number(s.rounds)); this.set('chart-max', '$' + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(top / 100));
    this.set('chart-description', `${s.rounds} rounds. Current average payout ${cash(stats.mean)}; expected payout ${cash(stats.expected)}. At most 801 points are displayed; statistics use every round.`);
  }
}
customElements.define('st-petersburg-lottery', StPetersburgLottery);
