/* Checks every mapped topic file: cover image exists, quiz bank has >= 8 questions, no inline font styles. node scripts/audit-topics.js */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/index.json'), 'utf8'));
let topics = 0, questions = 0;
const problems = [];
for (const [key, file] of Object.entries(idx.files)) {
  if (!key.startsWith('t:')) continue;
  topics++;
  const doc = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const c = doc.content || {};
  const qs = c.questions || [];
  questions += qs.length;
  const img = ((c.desc || '').match(/<img src="([^"]+)"/) || [])[1];
  if (qs.length < 8) problems.push(`${key}: ${qs.length} questions`);
  if (!img || !img.includes('/topics/') || !fs.existsSync(path.join(ROOT, img))) problems.push(`${key}: cover missing (${img})`);
  if (/font-family|font-size/.test(JSON.stringify(c))) problems.push(`${key}: inline font style`);
}
console.log(`topics ${topics}, questions ${questions}`);
console.log(problems.length ? problems.join('\n') : 'no problems');
process.exit(problems.length ? 1 : 0);
