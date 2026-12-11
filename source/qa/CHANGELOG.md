# Suite changelog

## seed 11, first CLI walk
- Added: the CLI (`props`, `walk`), the reference model, eight quantified properties, the state
  graph, the value fuzzer, the mutation corpus, the shrinker, five invariant groups, the reporter.
- Found: the resolver applied a percentage above the 90 cap if it reached the file by hand;
  `computeOffer` now refuses it, sharing `MAX_PERCENT` with the admin's validation and message.
- Covered: 8 properties, ~14,000 generated cases per seed, plus a differential check of the site's
  resolver against the reference model over 3,900 price/line pairs.
- Steps this run: 14 (10 walked + 4 mutated), 70 assertions, 4 states, 9 edges.
