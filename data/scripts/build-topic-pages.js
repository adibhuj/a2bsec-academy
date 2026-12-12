/**
 * Renders scripts/content/module-XX.json into the per-topic lesson files the app loads.
 *
 *   node scripts/build-topic-pages.js
 *
 * Layout of every topic page: heading (short title) -> cover image -> lesson -> subtopic sections.
 * Lesson HTML carries no inline fonts or colours, so the site theme styles every topic the same way.
 * Hand-written subtopics (ids not created by this script), custom quizzes and attached resources are kept.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RICH = '__RICH_HTML__:';
const meta = JSON.parse(fs.readFileSync(path.join(__dirname, 'topic-meta.json'), 'utf8'));

const pad = n => String(n).padStart(2, '0');
const topicFile = (m, i) => `data/topics/module-${pad(m)}/topic-${pad(i + 1)}.json`;
const coverFile = (m, i) => `data/assets/topics/module-${pad(m)}/topic-${pad(i + 1)}/images/cover.webp`;
const moduleImage = m => `data/assets/site/modules/module-${pad(m)}.webp`;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code>$1</code>');
const p = s => `<p>${inline(s)}</p>`;
const ul = items => `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
const named = arr => ul(arr.map(x => `<strong>${inline(x.name)}.</strong> ${inline(x.text)}`));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Hand-written HTML keeps its structure; only font, size, colour and spacing styles are removed. */
function normalizeRich(html) {
  if (!html) return html;
  const prefixed = html.startsWith(RICH);
  let body = prefixed ? html.slice(RICH.length) : html;
  body = body.replace(/\sstyle="([^"]*)"/g, (_, css) => {
    const keep = css.split(';').map(d => d.trim()).filter(d => /^text-align\s*:/i.test(d));
    return keep.length ? ` style="${keep.join('; ')}"` : '';
  });
  return prefixed ? RICH + body : body;
}

function sub(key, title, html) {
  return { id: `sub_${key.replace('.', '_')}_${slug(title).slice(0, 40)}`, title, body: RICH + html };
}

function render(key, t, short, existing, questions) {
  const [m, i] = key.split('.').map(Number);
  const cover = fs.existsSync(path.join(ROOT, coverFile(m, i))) ? coverFile(m, i) : moduleImage(m);
  const prevDesc = existing && existing.content && existing.content.desc;
  const handWrittenIntro = prevDesc && /^__RICH_HTML__:<div style="color: rgb\(0, 0, 0\)/.test(prevDesc);

  let desc = `<figure><img src="${cover}" alt="${esc(short)}"></figure>`;
  desc += handWrittenIntro ? normalizeRich(prevDesc).slice(RICH.length) : p(t.intro);
  desc += '<h2>What it is</h2>' + t.what.map(p).join('');
  desc += '<h3>Think of it like this</h3>' + p(t.analogy);
  desc += '<h2>How it works</h2>' + p(t.how.intro) + `<ol>${t.how.steps.map(s => `<li>${inline(s)}</li>`).join('')}</ol>`;
  desc += '<h2>Why it matters</h2>' + t.why.map(p).join('');

  const subs = [
    sub(key, 'Where it is used in the real world', named(t.useCases)),
    sub(key, 'What can go wrong', named(t.risks)),
    sub(key, 'How to defend it', named(t.defenses)),
    sub(key, `Worked example: ${t.example.title}`,
      p(t.example.scenario) +
      (t.example.code ? `<pre><code>${esc(t.example.code)}</code></pre>` : '') +
      `<p><strong>Lesson:</strong> ${inline(t.example.lesson)}</p>`),
  ];
  for (const r of t.top10 || []) {
    subs.push(sub(key, `${r.id}: ${r.name}`,
      p(r.what) +
      '<h4>Why it matters</h4>' + p(r.why) +
      '<h4>Real-world examples</h4>' + ul(r.examples.map(inline)) +
      '<h4>How to defend</h4>' + ul(r.defenses.map(inline))));
  }
  subs.push(sub(key, 'Key terms',
    '<table><thead><tr><th>Term</th><th>Meaning</th></tr></thead><tbody>' +
    t.terms.map(x => `<tr><td><strong>${inline(x.term)}</strong></td><td>${inline(x.def)}</td></tr>`).join('') +
    '</tbody></table>'));
  subs.push(sub(key, 'Key takeaways', ul(t.takeaways.map(inline))));

  const prev = (existing && existing.content) || {};
  const handSubs = (prev.subtopics || [])
    .filter(s => s && !String(s.id).startsWith('sub_'))
    .map(s => Object.assign({}, s, { body: normalizeRich(s.body) }));

  const content = Object.assign({}, prev, {
    desc: RICH + desc,
    items: prev.items || [],
    subtopics: handSubs.concat(subs),
  });
  if (questions) content.questions = questions;
  return { format: 'sentinel-topic', version: 2, key: `t:${key}`, title: short, content };
}

/* ---- load content ---- */
const contentDir = path.join(__dirname, 'content');
const topics = {};
const quizzes = {};
if (fs.existsSync(contentDir)) {
  for (const f of fs.readdirSync(contentDir).filter(f => /^module-\d+\.json$/.test(f))) {
    Object.assign(topics, JSON.parse(fs.readFileSync(path.join(contentDir, f), 'utf8')).topics);
  }
  for (const f of fs.readdirSync(contentDir).filter(f => /^quiz-\d+\.json$/.test(f))) {
    Object.assign(quizzes, JSON.parse(fs.readFileSync(path.join(contentDir, f), 'utf8')).questions);
  }
}

const curPath = path.join(ROOT, 'data/custom/curriculum-additions.json');
const cur = JSON.parse(fs.readFileSync(curPath, 'utf8'));
const titles = cur.content.titles = cur.content.titles || {};
const ownerTitles = { '1.3': 'Training, Validation, Overfitting & Loss' };

const idxPath = path.join(ROOT, 'data/index.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));

let built = 0, withQuiz = 0;
const missing = [];
for (const [key, [shortTitle]] of Object.entries(meta)) {
  const [m, i] = key.split('.').map(Number);
  const short = ownerTitles[key] || shortTitle;
  titles[key] = short;
  const t = topics[key];
  if (!t) { missing.push(key); continue; }
  const file = path.join(ROOT, topicFile(m, i));
  const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(render(key, t, short, existing, quizzes[key]), null, 2) + '\n');
  idx.files[`t:${key}`] = topicFile(m, i);
  built++;
  if (quizzes[key]) withQuiz++;
}

fs.writeFileSync(curPath, JSON.stringify(cur, null, 2) + '\n');
idx.exported = new Date().toISOString();
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n');

console.log(`built ${built} topic pages (${withQuiz} with new quiz banks); short titles set for ${Object.keys(meta).length} topics`);
if (missing.length) console.log(`no content yet for ${missing.length}: ${missing.join(' ')}`);
