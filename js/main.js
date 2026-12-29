import { initDemo } from './demo.js';
import { runEval } from './evaluate.js';
import { EVAL_SET } from './evalset.js';
import { CLAIM_LABELS } from './checker.js';

document.documentElement.classList.remove('no-js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Reveal on scroll ---------- */
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const siblings = [...e.target.parentElement.children].filter((c) => c.classList.contains('reveal'));
        e.target.style.transitionDelay = `${Math.min(siblings.indexOf(e.target), 4) * 80}ms`;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  els.forEach((el) => io.observe(el));
}

/* ---------- Floating nav: deepen its shadow once the page scrolls ---------- */
function initNav() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ---------- Hero animation ---------- */
function initHero() {
  const fabs = [...document.querySelectorAll('#hero-line .fab')];
  const score = document.getElementById('hero-score');
  const fixed = document.getElementById('hero-fixed');
  if (!fabs.length) return;
  if (reduceMotion) {
    fabs.forEach((f) => f.classList.add('flag', 'strike'));
    fixed.classList.add('show');
    score.textContent = 'grounding 100%';
    score.classList.add('good');
    return;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const loop = async () => {
    for (;;) {
      fabs.forEach((f) => f.classList.remove('flag', 'strike', 'tip'));
      fixed.classList.remove('show');
      score.textContent = 'grounding 20%';
      score.classList.remove('good');
      await wait(1400);
      for (const f of fabs) {
        // one label at a time so tooltips never stack on top of each other
        fabs.forEach((x) => x.classList.remove('tip'));
        f.classList.add('flag', 'tip');
        await wait(900);
      }
      await wait(400);
      fabs.forEach((x) => x.classList.remove('tip'));
      for (const f of fabs) { f.classList.add('strike'); await wait(220); }
      await wait(500);
      fixed.classList.add('show');
      score.textContent = 'grounding 100%';
      score.classList.add('good');
      await wait(4200);
    }
  };
  loop();
}

/* ---------- Eval results (computed live) ---------- */
const pct = (x) => `${(x * 100).toFixed(1)}%`;

function initEvals() {
  const r = runEval(EVAL_SET);
  document.getElementById('eval-n').textContent = r.cases;

  const metricEls = document.querySelectorAll('[data-metric]');
  const animateNumbers = () => {
    metricEls.forEach((el) => {
      const target = r[el.dataset.metric];
      if (reduceMotion) { el.textContent = pct(target); return; }
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1200);
        el.textContent = pct(target * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  const order = ['number', 'metric', 'money', 'date', 'tool', 'title', 'entity'];
  const bars = document.getElementById('eval-bars');
  bars.innerHTML = order
    .filter((t) => r.types[t] && r.types[t].tp + r.types[t].fn > 0)
    .map((t) => {
      const v = r.types[t].recall;
      return `<li><span>${CLAIM_LABELS[t]}</span><span class="bar"><i data-w="${(v * 100).toFixed(1)}"></i></span><span class="v">${Math.round(v * 100)}%</span></li>`;
    })
    .join('');

  const rows = order
    .filter((t) => r.types[t])
    .map((t) => {
      const s = r.types[t];
      return `  ${t.padEnd(8)} ${String(s.tp).padStart(3)} ${String(s.fp).padStart(3)} ${String(s.fn).padStart(3)}   ${s.precision.toFixed(2)}  ${s.recall.toFixed(2)}  ${s.f1.toFixed(2)}`;
    })
    .join('\n');
  document.getElementById('eval-term').innerHTML =
    `<code><span class="t-dim">$</span> resuground eval --set demo-synthetic\n` +
    `<span class="t-dim">loaded ${r.cases} cases · detector=rules</span>\n\n` +
    `<span class="t-hi">  type      TP  FP  FN   prec  rec   f1</span>\n${rows}\n` +
    `<span class="t-dim">  ─────────────────────────────────────</span>\n` +
    `  <span class="t-v">overall</span>  ${String(r.tp).padStart(3)} ${String(r.fp).padStart(3)} ${String(r.fn).padStart(3)}   ${r.precision.toFixed(2)}  ${r.recall.toFixed(2)}  ${r.f1.toFixed(2)}\n\n` +
    `  clean rewrites passed      <span class="t-ok">${pct(r.cleanPassRate)}</span>\n` +
    `  fabricated rewrites caught <span class="t-ok">${pct(r.fabricatedCatchRate)}</span></code>`;

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const misses = r.details.filter((d) => {
    const gold = d.fabricated.map((f) => f[0]).sort().join('|');
    return gold !== [...d.flagged].sort().join('|');
  });
  document.getElementById('eval-misses').innerHTML = misses
    .map((d) => {
      const gold = d.fabricated.map((f) => f[0]);
      const missed = gold.filter((g) => !d.flagged.some((f) => f.toLowerCase().includes(g.toLowerCase()) || g.toLowerCase().includes(f.toLowerCase())));
      const extra = d.flagged.filter((f) => !gold.some((g) => f.toLowerCase().includes(g.toLowerCase()) || g.toLowerCase().includes(f.toLowerCase())));
      const parts = [];
      if (missed.length) parts.push(`missed <b>${esc(missed.join(', '))}</b>`);
      if (extra.length) parts.push(`over-flagged <b>${esc(extra.join(', '))}</b>`);
      return `<li>“${esc(d.rewritten)}” — ${parts.join('; ')}</li>`;
    })
    .join('') + '<li>These are the cases an LLM-based verifier is meant to cover: paraphrased quantities (“doubling”, “millions”), lowercase names, and legitimate capitalized terms.</li>';

  const section = document.getElementById('evals');
  const fire = () => {
    animateNumbers();
    bars.querySelectorAll('i').forEach((i) => { i.style.width = `${i.dataset.w}%`; });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { fire(); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(section);
  } else fire();
}

/* ---------- API code tabs ---------- */
const SNIPPETS = {
  curl: `<span class="tok-c"># Tailor bullets to a job description</span>
curl -X POST http://localhost:8000/v1/tailor \\
  -H <span class="tok-s">"Content-Type: application/json"</span> \\
  -d <span class="tok-s">'{
    "bullets": ["Built dashboards in Tableau for the sales team using SQL."],
    "job_description": "Data Analyst: Tableau, SQL, partner with Sales."
  }'</span>

<span class="tok-c"># Verify a rewrite against its source</span>
curl -X POST http://localhost:8000/v1/verify \\
  -H <span class="tok-s">"Content-Type: application/json"</span> \\
  -d <span class="tok-s">'{
    "original": "Built dashboards in Tableau for the sales team using SQL.",
    "rewritten": "Built Tableau and Power BI dashboards, boosting sales 32%."
  }'</span>

curl http://localhost:8000/health`,
  python: `<span class="tok-k">import</span> requests

BASE = <span class="tok-s">"http://localhost:8000"</span>
original = <span class="tok-s">"Built dashboards in Tableau for the sales team using SQL."</span>

tailored = requests.<span class="tok-f">post</span>(<span class="tok-s">f"{BASE}/v1/tailor"</span>, json={
    <span class="tok-s">"bullets"</span>: [original],
    <span class="tok-s">"job_description"</span>: <span class="tok-s">"Data Analyst: Tableau, SQL, partner with Sales."</span>,
}).<span class="tok-f">json</span>()
<span class="tok-f">print</span>(tailored)

check = requests.<span class="tok-f">post</span>(<span class="tok-s">f"{BASE}/v1/verify"</span>, json={
    <span class="tok-s">"original"</span>: original,
    <span class="tok-s">"rewritten"</span>: <span class="tok-s">"Built Tableau and Power BI dashboards, boosting sales 32%."</span>,
}).<span class="tok-f">json</span>()
<span class="tok-f">print</span>(check)`,
  js: `<span class="tok-k">const</span> BASE = <span class="tok-s">"http://localhost:8000"</span>;
<span class="tok-k">const</span> original = <span class="tok-s">"Built dashboards in Tableau for the sales team using SQL."</span>;

<span class="tok-k">const</span> post = (path, body) =>
  <span class="tok-f">fetch</span>(BASE + path, {
    method: <span class="tok-s">"POST"</span>,
    headers: { <span class="tok-s">"Content-Type"</span>: <span class="tok-s">"application/json"</span> },
    body: JSON.<span class="tok-f">stringify</span>(body),
  }).<span class="tok-f">then</span>((r) => r.<span class="tok-f">json</span>());

<span class="tok-k">const</span> tailored = <span class="tok-k">await</span> <span class="tok-f">post</span>(<span class="tok-s">"/v1/tailor"</span>, {
  bullets: [original],
  job_description: <span class="tok-s">"Data Analyst: Tableau, SQL, partner with Sales."</span>,
});

<span class="tok-k">const</span> check = <span class="tok-k">await</span> <span class="tok-f">post</span>(<span class="tok-s">"/v1/verify"</span>, {
  original,
  rewritten: <span class="tok-s">"Built Tableau and Power BI dashboards, boosting sales 32%."</span>,
});
console.<span class="tok-f">log</span>(tailored, check);`,
};

function initCode() {
  const block = document.getElementById('code-block');
  const panel = document.getElementById('code-panel');
  const tabs = [...document.querySelectorAll('.code-tabs [data-lang]')];
  const copyBtn = document.getElementById('copy-btn');
  const show = (lang) => {
    block.innerHTML = SNIPPETS[lang];
    tabs.forEach((t) => {
      const on = t.dataset.lang === lang;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) panel.setAttribute('aria-labelledby', t.id);
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.dataset.lang));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      show(next.dataset.lang);
    });
  });
  copyBtn.addEventListener('click', async () => {
    const text = block.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copyBtn.textContent = 'Copied ✓';
    copyBtn.classList.add('done');
    setTimeout(() => { copyBtn.textContent = 'Copy'; copyBtn.classList.remove('done'); }, 1800);
  });
  show('curl');
}

initReveal();
initNav();
initHero();
initDemo();
initEvals();
initCode();
