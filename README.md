# Resuground — showcase site

The marketing and live-demo site for [Resuground](https://github.com/CyberXAndy/resuground), an LLM API that tailors resume bullets to a job description without inventing facts, plus an eval harness that detects hallucinated claims.

The name is **resume + grounding**. Grounding is the LLM-engineering term for keeping model output tied to source facts, which is exactly what the checker enforces: every claim in a rewrite has to be found in the original bullet.

The site is plain static HTML, CSS, and JavaScript (ES modules). There is no build step and no `package.json`; it deploys to Cloudflare Pages as-is.

## What is on the page

- **Hero** with an animated "bullet scanner" that flags invented facts one at a time and strikes them out, plus sticker art and a scrolling marquee.
- **How it works**: a bento grid covering `POST /v1/tailor`, `POST /v1/verify`, `resuground eval`, the seven claim types, and the on-device privacy note.
- **Live demo (Receipt Studio)**
  - The output stamps a verdict: *Grounded* (every claim is in the original), *Partly grounded* (some claims invented, at least half check out), or *Invented facts* (fewer than half check out). Below it, the "receipt" shows the original bullet with its evidence highlighted and lists every claim as on the receipt or not in the original.
  - *Instant mode*: a JavaScript port of the rule-based fact checker. It extracts numbers, percentages, money, dates, tools (from a tech-skill lexicon), job titles, and capitalized entities from a rewritten bullet, checks each against the original, highlights unsupported claims inline, and shows a grounding score. Works in every modern browser.
  - *AI mode*: runs a small open model in the browser with [WebLLM](https://github.com/mlc-ai/web-llm) over WebGPU (Qwen2.5 0.5B Instruct or Llama 3.2 1B Instruct), tailors the bullet to a pasted job description, then runs the checker on the output. It shows download progress, falls back to the `q4f32` model build on GPUs without 16-bit shader support, and explains politely when WebGPU is unavailable so visitors can switch back to Instant mode. Models are cached by the browser after the first download.
- **Eval results**: precision, recall, and F1 computed live in the browser by running the Instant checker over a bundled synthetic set of 30 labeled bullet pairs (`js/evalset.js`). The set deliberately includes cases the rule-based checker gets wrong, and the page lists them.
- **API snippet** with curl, Python, and JavaScript tabs and a copy button.

## Project structure

```
.
├── index.html          # Page markup, meta tags, Open Graph tags
├── styles.css          # All styles: design tokens, components, bento grids, motion, responsive rules
├── favicon.svg         # Grounded-resume mark: a checked page wired to a ground symbol (inlined in nav and footer too)
├── _headers            # Cloudflare Pages security headers
├── assets/
│   └── og-image.png    # 1200×630 social preview image
├── js/
│   ├── main.js         # Entry point: scroll reveals, nav, hero animation, evals, code tabs
│   ├── demo.js         # Live demo UI (Instant and AI modes, verdict stamp, receipts)
│   ├── ai.js           # WebLLM loading, WebGPU detection, tailoring and repair prompts
│   ├── checker.js      # Rule-based fact checker (claim extraction and verification)
│   ├── evaluate.js     # Claim-level precision / recall / F1 scoring
│   ├── evalset.js      # Synthetic labeled eval cases
│   └── examples.js     # Preloaded demo examples
└── scripts/
    └── check.mjs       # Optional local sanity check (Node 18+)
```

## Design

The look is "playful editorial pop-tech": a warm paper background with a dot grid and grain, ink-black type, 2px ink borders with hard offset shadows that press in on click, and accents in cobalt, acid lime, coral, butter yellow, and lavender. Type is Bricolage Grotesque (display), Plus Jakarta Sans (body), and JetBrains Mono (labels, scores, code), loaded from Google Fonts. All sticker art is inline SVG; including the logo mark; there are no image requests besides the favicon.

Motion (hero load, scroll reveals, the marquee, stamp and scanner effects) is turned off under `prefers-reduced-motion`. Layout breakpoints are 640px and 1024px, and the page is checked for horizontal overflow down to 320px wide.

## Run locally

Any static file server works. ES modules need to be served over HTTP, not opened from `file://`.

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

WebGPU is only available in secure contexts. `http://localhost` counts as secure, so AI mode works locally in a supported browser.

Optional sanity check (syntax-checks every JS file, runs the examples and the eval set):

```bash
node scripts/check.mjs
```

## Deploy to Cloudflare Pages

### Option A: Git integration

1. Push this directory to a GitHub or GitLab repository.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Use these build settings:
   - **Framework preset:** None
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/`
4. Click **Save and Deploy**.

### Option B: Direct upload with Wrangler

```bash
npx wrangler pages deploy . --project-name resuground
```

### After the first deploy

- Open Graph tags use the relative path `assets/og-image.png`. Some social platforms require an absolute URL, so once the site has its final domain, change `og:image` and `twitter:image` in `index.html` to the full URL (for example `https://resuground.pages.dev/assets/og-image.png`).
- To use a custom domain, add it under the Pages project's **Custom domains** tab.

## Security headers

`_headers` sets a Content Security Policy, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`. The policy is written so AI mode keeps working:

- `script-src` allows `https://esm.run` and `https://cdn.jsdelivr.net` (the WebLLM runtime) and `'wasm-unsafe-eval'` (its WebAssembly runtime).
- `connect-src` allows HTTPS so the model weights (Hugging Face) and model libraries (GitHub) can be downloaded.
- `style-src` and `font-src` allow `https://fonts.googleapis.com` and `https://fonts.gstatic.com` for the web fonts.
- `Cross-Origin-Embedder-Policy` is intentionally **not** set. `require-corp` would block those cross-origin downloads.

If you change where models or scripts are loaded from, update the policy to match.

## Privacy

Both demo modes run entirely in the visitor's browser. Text typed into the demo is never sent to a server. AI mode only downloads the runtime and model files.

## Credits

Built by Andy Behbood. The Resuground API and eval harness live at [github.com/CyberXAndy/resuground](https://github.com/CyberXAndy/resuground).
