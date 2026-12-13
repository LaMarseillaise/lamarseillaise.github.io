# St. Petersburg lottery

A buildless, browser-local native custom element. Load `lottery.mjs` and place
`<st-petersburg-lottery></st-petersburg-lottery>` anywhere. Each instance owns its
Shadow DOM and state; it installs no document/window listeners, timers, cookies,
storage, or network requests. Reconnecting an existing element preserves its
experiment. The page keeps the rules and mathematics readable without JavaScript.

Andur selected the subject and interaction concept. Code and automated checks
were developed with AI assistance. This is portfolio design and implementation,
not evidence of professional statistical modeling or production AI integration.

## Model

The uncapped reference game pays 2^n dollars on the first heads at flip n.
The executable version pays min(2^n, 2^m) dollars, for ceiling exponent m in 1..20.
The final bucket has probability 2^(1-m), **not** 2^-m: it includes all later
first-head positions. Its expected payout is m+1 dollars. The simulator stops
flipping at m-1 tails because the remaining flips cannot change that payout.
No individual simulated payout or total is infinite.

Currency is integer cents (input at most two decimal places). Entry prices are
0..10,000 dollars; starting bankrolls are 0..1,000,000 dollars. A hard visible
100,000-round session limit keeps all totals safely below Number.MAX_SAFE_INTEGER.
Independent trials have no funding constraint. Limited-bankroll mode checks
affordability **before** each round; wins replenish the bankroll. The house has
no aggregate budget, only a per-round payout ceiling.

Mulberry32 provides repeatable pseudorandom draws, not cryptographic randomness
or a mathematically infinite source. Same seed/configuration gives the same
sequence regardless of batching. Changing the ceiling consumes different draws,
so cross-ceiling sessions are not paired trials. Changes pause play until reset.
The graph samples up to 801 positions for display; all outcomes enter statistics.
The adaptive graph, metrics, probability table, and latest-round table agree on
the same session. Profitable means strictly greater payout than entry price.

## Verification

Run from the repository root:

```sh
node projects/st-petersburg/check.mjs
python3 scripts/check-site.py
```

The model check enumerates every coin string through ceiling exponent 12;
compares bucket probabilities and weighted expectations; tests all ceilings
through 20; and checks manually constructed payouts, median/net, bankroll
exhaustion, free/break-even entries, replay across batch sizes, integer limits,
and malformed inputs. It does not establish browser interaction correctness.

December 12, 2026 checks passed: model assertions above, module syntax, static
component IDs and ARIA references, site links and deterministic content rendering,
and git diff whitespace. An isolated headless Chromium run verified keyboard and
touch play, batch/replay, pending settings/reset, bankroll stopping and free entry,
two independent instances, reconnect, and JavaScript-disabled fallback. No page
horizontal overflow at 320, 375, 768, or 1280 pixels or at 200% root text size.
Desktop/mobile screenshots were inspected; money metrics and small-screen graph
labels were adjusted for readability. Tables scroll within their own region.
This is a Chromium smoke check, not a screen-reader or cross-browser audit.

Serve the repository root to preview `/projects/st-petersburg/`.

## Source

[Stanford Encyclopedia of Philosophy: The St. Petersburg Paradox](https://plato.stanford.edu/entries/paradox-stpetersburg/),
accessed December 12, 2026. The capped distribution and exact expectation here
are derived directly from the stated rules. Simulated sessions illustrate those
rules; they do not prove the uncapped divergence or settle expected-utility theory.
