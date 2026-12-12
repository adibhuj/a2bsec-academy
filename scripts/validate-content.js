// Usage: node scripts/validate-content.js scripts/content/module-01.json [more files...]
const fs = require('fs');
const path = require('path');

const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'topic-meta.json'), 'utf8'));
const TOP10 = { '12.6': 10, '13.0': 10, '15.0': 10, '18.5': 10, '19.6': 10 };

const words = s => String(s || '').split(/\s+/).filter(Boolean).length;
const isStr = s => typeof s === 'string' && s.trim().length > 0;

function check(file) {
  const errs = [];
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return [`invalid JSON: ${e.message}`]; }
  const mod = data.module;
  const expected = Object.keys(meta).filter(k => k.split('.')[0] === String(mod));
  if (!expected.length) errs.push(`unknown module ${mod}`);
  const topics = data.topics || {};
  for (const k of expected) if (!topics[k]) errs.push(`${k}: missing`);
  for (const [k, t] of Object.entries(topics)) {
    if (!meta[k]) { errs.push(`${k}: not a curriculum topic`); continue; }
    const need = (cond, msg) => { if (!cond) errs.push(`${k}: ${msg}`); };
    need(isStr(t.intro), 'intro required');
    need(Array.isArray(t.what) && t.what.length >= 2 && t.what.every(isStr), 'what needs >= 2 paragraphs');
    need(isStr(t.analogy), 'analogy required');
    need(t.how && isStr(t.how.intro) && Array.isArray(t.how.steps) && t.how.steps.length >= 4, 'how needs intro + >= 4 steps');
    need(Array.isArray(t.why) && t.why.length >= 2 && t.why.every(isStr), 'why needs >= 2 paragraphs');
    const pairs = (arr, min, a, b) => Array.isArray(arr) && arr.length >= min && arr.every(x => x && isStr(x[a]) && isStr(x[b]));
    need(pairs(t.useCases, 4, 'name', 'text'), 'useCases needs >= 4 {name,text}');
    need(pairs(t.risks, 3, 'name', 'text'), 'risks needs >= 3 {name,text}');
    need(pairs(t.defenses, 4, 'name', 'text'), 'defenses needs >= 4 {name,text}');
    need(t.example && isStr(t.example.title) && isStr(t.example.scenario) && isStr(t.example.lesson), 'example needs title, scenario, lesson');
    need(pairs(t.terms, 4, 'term', 'def'), 'terms needs >= 4 {term,def}');
    need(Array.isArray(t.takeaways) && t.takeaways.length >= 3 && t.takeaways.every(isStr), 'takeaways needs >= 3');
    if (TOP10[k]) {
      const ok = Array.isArray(t.top10) && t.top10.length === TOP10[k] && t.top10.every(r =>
        r && isStr(r.id) && isStr(r.name) && isStr(r.what) && isStr(r.why) &&
        Array.isArray(r.examples) && r.examples.length >= 2 && Array.isArray(r.defenses) && r.defenses.length >= 3);
      need(ok, `top10 needs exactly ${TOP10[k]} entries with id, name, what, why, examples[>=2], defenses[>=3]`);
    }
    const total = words(JSON.stringify(t).replace(/"[a-zA-Z0-9]+":/g, ' '));
    need(total >= 750, `too short (${total} words, need >= 750)`);
  }
  return errs;
}

let bad = 0;
for (const f of process.argv.slice(2)) {
  const errs = check(f);
  if (errs.length) { bad++; console.log(`FAIL ${f}`); errs.forEach(e => console.log('  - ' + e)); }
  else console.log(`OK   ${f}`);
}
process.exit(bad ? 1 : 0);
