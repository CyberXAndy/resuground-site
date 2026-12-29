# Contributing

Thanks for helping improve the Resuground website.

1. Fork and clone the repository, then serve it locally with `python3 -m http.server 8080`.
2. Make your change. There is no build step: edit `index.html`, `styles.css` or the files in `js/`.
3. Run the sanity check with Node 18 or newer: `node scripts/check.mjs`.
4. Check the page at desktop and phone widths, with and without reduced motion.
5. Open a pull request describing what changed, with a screenshot for visual changes.

Changes to the fact checker's logic should stay in step with the [Resuground API](https://github.com/CyberXAndy/resuground). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). By contributing, you agree your work is released under the [MIT License](LICENSE).
