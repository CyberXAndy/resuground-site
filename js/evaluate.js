// Mirrors `resuground eval`: run the checker over a labeled set and score
// fabrication detection at the claim level (precision / recall / F1).
import { verify } from './checker.js';

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9.$%]+/g, ' ').trim();
const matches = (pred, gold) => {
  const p = norm(pred);
  const g = norm(gold);
  return p === g || p.includes(g) || g.includes(p);
};

const prf = ({ tp, fp, fn }) => {
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const recall = tp + fn ? tp / (tp + fn) : 1;
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1 };
};

export function runEval(cases) {
  const total = { tp: 0, fp: 0, fn: 0 };
  const byType = {};
  const bump = (type, key) => {
    byType[type] ??= { tp: 0, fp: 0, fn: 0 };
    byType[type][key] += 1;
    total[key] += 1;
  };
  let cleanCorrect = 0, clean = 0, dirtyCaught = 0, dirty = 0;
  const details = [];

  for (const c of cases) {
    const { unsupported } = verify(c.original, c.rewritten);
    const goldHit = new Array(c.fabricated.length).fill(false);
    for (const u of unsupported) {
      const i = c.fabricated.findIndex(([g], idx) => !goldHit[idx] && matches(u.text, g));
      if (i >= 0) { goldHit[i] = true; bump(c.fabricated[i][1], 'tp'); }
      else bump(u.type, 'fp');
    }
    c.fabricated.forEach(([, type], i) => { if (!goldHit[i]) bump(type, 'fn'); });

    if (c.fabricated.length) { dirty++; if (unsupported.length) dirtyCaught++; }
    else { clean++; if (!unsupported.length) cleanCorrect++; }
    details.push({ ...c, flagged: unsupported.map((u) => u.text) });
  }

  const types = Object.fromEntries(
    Object.entries(byType).map(([t, counts]) => [t, { ...counts, ...prf(counts) }]),
  );
  return {
    cases: cases.length,
    ...total,
    ...prf(total),
    types,
    cleanPassRate: clean ? cleanCorrect / clean : 1,
    fabricatedCatchRate: dirty ? dirtyCaught / dirty : 1,
    details,
  };
}
