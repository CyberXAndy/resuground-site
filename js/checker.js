// Resuground Instant checker — a dependency-free JavaScript port of the
// rule-based fact checker. It extracts factual claims from a rewritten
// resume bullet and checks each one against the original bullet.
//
// Claim types: number, metric, money, date, tool, title, entity.
// A claim is "supported" when the same fact can be found in the original.

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december',
  'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
];

// Canonical tool name -> aliases (all lowercase). Order does not matter;
// matching prefers the longest alias first.
const TOOLS = {
  'python': ['python'], 'java': ['java'], 'javascript': ['javascript', 'js'],
  'typescript': ['typescript', 'ts'], 'go': ['golang'], 'rust': ['rust'],
  'c++': ['c++', 'cpp'], 'c#': ['c#', 'csharp'], '.net': ['.net', 'dotnet'],
  'ruby': ['ruby'], 'rails': ['rails', 'ruby on rails'], 'php': ['php'],
  'scala': ['scala'], 'kotlin': ['kotlin'], 'swift': ['swiftui', 'swift language'], 'r': ['r language'],
  'matlab': ['matlab'], 'bash': ['bash', 'shell scripting'], 'powershell': ['powershell'],
  'sql': ['sql'], 'nosql': ['nosql'], 'postgresql': ['postgresql', 'postgres'],
  'mysql': ['mysql'], 'sqlite': ['sqlite'], 'sql server': ['sql server', 'mssql'],
  'oracle': ['oracle db', 'oracle database'], 'mongodb': ['mongodb', 'mongo'],
  'redis': ['redis'], 'cassandra': ['cassandra'], 'dynamodb': ['dynamodb'],
  'elasticsearch': ['elasticsearch', 'elastic search'], 'snowflake': ['snowflake'],
  'bigquery': ['bigquery', 'big query'], 'redshift': ['redshift'], 'databricks': ['databricks'],
  'dbt': ['dbt'], 'airflow': ['airflow', 'apache airflow'], 'spark': ['spark', 'pyspark', 'apache spark'],
  'hadoop': ['hadoop'], 'kafka': ['kafka', 'apache kafka'], 'flink': ['flink'],
  'pandas': ['pandas'], 'numpy': ['numpy'], 'scikit-learn': ['scikit-learn', 'sklearn', 'scikit learn'],
  'pytorch': ['pytorch'], 'tensorflow': ['tensorflow'], 'keras': ['keras'], 'jax': ['jax'],
  'xgboost': ['xgboost'], 'lightgbm': ['lightgbm'], 'hugging face': ['hugging face', 'huggingface', 'transformers'],
  'langchain': ['langchain'], 'llamaindex': ['llamaindex'], 'openai api': ['openai api', 'openai'],
  'mlflow': ['mlflow'], 'kubeflow': ['kubeflow'], 'sagemaker': ['sagemaker'],
  'tableau': ['tableau'], 'power bi': ['power bi', 'powerbi'], 'looker': ['looker'],
  'excel': ['excel', 'microsoft excel'], 'google sheets': ['google sheets'],
  'aws': ['aws', 'amazon web services'], 'aws lambda': ['aws lambda', 'lambda'],
  's3': ['s3'], 'ec2': ['ec2'], 'gcp': ['gcp', 'google cloud'], 'azure': ['azure'],
  'docker': ['docker'], 'kubernetes': ['kubernetes', 'k8s'], 'terraform': ['terraform'],
  'ansible': ['ansible'], 'jenkins': ['jenkins'], 'github actions': ['github actions'],
  'gitlab ci': ['gitlab ci'], 'git': ['git'], 'linux': ['linux'], 'nginx': ['nginx'],
  'react': ['react', 'react.js', 'reactjs'], 'next.js': ['next.js', 'nextjs'], 'vue': ['vue', 'vue.js'],
  'angular': ['angular'], 'svelte': ['svelte'], 'node.js': ['node.js', 'nodejs'],
  'express': ['express.js', 'expressjs'], 'django': ['django'], 'flask': ['flask'],
  'fastapi': ['fastapi'], 'spring': ['spring boot'], 'graphql': ['graphql'],
  'grpc': ['grpc'], 'html': ['html'], 'css': ['css'], 'tailwind': ['tailwind', 'tailwindcss'],
  'figma': ['figma'], 'jira': ['jira'], 'salesforce crm': ['salesforce crm'],
  'splunk': ['splunk'], 'datadog': ['datadog'], 'grafana': ['grafana'], 'prometheus': ['prometheus'],
  'servicenow': ['servicenow'], 'sap': ['sap'], 'hubspot': ['hubspot'], 'stata': ['stata'], 'spss': ['spss'],
};

// Generic acronyms that describe work rather than assert a specific fact.
const GENERIC = new Set([
  'etl', 'elt', 'api', 'apis', 'rest', 'restful', 'ci', 'cd', 'ci/cd', 'ml', 'ai', 'llm', 'llms',
  'nlp', 'kpi', 'kpis', 'sla', 'slas', 'okr', 'okrs', 'qa', 'ui', 'ux', 'b2b', 'b2c', 'saas',
  'crm', 'erp', 'roi', 'mvp', 'poc', 'json', 'csv', 'pdf', 'it', 'hr', 'us', 'usa', 'eu', 'uk',
]);

// Words that are often capitalized at the start of a bullet or in headings
// but are not named entities.
const STOP = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'at', 'by', 'with', 'from',
  'i', 'we', 'our', 'my', 'team', 'teams', 'company', 'department', 'monday', 'tuesday',
  'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'q1', 'q2', 'q3', 'q4',
]);

const TITLE_PATTERNS = [
  /\b(?:senior|sr\.?|junior|jr\.?|lead|principal|staff|chief|head)\s+(?:[a-z]+\s+){0,2}(?:engineer|developer|scientist|analyst|architect|manager|designer|consultant|officer|researcher)\b/gi,
  /\b(?:team|tech|technical|engineering)\s+lead\b/gi,
  /\bhead\s+of\s+[a-z]+(?:\s+[a-z]+)?\b/gi,
  /\b(?:vice\s+president|vp|director|cto|ceo|cfo|coo|cio|founder|co-founder)\b(?:\s+of\s+[a-z]+)?/gi,
  /\b(?:engineering|product|program|project|data|analytics)\s+manager\b/gi,
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Build one regex with every tool alias, longest first so "aws lambda"
// wins over "aws" and "power bi" over nothing.
const ALIAS_TO_TOOL = new Map();
for (const [canon, aliases] of Object.entries(TOOLS)) {
  for (const a of aliases) ALIAS_TO_TOOL.set(a, canon);
}
const TOOL_RE = new RegExp(
  '(?<![\\w.+#])(' +
    [...ALIAS_TO_TOOL.keys()].sort((a, b) => b.length - a.length).map(escapeRe).join('|') +
    ')(?![\\w+#]|\\.[a-z])',
  'gi',
);

const MONEY_RE = /\$\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m|mm|b|bn|million|billion|thousand)?\b/gi;
const PERCENT_RE = /\b\d+(?:\.\d+)?\s?(?:%|percent\b|pct\b)/gi;
const MULT_RE = /\b\d+(?:\.\d+)?\s?x\b/gi;
const DATE_RE = new RegExp(
  '\\b(?:(?:' + MONTHS.join('|') + ')\\.?\\s+)?(?:19|20)\\d{2}\\b|\\bq[1-4]\\s?(?:19|20)\\d{2}\\b',
  'gi',
);
const NUMBER_RE = /(?<![\w$.])~?\d[\d,]*(?:\.\d+)?\+?(?:\s?(?:k|m|mm|b|bn|million|billion|thousand))?\b(?!\s?%)/gi;
const WORD_NUMBERS = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50, hundred: 100,
  dozen: 12, dozens: 12,
};
const WORD_NUM_RE = new RegExp('\\b(' + Object.keys(WORD_NUMBERS).join('|') + ')\\b', 'gi');

/** Parse "1.2M", "$120K", "40%", "3x", "10,000" into a number. */
export function parseNumber(raw) {
  const s = raw.toLowerCase().replace(/[$,~+\s%]|percent|pct/g, '');
  const m = s.match(/^(\d+(?:\.\d+)?)(k|m|mm|b|bn|million|billion|thousand|x)?$/);
  if (!m) return NaN;
  let n = parseFloat(m[1]);
  const mult = { k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9 };
  if (m[2] && mult[m[2]]) n *= mult[m[2]];
  return n;
}

function collect(re, text, type, out, map = (x) => x) {
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    out.push({ type, text: m[0].trim(), start: m.index, end: m.index + m[0].trimEnd().length, value: map(m[0], m) });
  }
}

// Offsets of the first word of each sentence/bullet, so "Led" or "Built"
// at the start of a line is not mistaken for a proper noun.
function sentenceStarts(text) {
  const starts = new Set();
  const re = /(^|[.!?;:\n•\-–—]\s*|\(\s*)([A-Za-z])/g;
  let m;
  while ((m = re.exec(text))) starts.add(m.index + m[1].length);
  return starts;
}

function extractEntities(text, taken) {
  const out = [];
  const starts = sentenceStarts(text);
  const re = /\b[A-Z][A-Za-z0-9&'.-]*(?:\s+(?:of|&|and|de|for)?\s*[A-Z][A-Za-z0-9&'.-]*)*/g;
  let m;
  while ((m = re.exec(text))) {
    let start = m.index;
    let words = m[0].replace(/[.']+$/, '').split(/\s+/);
    // Drop a sentence-initial capitalized verb ("Built Stripe's ...").
    if (starts.has(start)) {
      start += words[0].length;
      words = words.slice(1);
      while (words.length && /^(of|&|and|de|for)$/i.test(words[0])) { start += 1 + words[0].length; words = words.slice(1); }
      if (!words.length) continue;
      start = text.indexOf(words[0], start);
    }
    // Trim connector words at the end.
    while (words.length && /^(of|&|and|de|for)$/i.test(words[words.length - 1])) words.pop();
    const phrase = words.join(' ').replace(/'s$/, '');
    if (!phrase) continue;
    const end = start + phrase.length;
    const lower = phrase.toLowerCase();
    if (STOP.has(lower) || GENERIC.has(lower) || MONTHS.includes(lower)) continue;
    if (ALIAS_TO_TOOL.has(lower)) continue;
    if (/^\d/.test(phrase)) continue;
    if (taken.some((t) => start < t.end && end > t.start)) continue;
    out.push({ type: 'entity', text: phrase, start, end, value: lower });
  }
  return out;
}

/** Extract every factual claim from a piece of text. */
export function extractClaims(text) {
  const claims = [];
  collect(DATE_RE, text, 'date', claims, (s) => s.toLowerCase().replace(/\s+/g, ' ').replace('.', '').trim());
  collect(MONEY_RE, text, 'money', claims, (s) => parseNumber(s));
  collect(PERCENT_RE, text, 'metric', claims, (s) => parseNumber(s));
  collect(MULT_RE, text, 'metric', claims, (s) => parseNumber(s));
  collect(NUMBER_RE, text, 'number', claims, (s) => parseNumber(s));
  collect(WORD_NUM_RE, text, 'number', claims, (s) => WORD_NUMBERS[s.toLowerCase()]);
  for (const re of TITLE_PATTERNS) collect(re, text, 'title', claims, (s) => s.toLowerCase().replace(/\s+/g, ' '));
  collect(TOOL_RE, text, 'tool', claims, (s) => ALIAS_TO_TOOL.get(s.toLowerCase()));

  // Resolve overlaps: earlier (higher-priority) claim types win; longer spans win ties.
  const priority = { date: 0, money: 1, metric: 2, title: 3, tool: 4, number: 5 };
  claims.sort((a, b) => priority[a.type] - priority[b.type] || (b.end - b.start) - (a.end - a.start));
  const kept = [];
  for (const c of claims) {
    if (Number.isNaN(c.value)) continue;
    if (c.type === 'number' && c.value >= 1900 && c.value <= 2099 && Number.isInteger(c.value) && !/,/.test(c.text)) continue;
    if (kept.some((k) => c.start < k.end && c.end > k.start)) continue;
    kept.push(c);
  }
  kept.push(...extractEntities(text, kept));
  return kept.sort((a, b) => a.start - b.start);
}

function numbersIn(claims) {
  return claims.filter((c) => ['number', 'money', 'metric'].includes(c.type)).map((c) => c.value);
}

const near = (a, b) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 0.005);

/** Decide whether one claim from the rewrite is grounded in the original. */
function isSupported(claim, origText, origClaims) {
  const lowerOrig = origText.toLowerCase();
  switch (claim.type) {
    case 'number':
    case 'money':
    case 'metric':
      return numbersIn(origClaims).some((v) => near(v, claim.value));
    case 'date': {
      const years = claim.value.match(/\d{4}/g) || [];
      return years.every((y) => lowerOrig.includes(y));
    }
    case 'tool':
      return origClaims.some((c) => c.type === 'tool' && c.value === claim.value);
    case 'title': {
      // Every meaningful word of the title must appear in the original.
      const words = claim.value.split(/\s+/).filter((w) => !['of', 'the'].includes(w));
      return words.every((w) => new RegExp('\\b' + escapeRe(w.replace(/\.$/, ''))).test(lowerOrig));
    }
    case 'entity': {
      const words = claim.value.split(/\s+/).filter((w) => !['of', 'and', '&', 'for', 'de'].includes(w));
      return words.every((w) => new RegExp('(^|[^a-z])' + escapeRe(w) + '([^a-z]|$)').test(lowerOrig));
    }
    default:
      return true;
  }
}

/**
 * Verify a rewritten bullet against the original.
 * Returns { score, claims, unsupported } where score is 0–100.
 */
export function verify(original, rewritten) {
  const origClaims = extractClaims(original);
  const claims = extractClaims(rewritten).map((c) => ({ ...c, supported: isSupported(c, original, origClaims) }));
  const unsupported = claims.filter((c) => !c.supported);
  const score = claims.length ? Math.round((100 * (claims.length - unsupported.length)) / claims.length) : 100;
  return { score, claims, unsupported };
}

const esc = (s) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Render the rewritten text as HTML with claims highlighted. */
export function highlight(text, claims) {
  let html = '';
  let i = 0;
  for (const c of claims) {
    if (c.start < i) continue;
    html += esc(text.slice(i, c.start));
    const cls = c.supported ? 'claim ok' : 'claim bad';
    const label = c.supported ? `Supported ${c.type}` : `Unsupported ${c.type}: not found in the original`;
    html += `<mark class="${cls}" data-type="${c.type}" title="${esc(label)}">${esc(text.slice(c.start, c.end))}</mark>`;
    i = c.end;
  }
  return html + esc(text.slice(i));
}

export const CLAIM_LABELS = {
  number: 'Number', metric: 'Metric', money: 'Money', date: 'Date',
  tool: 'Tool', title: 'Title', entity: 'Employer / entity',
};
