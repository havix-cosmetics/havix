# qa — the walker

A coverage-guided explorer for the built site. It is not part of the site's build and `npm test`
does not run it.

    node qa/cli.mjs props [--seed N]                     # quantified properties + differential model check
    node qa/cli.mjs walk --seed N --steps N --port N     # browser walk over the state graph

## What is where

- `config.mjs` — base URL, widths, workers, step budget, seed, timeouts, artifact folder.
- `src/model.mjs` — a reference implementation of pricing and cart arithmetic, written from the
  spec, deliberately independent of the site's code.
- `src/properties.mjs` — the invariants as quantified properties, run over generated inputs.
- `src/explorer.mjs` — the state graph and its priority queue (novelty, rarity, past failures).
- `src/fuzzer.mjs` — the value shapes: boundaries, Arabic-Indic digits, spaces, leading zeros.
- `src/mutator.mjs` — a corpus of sequences that produced coverage or a failure, and mutations.
- `src/shrinker.mjs` — delta debugging down to a minimal reproducing sequence.
- `src/invariants/` — one file per group: layout, images, console, cart, checkout.
- `src/reporter.mjs` — artifacts per seed: summary.json, failures.json, graph.json, corpus.json,
  and a screenshot per failure.

## How to read a run

`summary.json` gives steps, assertions, states, edges, failures, the false positives corrected
before judging, and steps per minute. `failures.json` gives each failure with its action tail,
which is the replay: run the same seed and the same sequence reproduces it.
