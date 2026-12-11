// A corpus of sequences that produced new coverage or a failure, and the mutations that make
// them into new sequences: insert, delete, repeat, reorder.
export class Mutator {
  constructor(rnd) { this.rnd = rnd; this.corpus = []; }
  add(seq) { if (seq.length) this.corpus.push(seq.slice(-8)); if (this.corpus.length > 200) this.corpus.shift(); }
  mutate() {
    if (!this.corpus.length) return null;
    const base = this.corpus[Math.floor(this.rnd() * this.corpus.length)].slice();
    const op = ["insert", "delete", "repeat", "reorder"][Math.floor(this.rnd() * 4)];
    const at = Math.floor(this.rnd() * Math.max(1, base.length));
    if (op === "insert") base.splice(at, 0, base[Math.floor(this.rnd() * base.length)]);
    if (op === "delete" && base.length > 1) base.splice(at, 1);
    if (op === "repeat") base.push(...base.slice(-2));
    if (op === "reorder") base.sort(() => this.rnd() - 0.5);
    return { op, seq: base.slice(0, 6) };
  }
  toJSON() { return { corpus: this.corpus }; }
  load(json) { this.corpus = json.corpus || []; }
}
