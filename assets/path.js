/* Pathway pages: stage chrome, copy buttons, saved checklists, code excerpts, annotated repo map. Needs engine.js first. */
{
const {esc, hl, load, save} = window.FDE;
const STAGES = [
  {t: 'Set up', o: 'Clone a repository and open it in your editor.'},
  {t: 'Orient', o: 'Say what an app is and how it is organised, without a README.'},
  {t: 'Run it', o: 'Start the app, on your Mac or in Codespaces, and call it.'},
  {t: 'Read it', o: 'Follow one request through the code, file by file.'},
  {t: 'See the data', o: 'Look inside the database and connect rows to code.'},
  {t: 'Break and fix', o: 'Debug real failures from logs, with your AI tool.'},
  {t: 'Change it', o: 'Add a small feature with an agent and open a pull request.'},
  {t: 'Ship it', o: 'Deploy the app with Docker to a cloud host.'},
  {t: 'Integrate', o: 'Connect to an outside system: Stripe test mode, webhooks, idempotency.'},
  {t: 'Add AI', o: 'Put an LLM call and a simple agent into the app.'},
  {t: 'Repeat, unfamiliar', o: 'Do stages 1 to 5 in a language you have never seen.'}
];
const LEVEL = n => n <= 4 ? 'Basics' : n <= 8 ? 'Advanced' : 'Expert';
const LC = n => n <= 4 ? '#00805f' : n <= 8 ? '#2f6fdf' : '#c2361f';
const BUILT = 5; // stages 0..4
const ZONES = {manifest: ['Manifest', '#6e56cf'], entry: ['Entry point', '#e5484d'], backend: ['Backend', '#2f6fdf'], data: ['Data', '#c27c0e'], frontend: ['Frontend', '#12a594'], config: ['Config', '#d6409f'], integrations: ['Integrations', '#f76b15'], tests: ['Tests', '#46a758'], devops: ['DevOps', '#0091b3'], noise: ['Noise', '#80838d']};
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const stageDone = (s, n) => { const c = (s.path || {})[n]; return c && c.length && c.every(Boolean); };

function chrome(n) {
  const top = document.querySelector('.top');
  if (top) top.prepend(el('div', 'bar', `<a href="../index.html">FDE Foundations Lab</a><span class="where">${LEVEL(n)}, stage ${n} of ${STAGES.length - 1}</span>`));
  const link = (k, dir) => k < 0 || k >= STAGES.length ? '<span></span>' : k < BUILT ? `<a href="stage-${k}.html">${dir === 'p' ? '◀ ' : ''}Stage ${k}: ${esc(STAGES[k].t)}${dir === 'n' ? ' ▶' : ''}</a>` : `<span>Stage ${k}: ${esc(STAGES[k].t)} (coming next)</span>`;
  document.body.appendChild(el('footer', 'foot', `<div class="in">${link(n - 1, 'p')}<a href="../index.html">Pathway</a>${link(n + 1, 'n')}</div>`));
}

function copyButtons() {
  document.querySelectorAll('.cmd').forEach(c => {
    const pre = c.querySelector('pre'); const b = el('button', 'btn cp', 'Copy');
    b.onclick = async () => { try { await navigator.clipboard.writeText(pre.textContent.replace(/^\$ /gm, '')); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Select and copy'; } setTimeout(() => b.textContent = 'Copy', 1800); };
    c.appendChild(b);
  });
}

function checklists(n) {
  document.querySelectorAll('ul.check').forEach(ul => {
    const s = load(); s.path = s.path || {}; const items = [...ul.children];
    const got = s.path[n] || items.map(() => false);
    items.forEach((li, i) => {
      const id = `ck-${n}-${i}`;
      li.innerHTML = `<label for="${id}"><input type="checkbox" id="${id}" ${got[i] ? 'checked' : ''}><span>${li.innerHTML}</span></label>`;
      li.querySelector('input').onchange = e => { const s2 = load(); s2.path = s2.path || {}; const a = s2.path[n] || items.map(() => false); a[i] = e.target.checked; s2.path[n] = a; save(s2); msg(); };
    });
    const m = el('p', 'small'); ul.after(m);
    const msg = () => { const a = (load().path || {})[n] || []; m.textContent = a.length === items.length && a.every(Boolean) ? `Stage ${n} complete. It now shows as done on your pathway.` : 'Ticks are saved in this browser.'; };
    if (!s.path[n]) { s.path[n] = got; save(s); }
    msg();
  });
}

function dedent(s) { s = s.replace(/^\n+/, '').replace(/\s+$/, ''); const ls = s.split('\n'); const ind = Math.min(...ls.filter(l => l.trim()).map(l => l.match(/^ */)[0].length)); return ls.map(l => l.slice(isFinite(ind) ? ind : 0)).join('\n'); }
function excerpts() {
  document.querySelectorAll('.code-ex').forEach(w => {
    const ta = w.querySelector('textarea'); if (!ta) return;
    const start = +(w.dataset.start || 1), mark = (w.dataset.mark || '').split(',').map(Number);
    const head = w.dataset.file ? `<div class="w-h"><span class="file">${esc(w.dataset.file)}</span>${w.dataset.lines ? `<span class="kind">lines ${esc(w.dataset.lines)}</span>` : ''}</div>` : '';
    const cv = el('div', 'cv'); cv.innerHTML = dedent(ta.value).split('\n').map((l, i) => `<div class="ln${mark.includes(start + i) ? ' cur' : ''}"><span class="no">${start + i}</span><span class="tx">${hl(l) || ' '}</span></div>`).join('');
    ta.replaceWith(cv); if (head) w.insertAdjacentHTML('afterbegin', head);
  });
}

async function repoMaps() {
  for (const w of document.querySelectorAll('.rmap')) {
    const id = w.dataset.repo;
    try {
      const [tree, key] = await Promise.all(['tree', 'key'].map(k => fetch(`../data/repos/${id}.${k}.json`).then(r => r.json())));
      const T = new Map(key.targets.map(t => [t.path, t]));
      const inj = new Map((key.inject || []).map(x => [x.path, x.why]));
      const root = {kids: new Map()};
      const add = (p, injected) => { const parts = p.replace(/\/$/, '').split('/'); let nd = root;
        parts.forEach((part, i) => { const dir = i < parts.length - 1 || p.endsWith('/'); const path = parts.slice(0, i + 1).join('/') + (dir ? '/' : '');
          if (!nd.kids.has(part)) nd.kids.set(part, {name: part, path, dir, kids: new Map(), inj: injected && i === parts.length - 1 ? inj.get(p) : null}); nd = nd.kids.get(part); }); };
      tree.files.forEach(p => add(p)); inj.forEach((_, p) => add(p, true));
      const gov = p => { let b = null; T.forEach((t, tp) => { if ((tp === p || (tp.endsWith('/') && p.startsWith(tp))) && (!b || tp.length > b.path.length)) b = t; }); return b; };
      const cmp = (a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name);
      const rows = []; const walk = (nd, d) => [...nd.kids.values()].sort(cmp).forEach(c => { rows.push([c, d]); walk(c, d + 1); });
      walk(root, 0);
      const used = new Set(key.targets.map(t => t.zone));
      w.innerHTML = `<div class="rt" role="tree" aria-label="Files of ${esc(tree.repo)}">${rows.map(([c, d]) => { const g = gov(c.path); const t = T.get(c.path); const z = g ? ZONES[g.zone] : null;
        return `<div class="rr" role="treeitem" tabindex="0" data-p="${esc(c.path)}" style="--d:${d}${z ? `;--zc:${z[1]}` : ''}">${c.dir ? '▸' : '·'} ${esc(c.name)}${c.dir ? '/' : ''}${c.inj ? ' <span class="ij">(appears after install)</span>' : ''}${t ? `<span class="zt">${esc(ZONES[t.zone][0])}</span>` : ''}</div>`; }).join('')}</div>
        <div class="rn" aria-live="polite"><p class="small">Click any file or folder to read what it is.</p><div class="zlegend">${Object.entries(ZONES).filter(([k]) => used.has(k)).map(([, v]) => `<span style="--zc:${v[1]}">${esc(v[0])}</span>`).join('')}</div><p class="small">Frozen at version <a href="https://github.com/${esc(tree.repo)}/tree/${esc(tree.commit)}" target="_blank" rel="noopener">${esc(tree.commit.slice(0, 7))}</a> of ${esc(tree.repo)}.</p></div>`;
      const note = w.querySelector('.rn');
      w.addEventListener('click', e => { const r = e.target.closest('.rr'); if (!r) return; w.querySelectorAll('.rr').forEach(x => x.classList.toggle('sel', x === r));
        const p = r.dataset.p, t = T.get(p), g = gov(p), injWhy = inj.get(p);
        note.innerHTML = `<p><code>${esc(p)}</code></p>` + (t ? `<p><span class="zt" style="--zc:${ZONES[t.zone][1]}">${esc(ZONES[t.zone][0])}</span></p><p>${esc(t.why)}</p><p class="small"><b>How to spot it:</b> ${esc(t.clue)}</p>${injWhy ? `<p class="small">${esc(injWhy)}</p>` : ''}` : g ? `<p>Part of <code>${esc(g.path)}</code>, so it belongs to the <b>${esc(ZONES[g.zone][0])}</b> zone.</p><p class="small">${esc(g.why)}</p>` : '<p class="small">Documentation or licence file. Useful when it exists; often it does not.</p>'); });
      w.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('rr')) e.target.click(); });
    } catch (e) { w.innerHTML = '<p class="fb no">Could not load the repository map.</p>'; }
  }
}

function wherePick() {
  const set = v => { document.body.dataset.where = v; document.querySelectorAll('.where-pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
  document.querySelectorAll('.where-pick').forEach(w => {
    const b = el('div', 'wp-b', `<button type="button" data-v="mac">On my Mac<small>Install Docker Desktop and run everything locally</small></button><button type="button" data-v="cs">In GitHub Codespaces<small>Nothing to install: VS Code and Docker run in the cloud</small></button>`);
    b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const s = load(); s.where = t.dataset.v; save(s); set(t.dataset.v); });
    w.appendChild(b);
  });
  set(load().where || 'mac');
}

function init() {
  wherePick();
  const n = document.body.dataset.stage;
  if (n != null) { chrome(+n); checklists(+n); }
  copyButtons(); excerpts(); repoMaps();
}
window.FDEPATH = {STAGES, LEVEL, LC, BUILT, stageDone};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}
