import { verify, highlight, extractClaims, CLAIM_LABELS } from './checker.js';
import { EXAMPLES } from './examples.js';

const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 50;

let mode = 'instant';
let busy = false;
let ai = null; // lazily imported ./ai.js
let gpu = null; // cached WebGPU detection result
let instantText = ''; // Instant-mode rewrite, kept while AI mode is open

const VERDICTS = {
  idle: 'Awaiting input',
  grounded: 'Grounded',
  partial: 'Partly grounded',
  invented: 'Invented facts',
};

/** Big verdict stamp. Re-plays the stamp animation only when the verdict changes. */
function setStamp(kind) {
  const stamp = $('verdict-stamp');
  if (!stamp) return;
  stamp.textContent = VERDICTS[kind];
  if (stamp.dataset.verdict === kind) return;
  stamp.dataset.verdict = kind;
  stamp.classList.remove('stamped');
  if (kind !== 'idle') {
    void stamp.offsetWidth; // restart the CSS animation
    stamp.classList.add('stamped');
  }
}

/** Receipts: the original bullet with the evidence it actually contains highlighted. */
function setReceipt(original, claims, unsupported) {
  const src = $('receipt-source');
  const total = $('receipt-total');
  if (src) {
    const evidence = original.trim() ? extractClaims(original).map((c) => ({ ...c, supported: true })) : [];
    src.innerHTML = original.trim() ? highlight(original, evidence) : '';
  }
  if (total) {
    total.innerHTML = claims && claims.length
      ? `<span>Total grounded</span><span>${claims.length - unsupported.length} / ${claims.length}</span>`
      : '';
  }
}

const output = () => document.querySelector('.demo-output');

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function render() {
  const original = $('in-original').value;
  const rewritten = $('in-rewritten').value;
  const gaugeFg = $('gauge-fg');
  const verdict = $('verdict');
  output()?.classList.remove('is-checking');

  if (!rewritten.trim()) {
    $('gauge-value').textContent = '—';
    gaugeFg.style.strokeDashoffset = CIRC;
    verdict.textContent = mode === 'ai' ? 'Run “Tailor with AI” to generate a rewrite.' : 'Paste a rewritten bullet to check it.';
    verdict.className = 'verdict';
    $('rendered').innerHTML = '';
    $('claims').innerHTML = '';
    setStamp('idle');
    setReceipt(original, null, []);
    return null;
  }

  const result = verify(original, rewritten);
  const { score, claims, unsupported } = result;
  $('gauge-value').textContent = `${score}%`;
  gaugeFg.style.strokeDashoffset = CIRC * (1 - score / 100);
  gaugeFg.classList.toggle('low', score < 60);
  gaugeFg.classList.toggle('mid', score >= 60 && score < 100);

  if (!claims.length) {
    verdict.textContent = 'No factual claims found. Nothing to verify.';
    verdict.className = 'verdict ok';
    setStamp('grounded');
  } else if (unsupported.length) {
    verdict.textContent = `${unsupported.length} invented ${unsupported.length === 1 ? 'fact' : 'facts'} caught out of ${claims.length} claims`;
    const partial = score >= 50;
    verdict.className = partial ? 'verdict mid' : 'verdict bad';
    setStamp(partial ? 'partial' : 'invented');
  } else {
    verdict.textContent = `All ${claims.length} claims are grounded in the original ✓`;
    verdict.className = 'verdict ok';
    setStamp('grounded');
  }
  setReceipt(original, claims, unsupported);

  $('rendered').innerHTML = highlight(rewritten, claims);
  const sorted = [...claims].sort((a, b) => Number(a.supported) - Number(b.supported));
  $('claims').innerHTML = sorted
    .map((c) => `<li class="${c.supported ? 'ok' : 'bad'}"><span class="tag">${CLAIM_LABELS[c.type]}</span><span class="txt">${esc(c.text)}</span><span class="st">${c.supported ? '✓ on the receipt' : '✗ not in original'}</span></li>`)
    .join('');
  return result;
}

let t = 0;
const scheduleRender = () => {
  output()?.classList.add('is-checking');
  clearTimeout(t);
  t = setTimeout(render, 120);
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Manual "Check the receipts" button: same checker, with a short scan beat. */
const checkNow = () => {
  output()?.classList.add('is-checking');
  clearTimeout(t);
  t = setTimeout(render, reduceMotion ? 0 : 450);
};

function loadExample(ex, chips) {
  $('in-original').value = ex.original;
  $('in-jd').value = ex.jd;
  $('in-rewritten').value = mode === 'ai' ? '' : ex.rewritten;
  instantText = ex.rewritten;
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === ex.id)));
  hideNotice();
  render();
}

function notice(html, kind = 'warn') {
  const n = $('ai-notice');
  n.innerHTML = html;
  n.className = kind === 'info' ? 'notice info' : 'notice';
  n.hidden = false;
}
function hideNotice() { $('ai-notice').hidden = true; }

function setMode(next, chips) {
  if (next === mode) return;
  if (next === 'ai') instantText = $('in-rewritten').value;
  mode = next;
  document.querySelectorAll('.seg [data-mode]').forEach((b) => {
    const on = b.dataset.mode === next;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  $('demo-panel').setAttribute('aria-labelledby', next === 'ai' ? 'tab-ai' : 'tab-instant');
  document.querySelector('.ai-only').hidden = next !== 'ai';
  $('rewrite-label').innerHTML = next === 'ai'
    ? 'AI rewrite <em>audited by Resuground</em>'
    : 'Rewritten bullet <em>edit me</em>';
  if (next === 'ai') {
    $('in-rewritten').value = '';
    hideNotice();
    checkGPU();
  } else {
    const active = chips.find((c) => c.getAttribute('aria-pressed') === 'true');
    const ex = EXAMPLES.find((e) => e.id === active?.dataset.id);
    $('in-rewritten').value = instantText || ex?.rewritten || '';
  }
  render();
}

async function checkGPU() {
  if (!ai) ai = await import('./ai.js');
  if (!gpu) gpu = await ai.detectWebGPU();
  if (!gpu.ok) {
    notice(`<strong>AI mode isn’t available on this device.</strong> ${esc(gpu.reason)} Instant mode works everywhere. <button class="chip" type="button" id="back-instant">Switch to Instant mode</button>`);
    $('btn-tailor').disabled = true;
    $('back-instant')?.addEventListener('click', () => document.getElementById('tab-instant').click());
  } else if (!ai.isLoaded()) {
    $('btn-tailor').disabled = false;
    notice('Runs fully on your device. The first run downloads the model once (about 0.3–0.9 GB) and caches it for next time.', 'info');
  }
  return gpu;
}

function setProgress(fraction, text) {
  $('ai-progress').hidden = false;
  $('ai-progress-fill').style.width = `${Math.round(Math.max(0, Math.min(1, fraction)) * 100)}%`;
  $('ai-progress-text').textContent = text;
}

async function runTailor() {
  if (busy) return;
  const original = $('in-original').value.trim();
  const jd = $('in-jd').value.trim();
  if (!original || !jd) {
    notice('Add an original bullet and a job description first.');
    return;
  }
  const g = await checkGPU();
  if (!g.ok) return;

  busy = true;
  const btn = $('btn-tailor');
  btn.disabled = true;
  hideNotice();
  try {
    const modelId = ai.resolveModel($('model-select').value, g.f16);
    btn.textContent = 'Loading model…';
    setProgress(0, 'Fetching WebLLM runtime…');
    await ai.loadModel(modelId, (r) => setProgress(r.progress ?? 0, r.text || 'Loading…'));
    setProgress(1, `Model ready: ${modelId}`);

    btn.textContent = 'Tailoring…';
    $('in-rewritten').value = '';
    const out = await ai.tailor({ original, jd, onToken: (s) => { $('in-rewritten').value = s; } });
    $('in-rewritten').value = out;
    const result = render();
    if (result && result.unsupported.length) {
      notice(`Resuground caught the model inventing ${result.unsupported.length} ${result.unsupported.length === 1 ? 'fact' : 'facts'}. <button class="chip" type="button" id="btn-repair">Ask the model to remove ${result.unsupported.length === 1 ? 'it' : 'them'}</button>`);
      $('btn-repair').addEventListener('click', () => runRepair(result.unsupported));
    } else if (result) {
      notice('Clean rewrite: every claim traces back to the original bullet.', 'info');
    }
  } catch (err) {
    console.error(err);
    notice(`The model couldn’t run here (${esc(err.message || String(err))}). Low-memory GPUs sometimes fail on the larger model — try Qwen2.5 0.5B, or use Instant mode.`);
    $('ai-progress').hidden = true;
  } finally {
    busy = false;
    btn.disabled = false;
    btn.textContent = 'Tailor with AI';
  }
}

async function runRepair(unsupported) {
  if (busy) return;
  busy = true;
  $('btn-tailor').disabled = true;
  hideNotice();
  try {
    const out = await ai.repair({ unsupported, onToken: (s) => { $('in-rewritten').value = s; } });
    $('in-rewritten').value = out;
    const result = render();
    if (result && result.unsupported.length) {
      notice(`Still ${result.unsupported.length} unsupported ${result.unsupported.length === 1 ? 'claim' : 'claims'} — small models struggle with this, which is exactly why you verify every output.`);
    } else {
      notice('Repaired: every remaining claim is grounded in the original.', 'info');
    }
  } catch (err) {
    notice(`Repair failed (${esc(err.message || String(err))}).`);
  } finally {
    busy = false;
    $('btn-tailor').disabled = false;
  }
}

export function initDemo() {
  const wrap = $('example-chips');
  wrap.innerHTML = EXAMPLES.map((e) => `<button class="chip" type="button" data-id="${e.id}" aria-pressed="false">${esc(e.label)}</button>`).join('');
  const chips = [...wrap.querySelectorAll('.chip')];
  chips.forEach((c) => c.addEventListener('click', () => loadExample(EXAMPLES.find((e) => e.id === c.dataset.id), chips)));

  const tabs = [...document.querySelectorAll('.seg [data-mode]')];
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => setMode(b.dataset.mode, chips));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + 1) % tabs.length];
      next.focus();
      next.click();
    });
  });
  $('tab-ai').tabIndex = -1;

  $('in-original').addEventListener('input', scheduleRender);
  $('in-rewritten').addEventListener('input', scheduleRender);
  $('btn-tailor').addEventListener('click', runTailor);
  $('btn-check')?.addEventListener('click', checkNow);

  loadExample(EXAMPLES[0], chips);
}
