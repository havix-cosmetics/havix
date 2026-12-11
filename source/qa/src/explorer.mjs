// The state graph: nodes are states, edges are (action, value) pairs. The queue prefers
// targets never visited, then rarely visited, and pushes harder on actions that have failed.
export class Explorer {
  constructor(rnd) { this.rnd = rnd; this.nodes = new Map(); this.edges = new Map(); this.failures = new Map(); }
  key(action, value) { return action + "|" + (value == null ? "" : String(value).slice(0, 12)); }
  recordState(sig) {
    const n = this.nodes.get(sig);
    const isNew = !n;
    this.nodes.set(sig, { visits: (n ? n.visits : 0) + 1 });
    return isNew;
  }
  recordEdge(action, value, toSig) {
    const k = this.key(action, value);
    const e = this.edges.get(k) || { to: new Set(), visits: 0 };
    e.to.add(toSig); e.visits++;
    this.edges.set(k, e);
  }
  noteFailure(action) { this.failures.set(action, (this.failures.get(action) || 0) + 1); }
  // weight = novelty of the targets x rarity of the edge x pull from past failures + noise
  score(action, value) {
    const k = this.key(action, value);
    const e = this.edges.get(k);
    const unvisited = e ? [...e.to].some((t) => !this.nodes.has(t)) : false;
    const novelty = unvisited ? 6 : 1;
    const rarity = 1 / (1 + (e ? e.visits : 0));
    const failed = 1 + 2 * (this.failures.get(action) || 0);
    return novelty * rarity * failed * 1.6 + this.rnd();
  }
  choose(catalogue) {
    const scored = [];
    for (const a of catalogue) {
      const v = a.values && a.values.length ? a.values[Math.floor(this.rnd() * a.values.length)] : null;
      scored.push({ a, v, s: this.score(a.name, v) });
    }
    scored.sort((x, y) => y.s - x.s);
    return this.rnd() < 0.75 ? scored[0] : scored[Math.floor(this.rnd() * scored.length)];
  }
  coverage() { return { states: this.nodes.size, edges: this.edges.size }; }
  toJSON() { return { states: [...this.nodes.keys()], edges: [...this.edges.entries()].map(([k, v]) => [k, [...v.to], v.visits]) }; }
  load(json) { for (const s of json.states || []) this.nodes.set(s, { visits: 1 }); for (const [k, to, v] of json.edges || []) this.edges.set(k, { to: new Set(to), visits: v }); }
}
