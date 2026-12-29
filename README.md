<div align="center">

<img src="docs/assets/banner.png" alt="Resuground: tailor every bullet, invent nothing" width="100%">

# Resuground Website and Live Demo

**See an AI tailor a resume bullet, and watch every invented fact get caught, right in your browser.**

[![Live site](https://img.shields.io/badge/live-resuground.pages.dev-c6f432?logo=cloudflare&logoColor=black)](https://resuground.pages.dev)
[![Release](https://img.shields.io/github/v/release/CyberXAndy/resuground-site?color=2b59ff)](https://github.com/CyberXAndy/resuground-site/releases)
![No build step](https://img.shields.io/badge/build-none%20needed-black)
![Runs on WebGPU](https://img.shields.io/badge/AI-WebLLM%20%2B%20WebGPU-8a6cff)
![Privacy](https://img.shields.io/badge/privacy-100%25%20in--browser-ff5a36)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[**Open the live demo**](https://resuground.pages.dev) · [How to use it](#-how-to-use-the-demo) · [Run it yourself](#-run-it-yourself) · [The Resuground API](https://github.com/CyberXAndy/resuground)

<br>

<img src="docs/assets/hero.png" alt="Resuground homepage" width="92%">

</div>

---

## ✨ What is this?

This is the website for **[Resuground](https://github.com/CyberXAndy/resuground)**, an open-source tool that lets AI improve your resume without letting it make things up.

The site has a **live demo you can use right now, for free, with no sign-up**. Paste a resume bullet and a rewritten version, and it shows you exactly which facts are real and which were invented. You can even have a small AI model rewrite the bullet for you, running entirely on your own computer.

> 🔒 **Your text never leaves your device.** There's no server behind the demo. Everything runs inside your web browser.

## 🧭 How to use the demo

1. Go to **[resuground.pages.dev](https://resuground.pages.dev)** and click **Try the live demo**.
2. Pick a sample (like *Inflated metrics*), or paste your own **original bullet** and a **rewritten bullet**.
3. Press **Check the receipts**.
4. Read the verdict:

| Verdict | What it means |
|---|---|
| 🟢 **Grounded** | Every fact in the rewrite is in your original. Safe to use. |
| 🟡 **Partly grounded** | Some facts were invented, but at least half check out. |
| 🔴 **Invented facts** | Most of the facts came from nowhere. Don't use it. |

Each invented fact is crossed out in red, and the "receipt" lists every claim as *on the receipt* or *not in original*.

<p align="center">
  <img src="docs/assets/demo.png" alt="Receipt Studio flagging invented facts" width="90%">
</p>

### Want the AI to write the rewrite?

Switch to **✦ AI mode**, paste a job description, and press **Tailor with AI**. Your browser downloads a small open AI model once (roughly 300 MB to 1 GB depending on the model, then cached), writes a tailored bullet, and fact-checks it automatically.

> AI mode needs a browser with WebGPU, such as a recent Chrome or Edge on desktop. If yours doesn't support it, the page tells you, and Instant mode still works everywhere.

## 🧩 What's on the page

| Section | What you'll find |
|---|---|
| **Hero** | An animated "bullet scanner" that strikes out invented facts one by one. |
| **How it works** | The three Resuground features: Tailor, Verify and Evaluate, and the 7 types of facts it checks. |
| **Receipt Studio** | The live demo, in Instant mode (instant rule-based check) and AI mode (an in-browser AI model). |
| **Eval results** | Precision, recall and F1 calculated live in your browser on 30 labeled examples, including the cases the checker gets wrong. |
| **API** | Copy-paste code for calling the Resuground API with curl, Python or JavaScript. |

<p align="center">
  <img src="docs/assets/how.png" alt="How it works section" width="48%">
  &nbsp;
  <img src="docs/assets/evals.png" alt="Eval results section" width="48%">
</p>

## 💻 Run it yourself

The site is plain HTML, CSS and JavaScript, with nothing to install or build. You only need a way to serve files locally:

```bash
git clone https://github.com/CyberXAndy/resuground-site.git
cd resuground-site
python3 -m http.server 8080
```

Then open **http://localhost:8080**. (Opening `index.html` directly by double-clicking won't work, because browsers block JavaScript modules from `file://` pages.)

---

## 🛠 Developer guide

### Project structure

```
.
├── docs/assets/        # README screenshots and banner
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

### Design

The look is "playful editorial pop-tech": a warm paper background with a dot grid and grain, ink-black type, 2px ink borders with hard offset shadows that press in on click, and accents in cobalt, acid lime, coral, butter yellow, and lavender. Type is Bricolage Grotesque (display), Plus Jakarta Sans (body), and JetBrains Mono (labels, scores, code), loaded from Google Fonts. All sticker art is inline SVG; including the logo mark; there are no image requests besides the favicon.

Motion (hero load, scroll reveals, the marquee, stamp and scanner effects) is turned off under `prefers-reduced-motion`. Layout breakpoints are 640px and 1024px, and the page is checked for horizontal overflow down to 320px wide.

### Run locally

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

### Deploy to Cloudflare Pages

#### Option A: Git integration

1. Push this directory to a GitHub or GitLab repository.
2. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Use these build settings:
   - **Framework preset:** None
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/`
4. Click **Save and Deploy**.

#### Option B: Direct upload with Wrangler

```bash
npx wrangler pages deploy . --project-name resuground
```

#### After the first deploy

- Open Graph tags use the relative path `assets/og-image.png`. Some social platforms require an absolute URL, so once the site has its final domain, change `og:image` and `twitter:image` in `index.html` to the full URL (for example `https://resuground.pages.dev/assets/og-image.png`).
- To use a custom domain, add it under the Pages project's **Custom domains** tab.

### Security headers

`_headers` sets a Content Security Policy, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`. The policy is written so AI mode keeps working:

- `script-src` allows `https://esm.run` and `https://cdn.jsdelivr.net` (the WebLLM runtime) and `'wasm-unsafe-eval'` (its WebAssembly runtime).
- `connect-src` allows HTTPS so the model weights (Hugging Face) and model libraries (GitHub) can be downloaded.
- `style-src` and `font-src` allow `https://fonts.googleapis.com` and `https://fonts.gstatic.com` for the web fonts.
- `Cross-Origin-Embedder-Policy` is intentionally **not** set. `require-corp` would block those cross-origin downloads.

If you change where models or scripts are loaded from, update the policy to match.

### Privacy

Both demo modes run entirely in the visitor's browser. Text typed into the demo is never sent to a server. AI mode only downloads the runtime and model files.


## 🤝 Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. Release notes live in [CHANGELOG.md](CHANGELOG.md).

## 📄 License

Released under the [MIT License](LICENSE). © 2026 Andy Behbood

<div align="center">
<sub>Built by <a href="https://github.com/CyberXAndy">Andy Behbood</a> · API and eval harness: <a href="https://github.com/CyberXAndy/resuground">CyberXAndy/resuground</a> · If you like it, a ⭐ helps others find it.</sub>
</div>
