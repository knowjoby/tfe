/* FDE Foundations Lab engine: real Python in the browser (Pyodide) + reusable lab widgets.
   Widgets are declared in HTML with classes: w-read, w-run, w-step, w-predict, w-bug, w-quiz, w-lens, w-ai, w-explain, w-done.
   See AUTHORING.md for the markup of each. */
(() => {
const PYO = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

const GROUPS = [
  {name: 'Reading code', c: '#00805f'},
  {name: 'Objects and organisation', c: '#ff6f59'},
  {name: 'The backend as a service', c: '#2f6fdf'},
  {name: 'Data', c: '#c48a00'},
  {name: "The frontend's side", c: '#8a5cd6'},
  {name: 'FDE essentials', c: '#0a8a8a'}
];
const LABS = [
  ['Code is a text file', 0], ['Running code, line by line', 0], ['Values and variables', 0], ['Types: why "100" is not 100', 0],
  ['Reading your first error', 0], ['Decisions: a fraud rule', 0], ['Lists and loops: screen a batch', 0], ['Dictionaries and nested JSON', 0],
  ['Functions: the fee machine', 0], ['The call stack', 0],
  ['Classes and objects', 1], ['Methods change state', 1], ['Files, modules, imports', 1], ['Packages and dependencies', 1],
  ['A server is a program that waits', 2], ['Anatomy of an HTTP request', 2], ['Routes: URL to function', 2], ['Status codes and API keys', 2],
  ['The four layers', 2], ['Validation and type hints', 2],
  ['Tables are rows of objects', 3], ['Reading data with SQL', 3], ['Writing data and the ORM', 3], ['Full trace: route to table', 3],
  ['The PayOps dashboard', 4], ['fetch and the Network tab', 4],
  ['Config, .env and secrets', 5], ['Reading logs', 5], ['Mapping a customer CSV', 5], ['Git and reading an AI diff', 5], ['Map an unfamiliar repo', 5]
].map(([t, g], i) => ({id: 'l1-' + String(i + 1).padStart(2, '0'), n: i + 1, t, g}));
const BUILT = 10;

/* ---------- storage ---------- */
const KEY = 'fde-lab-v1';
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {labs: {}, notes: {}}; } catch (e) { return {labs: {}, notes: {}}; } }
function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function codeOf(w) { const t = w.querySelector(':scope > textarea:not(.fix)'); return t ? dedent(t.value) : ''; }
function dedent(s) {
  s = s.replace(/^\n+/, '').replace(/\s+$/, '');
  const ls = s.split('\n'); const ind = Math.min(...ls.filter(l => l.trim()).map(l => l.match(/^ */)[0].length));
  return ls.map(l => l.slice(isFinite(ind) ? ind : 0)).join('\n');
}
const nl = s => String(s).replace(/\\n/g, '\n');
const split = (s) => s ? s.split('|').map(x => nl(x.trim())) : [];

/* ---------- syntax highlight ---------- */
const KW = new Set('def class return if elif else for in while import from as with try except finally raise None True False and or not is pass break continue lambda async await yield global function const let var new this public private static void int double float boolean String null true false extends implements interface throws throw catch package record System'.split(' '));
const BI = new Set('print len str int float list dict range type isinstance round sum min max sorted enumerate zip open input abs bool set tuple super self console'.split(' '));
const TOK = /(#.*$|\/\/.*$)|(f?"(?:[^"\\\n]|\\.)*"|f?'(?:[^'\\\n]|\\.)*'|`[^`]*`)|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)/gm;
function hl(src) {
  let out = '', last = 0;
  for (const m of src.matchAll(TOK)) {
    out += esc(src.slice(last, m.index));
    let c = '';
    if (m[1]) c = 't-com'; else if (m[2]) c = 't-str'; else if (m[3]) c = 't-num';
    else if (KW.has(m[4])) c = 't-kw'; else if (BI.has(m[4])) c = 't-bi';
    else if (src[m.index + m[0].length] === '(') c = 't-fn';
    out += c ? `<span class="${c}">${esc(m[0])}</span>` : esc(m[0]);
    last = m.index + m[0].length;
  }
  return out + esc(src.slice(last));
}
function codeView(src, opts = {}) {
  const v = el('div', 'cv' + (opts.click ? ' click' : ''));
  v.innerHTML = src.split('\n').map((l, i) => `<div class="ln" data-n="${i + 1}"><span class="no">${i + 1}</span><span class="tx">${hl(l) || ' '}</span></div>`).join('');
  return v;
}
function header(file, kind) {
  return el('div', 'w-h', `<span class="file">${esc(file || 'payops/fees.py')}</span><span class="kind">${esc(kind || '')}</span><span class="sp"></span>`);
}

/* ---------- Python (Pyodide) ---------- */
const HARNESS = String.raw`
import sys, io, traceback, json, types
def _safe(v):
    if isinstance(v, types.FunctionType): return 'function ' + v.__name__ + '()'
    if isinstance(v, type): return 'class ' + v.__name__
    try: r = repr(v)
    except Exception: r = '<?>'
    if len(r) > 90: r = r[:87] + '...'
    return r
def _show(k, v):
    return not k.startswith('__') and not isinstance(v, types.ModuleType) and not (isinstance(v, types.BuiltinFunctionType))
def _vars(d):
    return [[k, _safe(v), type(v).__name__] for k, v in d.items() if _show(k, v)]
def _run(code, trace=False, fname='fees.py', max_steps=500):
    out = io.StringIO()
    steps = []
    g = {'__name__': '__main__'}
    def snap(frame, event, ret=None):
        frames = []
        f = frame
        while f is not None and f.f_code.co_filename == '<lab>':
            frames.append({'fn': f.f_code.co_name, 'line': f.f_lineno, 'vars': _vars(f.f_locals)})
            f = f.f_back
        frames.reverse()
        s = {'line': frame.f_lineno, 'event': event, 'frames': frames, 'out': out.getvalue()}
        if event == 'return': s['ret'] = _safe(ret)
        steps.append(s)
    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<lab>': return None
        if len(steps) >= max_steps:
            sys.settrace(None)
            raise RuntimeError('Stopped after %d steps. Is there a loop that never ends?' % max_steps)
        if event == 'line' or (event == 'return' and frame.f_code.co_name != '<module>'):
            snap(frame, event, arg)
        return tracer
    err = None
    old = sys.stdout
    sys.stdout = out
    try:
        c = compile(code, '<lab>', 'exec')
        if trace: sys.settrace(tracer)
        exec(c, g)
    except BaseException as e:
        sys.settrace(None)
        tb = [fr for fr in traceback.extract_tb(e.__traceback__) if fr.filename == '<lab>']
        src = code.split('\n')
        st = [{'line': fr.lineno, 'fn': fr.name, 'text': src[fr.lineno - 1].strip() if 0 < fr.lineno <= len(src) else ''} for fr in tb]
        only = ''.join(traceback.format_exception_only(type(e), e)).replace('"<lab>"', '"' + fname + '"').strip()
        if isinstance(e, SyntaxError):
            line = e.lineno
            full = only
        else:
            line = st[-1]['line'] if st else None
            full = 'Traceback (most recent call last):\n' + ''.join('  File "%s", line %d, in %s\n    %s\n' % (fname, f['line'], f['fn'], f['text']) for f in st) + only
        err = {'type': type(e).__name__, 'msg': str(e), 'line': line, 'stack': st, 'traceback': full}
    finally:
        sys.settrace(None)
        sys.stdout = old
    return json.dumps({'out': out.getvalue(), 'err': err, 'steps': steps, 'globals': _vars(g)})
`;
let py = null, pyLoading = null;
const pill = el('div', 'pystat'); pill.hidden = true; pill.setAttribute('role', 'status');
function pyStatus(t) { pill.textContent = t; pill.hidden = !t; }
function addScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.appendChild(s); }); }
function loadPy() {
  if (py) return Promise.resolve(py);
  if (!pyLoading) pyLoading = (async () => {
    pyStatus('Starting Python in your browser…');
    await addScript(PYO + 'pyodide.js');
    const p = await window.loadPyodide({indexURL: PYO});
    p.runPython(HARNESS);
    py = p; pyStatus('Python ready'); setTimeout(() => pyStatus(''), 1800);
    return p;
  })().catch(e => { pyLoading = null; pyStatus('Python could not start. Check your connection and reload.'); throw e; });
  return pyLoading;
}
async function runPy(code, trace = false, file = 'fees.py') {
  const p = await loadPy();
  const fn = p.globals.get('_run');
  const r = JSON.parse(fn(code, trace, file.split('/').pop()));
  fn.destroy && fn.destroy();
  return r;
}

/* ---------- error decoder ---------- */
const ERR = {
  NameError: 'Python met a name it has never seen. Usually a typo, or a variable used before it was created.',
  TypeError: 'An action was used on the wrong kind of value, like adding text to a number, or calling a function with the wrong inputs.',
  KeyError: 'You asked a dictionary for a key it does not have. Check the spelling, and whether the data really contains that field.',
  IndexError: 'You asked a list for a position that does not exist. Lists start at 0, so a list of 3 items has positions 0, 1 and 2.',
  AttributeError: 'You asked an object for something it does not have, like payment.amout instead of payment.amount. Very often the value is None.',
  ValueError: 'The kind of value was right but the content was not, like int("12.50") or int("abc").',
  ZeroDivisionError: 'Something was divided by zero.',
  SyntaxError: 'Python could not even read the file: a missing bracket, quote or colon. Nothing ran at all.',
  IndentationError: 'The spaces at the start of a line are wrong. In Python, indentation decides which lines belong to which block.',
  ModuleNotFoundError: 'An import asked for a package that is not installed, or a file name that does not exist.',
  RecursionError: 'A function kept calling itself and never stopped.',
  RuntimeError: 'Something went wrong while running. Read the message.',
  UnboundLocalError: 'A variable was used inside a function before it was given a value there.'
};
function errBox(err) {
  const b = el('div', 'errbox');
  b.innerHTML = `<div class="et">${esc(err.type)}${err.line ? ` on line ${err.line}` : ''}</div>` +
    `<pre>${esc(err.traceback)}</pre>` +
    `<p class="say"><b>What it means:</b> ${esc(ERR[err.type] || 'Read the last line of the report: it names the problem.')}</p>` +
    (err.type !== 'SyntaxError' && err.stack && err.stack.length ? `<p class="say small">Read the report from the bottom up: the last line says what went wrong, the line above it says where.</p>` : '');
  return b;
}
function consoleBox() { const c = el('div', 'con'); c.innerHTML = '<div class="lab">Output</div><div class="none">Nothing yet. Press Run.</div>'; return c; }
function showResult(con, r) {
  con.innerHTML = '<div class="lab">Output</div>';
  if (r.out) con.appendChild(el('pre', null, esc(r.out.replace(/\n$/, ''))));
  else if (!r.err) con.appendChild(el('div', 'none', 'The program ran but printed nothing.'));
  if (r.err) con.appendChild(errBox(r.err));
}
const actual = r => r.err ? r.err.type : r.out.trim();

/* ---------- editor ---------- */
function editor(src) {
  const w = el('div', 'ed'), g = el('div', 'ed-g'), ta = el('textarea', 'ed-t');
  ta.value = src; ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off'); ta.setAttribute('aria-label', 'Code editor');
  const fit = () => { const n = ta.value.split('\n').length; g.textContent = Array.from({length: n}, (_, i) => i + 1).join('\n'); ta.style.height = (n * 22 + 22) + 'px'; };
  ta.addEventListener('input', fit);
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); fit(); }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); w.dispatchEvent(new CustomEvent('run')); }
  });
  w.append(g, ta); fit();
  w.get = () => ta.value; w.set = v => { ta.value = v; fit(); };
  return w;
}
async function busy(btn, f) {
  const opt = btn.classList.contains('opt'), t = btn.textContent;
  btn.disabled = true; if (!opt) btn.textContent = py ? 'Running…' : 'Starting Python…'; else if (!py) pyStatus('Starting Python in your browser…');
  try { await f(); } catch (e) { console.error(e); if (opt) btn.disabled = false; } finally { if (!opt) { btn.disabled = false; btn.textContent = t; } }
}

/* ---------- widgets ---------- */
function wRun(w) {
  const src = codeOf(w), file = w.dataset.file || 'payops/fees.py';
  const box = el('div', 'w'); box.appendChild(header(file, 'edit and run'));
  const ed = editor(src), con = consoleBox();
  const ctl = el('div', 'ctl');
  const run = el('button', 'btn go', 'Run'), reset = el('button', 'btn', 'Reset code');
  ctl.append(run, reset, el('span', 'small', 'Tip: Ctrl or Cmd + Enter runs it'));
  const go = () => busy(run, async () => showResult(con, await runPy(ed.get(), false, file)));
  run.onclick = go; ed.addEventListener('run', go);
  reset.onclick = () => { ed.set(src); con.innerHTML = '<div class="lab">Output</div><div class="none">Code reset. Press Run.</div>'; };
  box.append(ed, ctl, con); w.replaceChildren(box);
}

function wStep(w) {
  let src = codeOf(w); const file = w.dataset.file || 'payops/fees.py';
  const box = el('div', 'w'); box.appendChild(header(file, 'step through'));
  const grid = el('div', 'stp'), left = el('div'), mem = el('div', 'mem');
  grid.append(left, mem);
  const say = el('div', 'say-step'), con = consoleBox();
  const ctl = el('div', 'ctl');
  const b = {reset: el('button', 'btn', 'Start over'), back: el('button', 'btn', '◀ Back'), next: el('button', 'btn go', 'Next line ▶'), end: el('button', 'btn', 'Run to end'), edit: el('button', 'btn', 'Edit code')};
  const range = el('input'); range.type = 'range'; range.min = 0; range.value = 0; range.setAttribute('aria-label', 'Step');
  const pos = el('span', 'pos');
  ctl.append(b.reset, b.back, b.next, b.end, range, pos, b.edit);
  box.append(grid, say, ctl, con); w.replaceChildren(box);
  let steps = [], i = 0, cv, ed = null;
  const draw = () => {
    const s = steps[i]; range.max = steps.length - 1; range.value = i;
    pos.textContent = `step ${i + 1} of ${steps.length}`;
    cv.querySelectorAll('.ln').forEach(l => l.classList.remove('cur', 'bad'));
    if (s.line && !s.done) { const l = cv.querySelector(`.ln[data-n="${s.line}"]`); if (l) { l.classList.add(s.error ? 'bad' : 'cur'); } }
    const prev = i > 0 ? steps[i - 1] : null;
    const pv = {}; if (prev) prev.frames.forEach((f, k) => f.vars.forEach(v => pv[k + ':' + v[0]] = v[1]));
    mem.innerHTML = '<h4>Memory: what Python knows right now</h4>' + (s.frames.length ? s.frames.map((f, k) => {
      const top = k === s.frames.length - 1;
      const rows = f.vars.map(v => `<tr class="${prev && pv[k + ':' + v[0]] !== v[1] ? 'chg' : ''}"><td>${esc(v[0])}</td><td>${esc(v[1])}</td><td class="ty">${esc(v[2])}</td></tr>`).join('');
      return `<div class="frame${top && s.frames.length > 1 ? ' top-f' : ''}"><div class="fh">${f.fn === '<module>' ? 'main program' : esc(f.fn) + '()'}</div>${rows ? `<table class="vars">${rows}</table>` : '<div class="empty">no variables yet</div>'}${top && s.event === 'return' ? `<div class="ret">returns ${esc(s.ret)}</div>` : ''}</div>`;
    }).reverse().join('') : '<div class="empty">Empty. Nothing has run yet.</div>') + (s.frames.length > 1 ? '<p class="small">The top box is the function running now. The ones below are waiting for it to finish.</p>' : '');
    say.innerHTML = s.done ? '<b>Finished.</b> The program reached the end.' : s.error ? `<b>Stopped with an error on line ${s.line}.</b> Nothing after it runs.` : s.event === 'return' ? `<b>${esc(s.frames[s.frames.length - 1].fn)}()</b> is finished and hands back <code>${esc(s.ret)}</code>.` : `Highlighted: <b>line ${s.line}</b> is about to run.`;
    con.innerHTML = '<div class="lab">Output so far</div>' + (s.out ? `<pre>${esc(s.out.replace(/\n$/, ''))}</pre>` : '<div class="none">Nothing printed yet.</div>');
    if (s.error) con.appendChild(errBox(s.error));
    b.back.disabled = i === 0; b.next.disabled = b.end.disabled = i >= steps.length - 1;
  };
  const build = async () => {
    left.replaceChildren(cv = codeView(src));
    say.textContent = 'Preparing…';
    await busy(b.next, async () => {
      const r = await runPy(src, true, file);
      steps = [{line: null, frames: [], out: ''}].concat(r.steps);
      if (r.err) steps.push({line: r.err.line, error: r.err, frames: steps[steps.length - 1].frames, out: r.out});
      else steps.push({line: null, done: true, frames: [{fn: '<module>', vars: r.globals}], out: r.out});
      i = 0; draw();
      say.innerHTML = 'Press <b>Next line</b> to run the program one line at a time.';
    });
  };
  b.next.onclick = () => { if (i < steps.length - 1) { i++; draw(); } };
  b.back.onclick = () => { if (i > 0) { i--; draw(); } };
  b.end.onclick = () => { i = steps.length - 1; draw(); };
  b.reset.onclick = () => { i = 0; draw(); };
  range.oninput = () => { i = +range.value; draw(); };
  b.edit.onclick = () => {
    if (!ed) { ed = editor(src); left.replaceChildren(ed); b.edit.textContent = 'Apply and step'; [b.next, b.back, b.end, b.reset].forEach(x => x.disabled = true); }
    else { src = ed.get(); ed = null; b.edit.textContent = 'Edit code'; build(); }
  };
  box.addEventListener('keydown', e => { if (ed) return; if (e.key === 'ArrowRight') b.next.click(); if (e.key === 'ArrowLeft') b.back.click(); });
  build();
}

function wPredict(w) {
  const src = codeOf(w), file = w.dataset.file || 'payops/fees.py';
  const q = w.querySelector('.q'), ex = w.querySelector('.explain');
  const opts = split(w.dataset.options);
  const box = el('div', 'w'); box.appendChild(header(file, 'predict, then run'));
  box.appendChild(codeView(src));
  const body = el('div', 'w-b');
  body.appendChild(el('p', 'q', q ? q.innerHTML : 'What will this print?'));
  const grid = el('div', 'opts');
  const btns = opts.map(o => { const bt = el('button', 'opt', `<pre>${esc(o)}</pre>`); grid.appendChild(bt); return bt; });
  body.appendChild(grid);
  const fb = el('div'); body.appendChild(fb);
  const con = consoleBox(); con.hidden = true;
  box.append(body, con); w.replaceChildren(box);
  btns.forEach((bt, k) => bt.onclick = () => busy(bt, async () => {
    const r = await runPy(src, false, file); const a = actual(r);
    const right = opts.findIndex(o => o.trim() === a);
    btns.forEach((x, j) => { x.disabled = true; if (j === right) x.classList.add('right'); });
    if (k !== right) bt.classList.add('wrong');
    con.hidden = false; showResult(con, r);
    fb.className = 'fb ' + (k === right ? 'ok' : 'no');
    fb.innerHTML = (k === right ? '<b>Right.</b> ' : `<b>Not quite.</b> ${right < 0 ? 'It printed something else, shown below.' : 'The real result is highlighted.'} `) + (ex ? ex.innerHTML : '');
    const again = el('button', 'btn', 'Play with this code'); again.style.marginTop = '10px';
    again.onclick = () => { const d = el('div'); d.appendChild(el('textarea', null, esc(src))); d.dataset.file = file; box.after(d); wRun(d); again.remove(); };
    fb.appendChild(el('div')).appendChild(again);
  }));
}

function wBug(w) {
  const src = codeOf(w), file = w.dataset.file || 'payops/fees.py';
  const fixT = w.querySelector('textarea.fix'); const fix = fixT ? dedent(fixT.value) : null;
  const q = w.querySelector('.q'); const hints = split(w.dataset.hints);
  const bad = +w.dataset.line, expect = nl(w.dataset.expect || '').trim();
  const box = el('div', 'w'); box.appendChild(header(file, 'spot the bug'));
  const body = el('div', 'w-b');
  const pills = el('div', 'steps-b', '<span class="pill on">1 Run it</span><span class="pill">2 Find the line</span><span class="pill">3 Fix it</span>');
  body.append(pills, el('p', 'q', q ? q.innerHTML : 'Something is wrong. Run it, find the faulty line, then fix it.'));
  const cv = codeView(src, {click: true});
  const area = el('div'); area.appendChild(cv);
  const ctl = el('div', 'ctl'); const run = el('button', 'btn go', 'Run it'), hint = el('button', 'btn', 'Give me a hint');
  ctl.append(run, hint); const fb = el('div', 'w-b'); fb.hidden = true;
  const hl_ = el('ol', 'hints'); let nh = 0, stage = 1, ed = null;
  const con = consoleBox();
  box.append(body, area, ctl, con, fb); w.replaceChildren(box);
  const setPill = n => pills.querySelectorAll('.pill').forEach((p, k) => p.className = 'pill' + (k + 1 < n ? ' done' : k + 1 === n ? ' on' : ''));
  const say = (cls, h) => { fb.hidden = false; fb.innerHTML = `<div class="fb ${cls}">${h}</div>`; };
  run.onclick = () => busy(run, async () => {
    const code = ed ? ed.get() : src; const r = await runPy(code, false, file); showResult(con, r);
    if (stage === 1) { stage = 2; setPill(2); say('', 'Now <b>click the line</b> you think is wrong.'); run.textContent = 'Run it again'; }
    else if (stage === 3) {
      if (!r.err && r.out.trim() === expect) { setPill(4); say('ok', '<b>Fixed.</b> The output is now correct. That is the whole debugging loop: run, read, locate, fix, check.'); }
      else say('no', r.err ? 'Still an error. Read the report above, from the bottom up.' : 'It runs, but the output is not what we expect yet:<pre class="mono">' + esc(expect) + '</pre>');
    }
  });
  cv.addEventListener('click', e => {
    const ln = e.target.closest('.ln'); if (!ln || stage !== 2) return;
    cv.querySelectorAll('.ln').forEach(l => l.classList.remove('sel', 'bad'));
    if (+ln.dataset.n === bad) {
      ln.classList.add('bad'); stage = 3; setPill(3);
      say('ok', `<b>Yes, line ${bad}.</b> Now fix it in the editor below and press <b>Check my fix</b>.`);
      ed = editor(src); area.appendChild(ed); run.textContent = 'Check my fix'; ed.addEventListener('run', () => run.click());
    } else { ln.classList.add('sel'); say('no', `Not line ${ln.dataset.n}. The error report shows where the program stopped, but the real cause can be earlier, in a line that fed it a wrong value. Ask for a hint if you are stuck.`); }
  });
  hint.onclick = () => {
    if (nh < hints.length) { if (!nh) fb.after(hl_); hl_.appendChild(el('li', null, hints[nh++])); hint.textContent = nh < hints.length ? 'Another hint' : fix ? 'Show the answer' : 'No more hints'; }
    else if (fix) { const v = codeView(fix); v.querySelectorAll('.ln').forEach(l => { if (+l.dataset.n === bad) l.classList.add('good'); }); hl_.after(el('div', 'w-b', '<b>One correct fix:</b>'), v); hint.disabled = true; }
  };
}

function wQuiz(w) {
  const opts = split(w.dataset.options), why = split(w.dataset.why), ok = +w.dataset.correct;
  const box = el('div', 'w'); const body = el('div', 'w-b');
  body.appendChild(el('p', 'q', w.innerHTML));
  const grid = el('div', 'opts'); const fb = el('div');
  opts.forEach((o, k) => { const bt = el('button', 'opt', esc(o)); grid.appendChild(bt);
    bt.onclick = () => { grid.querySelectorAll('.opt').forEach((x, j) => { x.classList.remove('wrong'); if (j === ok && k === ok) x.classList.add('right'); }); if (k !== ok) bt.classList.add('wrong'); else grid.querySelectorAll('.opt').forEach(x => x.disabled = true);
      fb.className = 'fb ' + (k === ok ? 'ok' : 'no'); fb.innerHTML = (k === ok ? '<b>Right.</b> ' : '<b>Not quite.</b> ') + esc(why[k] || ''); };
  });
  body.append(grid, fb); box.appendChild(body); w.replaceChildren(box);
}

function wRead(w) {
  const src = codeOf(w), file = w.dataset.file || 'payops/fees.py';
  const js = w.querySelector('script'); const notes = js ? JSON.parse(js.textContent) : {};
  const box = el('div', 'w'); const h = header(file, 'click a line to read it aloud');
  const all = el('button', 'btn', 'Show every line'); h.appendChild(all); box.appendChild(h);
  const cv = codeView(src, {click: true}); const note = el('div', 'note', 'Click any line of code above.');
  box.append(cv, note); w.replaceChildren(box);
  const show = n => { cv.querySelectorAll('.ln').forEach(l => l.classList.toggle('sel', +l.dataset.n === n)); note.innerHTML = `<b>Line ${n}</b>&nbsp; ${notes[n] || 'An empty line. Python ignores it; it is there to make the file easier for people to read.'}`; };
  cv.addEventListener('click', e => { const ln = e.target.closest('.ln'); if (ln) show(+ln.dataset.n); });
  let open = false;
  all.onclick = () => { open = !open; all.textContent = open ? 'Hide notes' : 'Show every line';
    cv.querySelectorAll('.ln').forEach(l => { const x = l.querySelector('.inl'); if (x) x.remove(); if (open && notes[l.dataset.n]) { const tx = l.querySelector('.tx'); tx.appendChild(el('span', 'inl', notes[l.dataset.n])); } });
    cv.querySelectorAll('.ln').forEach(l => l.style.flexWrap = open ? 'wrap' : ''); };
}

function wLens(w) {
  const panes = [...w.querySelectorAll('pre[data-lang]')].map(p => ({lang: p.dataset.lang, src: dedent(p.textContent)}));
  const leg = w.querySelector('ul.legend');
  const render = src => src.split(/(⟦\d\|[^⟧]*⟧)/).map(part => { const m = part.match(/^⟦(\d)\|([^⟧]*)⟧$/); return m ? `<mark class="k k${m[1]}" data-k="${m[1]}">${hl(m[2])}</mark>` : hl(part); }).join('');
  const box = el('div', 'w'); const h = el('div', 'w-h'); const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist');
  h.append(tabs, el('span', 'sp')); const side = el('button', 'btn', 'Side by side'); h.appendChild(side);
  const g = el('div', 'lens-g');
  const els = panes.map((p, k) => {
    const d = el('div', 'lens-p'); d.appendChild(el('div', 'lt', esc(p.lang)));
    const cv = el('div', 'cv'); cv.innerHTML = render(p.src).split('\n').map((l, i) => `<div class="ln"><span class="no">${i + 1}</span><span class="tx">${l || ' '}</span></div>`).join('');
    d.appendChild(cv); g.appendChild(d);
    const t = el('button', 'tab', esc(p.lang)); t.setAttribute('role', 'tab'); tabs.appendChild(t); t.onclick = () => pick(k);
    return d;
  });
  let sideOn = false, cur = 0;
  const pick = k => { cur = k; els.forEach((d, j) => d.hidden = !sideOn && j !== k); tabs.querySelectorAll('.tab').forEach((t, j) => t.setAttribute('aria-selected', String(!sideOn && j === k))); };
  side.onclick = () => { sideOn = !sideOn; g.classList.toggle('side', sideOn); side.textContent = sideOn ? 'One at a time' : 'Side by side'; pick(cur); };
  box.append(h, g);
  if (leg) { leg.querySelectorAll('li').forEach(li => { li.classList.add('k' + li.dataset.k); li.tabIndex = 0; }); box.appendChild(leg); }
  w.replaceChildren(box); pick(0);
  const on = k => box.querySelectorAll('[data-k]').forEach(m => m.classList.toggle('on', m.dataset.k === k));
  box.addEventListener('mouseover', e => { const m = e.target.closest('[data-k]'); on(m ? m.dataset.k : null); });
  box.addEventListener('focusin', e => { const m = e.target.closest('[data-k]'); on(m ? m.dataset.k : null); });
  box.addEventListener('mouseleave', () => on(null));
}

function wAi(w) {
  const p = w.querySelector('.prompt'), checks = w.querySelector('ul');
  const box = el('div', 'ai');
  box.innerHTML = `<h3>Try it with your AI coding tool</h3><p class="small">Paste this into Copilot, Droid or Claude Code with the file open.</p><pre>${p ? esc(p.textContent.trim()) : ''}</pre>`;
  const cp = el('button', 'btn', 'Copy prompt');
  cp.onclick = async () => { try { await navigator.clipboard.writeText(p.textContent.trim()); cp.textContent = 'Copied'; } catch (e) { cp.textContent = 'Select the text and copy it'; } setTimeout(() => cp.textContent = 'Copy prompt', 2000); };
  box.appendChild(cp);
  if (checks) { box.appendChild(el('p', null, '<b>Then check the answer:</b>')); box.appendChild(checks); }
  w.replaceChildren(box);
}

function wExplain(w, lab) {
  const s = load(); const n = s.notes[lab] || {};
  w.innerHTML = `<div class="ex"><div><label for="ex-eng">To an engineer <span class="hint">precise, uses the real terms</span></label><textarea id="ex-eng">${esc(n.eng || '')}</textarea></div><div><label for="ex-cus">To a customer ops lead <span class="hint">no jargon, why it matters to them</span></label><textarea id="ex-cus">${esc(n.cus || '')}</textarea></div></div><p class="small">Saved in this browser as you type.</p>`;
  w.querySelectorAll('textarea').forEach(t => t.addEventListener('input', () => { const s2 = load(); s2.notes[lab] = {eng: w.querySelector('#ex-eng').value, cus: w.querySelector('#ex-cus').value}; save(s2); }));
}

function wDone(w, lab) {
  const s = load(); const cur = (s.labs[lab] || {}).c;
  const opts = [['got', 'I could explain this'], ['shaky', 'Shaky, come back later'], ['lost', 'Lost, I need help']];
  const row = el('div', 'done'); const msg = el('p', 'small');
  opts.forEach(([k, t]) => { const b = el('button', 'btn', t); b.setAttribute('aria-pressed', String(cur === k)); row.appendChild(b);
    b.onclick = () => { const s2 = load(); s2.labs[lab] = {c: k, d: today()}; save(s2); row.querySelectorAll('.btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      msg.textContent = k === 'got' ? 'Marked as understood on your map.' : k === 'shaky' ? 'Marked shaky. It shows in coral on your map so you can return.' : 'Marked. Bring your questions to your mentor chat: paste the code and what confused you.'; }; });
  w.replaceChildren(row, msg);
}

/* ---------- page chrome ---------- */
function chrome(lab) {
  const L = LABS.find(x => x.id === lab); if (!L) return;
  const top = document.querySelector('.top');
  if (top) top.prepend(el('div', 'bar', `<a href="../index.html">FDE Foundations Lab</a><span class="where">Level 1, lab ${L.n} of ${LABS.length}: ${esc(GROUPS[L.g].name)}</span>`));
  const prev = LABS[L.n - 2], next = LABS[L.n];
  const link = (x, dir) => x ? (x.n <= BUILT ? `<a href="${x.id}.html">${dir === 'p' ? '◀ ' : ''}Lab ${x.n}: ${esc(x.t)}${dir === 'n' ? ' ▶' : ''}</a>` : `<span>Lab ${x.n}: ${esc(x.t)} (coming soon)</span>`) : '<span></span>';
  const f = el('footer', 'foot', `<div class="in">${link(prev, 'p')}<a href="../index.html">Map</a>${link(next, 'n')}</div>`);
  document.body.appendChild(f);
}

const W = {'w-run': wRun, 'w-step': wStep, 'w-predict': wPredict, 'w-bug': wBug, 'w-quiz': wQuiz, 'w-read': wRead, 'w-lens': wLens, 'w-ai': wAi, 'w-explain': wExplain, 'w-done': wDone};
function init() {
  document.body.appendChild(pill);
  const lab = document.body.dataset.lab;
  if (lab) chrome(lab);
  let needPy = false;
  for (const [cls, f] of Object.entries(W)) document.querySelectorAll('.' + cls).forEach(w => {
    if (['w-run', 'w-step', 'w-predict', 'w-bug'].includes(cls)) needPy = true;
    try { f(w, lab); } catch (e) { console.error(cls, e); w.replaceChildren(el('p', 'fb no', 'This exercise failed to load.')); }
  });
  if (needPy) loadPy().catch(() => {});
}
window.FDE = {LABS, GROUPS, BUILT, load, save, esc, hl, runPy};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
