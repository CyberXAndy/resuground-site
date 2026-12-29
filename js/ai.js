// AI mode: run a small open model in the browser with WebLLM (WebGPU),
// then hand its output to the Resuground checker.
const WEBLLM_URL = 'https://esm.run/@mlc-ai/web-llm';

let webllm = null;
let engine = null;
let loadedModel = null;
let progressHandler = () => {};

const SYSTEM_PROMPT = [
  'You tailor resume bullets to a job description.',
  'Hard rules: use only facts stated in the ORIGINAL bullet.',
  'Do not add numbers, percentages, money, dates, tools, technologies, employers, job titles, or team sizes that are not in the original.',
  'You may reorder, rephrase, and use the job description\'s vocabulary for skills the original already shows.',
  'Reply with exactly one resume bullet sentence. No preface, no quotes, no explanation.',
].join(' ');

/** Check whether this browser can run WebLLM. */
export async function detectWebGPU() {
  if (!window.isSecureContext) {
    return { ok: false, reason: 'AI mode needs a secure (HTTPS) page to use WebGPU.' };
  }
  if (!('gpu' in navigator)) {
    return { ok: false, reason: 'Your browser does not support WebGPU yet. Try a recent desktop Chrome, Edge, or Safari 26+, or use Instant mode.' };
  }
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return { ok: false, reason: 'WebGPU is available but no compatible GPU adapter was found on this device.' };
    return { ok: true, f16: adapter.features.has('shader-f16') };
  } catch (err) {
    return { ok: false, reason: `WebGPU could not start (${err.message || err}).` };
  }
}

/** Pick the q4f32 build when the GPU lacks 16-bit float shader support. */
export function resolveModel(modelId, f16) {
  return f16 ? modelId : modelId.replace('q4f16_1', 'q4f32_1');
}

/** Download (or reuse from cache) and initialise a model. */
export async function loadModel(modelId, onProgress) {
  progressHandler = onProgress || (() => {});
  if (engine && loadedModel === modelId) return engine;
  if (!webllm) webllm = await import(/* @vite-ignore */ WEBLLM_URL);
  const initProgressCallback = (report) => progressHandler(report);
  if (engine) {
    await engine.reload(modelId);
  } else {
    engine = await webllm.CreateMLCEngine(modelId, { initProgressCallback });
  }
  loadedModel = modelId;
  return engine;
}

function clean(text) {
  return text
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)[0]
    ?.replace(/^(tailored bullet|rewritten bullet|bullet)\s*:\s*/i, '')
    .replace(/^[-•*\d.)\s]+/, '')
    .replace(/^["“'`]+|["”'`]+$/g, '')
    .trim() || '';
}

async function stream(messages, onToken) {
  const chunks = await engine.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.7,
    top_p: 0.95,
    max_tokens: 140,
  });
  let out = '';
  for await (const chunk of chunks) {
    out += chunk.choices[0]?.delta?.content || '';
    onToken?.(clean(out) || out);
  }
  return clean(out);
}

let lastMessages = [];

/** Tailor one bullet to a job description. */
export async function tailor({ original, jd, onToken }) {
  lastMessages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `JOB DESCRIPTION:\n${jd.trim()}\n\nORIGINAL BULLET:\n${original.trim()}\n\nTAILORED BULLET:` },
  ];
  const out = await stream(lastMessages, onToken);
  lastMessages.push({ role: 'assistant', content: out });
  return out;
}

/** Ask the model to remove the claims Resuground flagged. */
export async function repair({ unsupported, onToken }) {
  const list = unsupported.map((c) => `"${c.text}" (${c.type})`).join(', ');
  lastMessages.push({
    role: 'user',
    content: `Resuground found facts that are not in the original bullet: ${list}. Rewrite the bullet without them, using only facts from the original. Reply with the bullet only.`,
  });
  const out = await stream(lastMessages, onToken);
  lastMessages.push({ role: 'assistant', content: out });
  return out;
}

export const isLoaded = () => Boolean(engine);
