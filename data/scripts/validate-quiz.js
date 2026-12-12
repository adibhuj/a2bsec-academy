/**
 * Validates quiz banks in scripts/content/quiz-XX.json.
 *   node scripts/validate-quiz.js scripts/content/quiz-*.json
 *
 * Format: {"module": N, "questions": {"n.t": [["E|M|H", "question", ["correct", "wrong", "wrong", "wrong"], "explanation"], ...]}}
 * The first option is the correct one (the app shuffles options on every attempt).
 */
const fs = require('fs');
const path = require('path');

const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'topic-meta.json'), 'utf8'));
const TOP10 = new Set(['12.6', '13.0', '15.0', '18.5', '19.6']);
const files = process.argv.slice(2);
let failed = false;

for (const f of files) {
  const errs = [];
  let doc;
  try { doc = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`FAIL ${f}: ${e.message}`); failed = true; continue; }
  const keys = Object.keys(meta).filter(k => Number(k.split('.')[0]) === doc.module);
  let longestCorrect = 0, total = 0;
  for (const k of keys) {
    const qs = doc.questions && doc.questions[k];
    if (!Array.isArray(qs)) { errs.push(`${k}: missing`); continue; }
    const min = TOP10.has(k) ? 12 : 8;
    if (qs.length < min) errs.push(`${k}: ${qs.length} questions, need ${min}`);
    const mix = { E: 0, M: 0, H: 0 };
    const seen = new Set();
    qs.forEach((q, i) => {
      const at = `${k}#${i + 1}`;
      if (!Array.isArray(q) || q.length !== 4) { errs.push(`${at}: must be [difficulty, question, options, explanation]`); return; }
      const [d, text, opts, ex] = q;
      if (!(d in mix)) errs.push(`${at}: difficulty must be E, M or H`); else mix[d]++;
      if (typeof text !== 'string' || text.length < 15) errs.push(`${at}: question too short`);
      if (seen.has(text)) errs.push(`${at}: duplicate question`); seen.add(text);
      if (!Array.isArray(opts) || opts.length !== 4 || opts.some(o => typeof o !== 'string' || !o.trim())) { errs.push(`${at}: need 4 non-empty options`); return; }
      if (new Set(opts.map(o => o.trim().toLowerCase())).size !== 4) errs.push(`${at}: duplicate options`);
      if (opts.some(o => /all of the above|none of the above|both a and b/i.test(o))) errs.push(`${at}: avoid "all/none of the above" (options are shuffled)`);
      if (typeof ex !== 'string' || ex.length < 60) errs.push(`${at}: explanation must teach (>= 60 chars)`);
      const lens = opts.map(o => o.length);
      total++;
      if (lens[0] > Math.max(...lens.slice(1))) longestCorrect++;
    });
    if (mix.E < 2 || mix.M < 2 || mix.H < 2) errs.push(`${k}: needs at least 2 easy, 2 medium and 2 hard (has ${mix.E}/${mix.M}/${mix.H})`);
  }
  const rate = total ? longestCorrect / total : 0;
  if (rate > 0.4) errs.push(`correct answer is the longest option in ${Math.round(rate * 100)}% of questions (max 40%)`);
  if (errs.length) { failed = true; console.log(`FAIL ${f}\n  ${errs.join('\n  ')}`); }
  else console.log(`OK   ${f} (${total} questions, longest-is-correct ${Math.round(rate * 100)}%)`);
}
process.exit(failed ? 1 : 0);
