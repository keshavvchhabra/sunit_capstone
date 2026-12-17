# sunit_capstone

**Scholar's Stash**: study kits for early birds, last-minute legends and one-night warriors.
Your Exam. Your Strategy. Your Slay.

Live site: https://keshavvchhabra.github.io/sunit_capstone/

Plain HTML, CSS and JavaScript. No build step, no server, no accounts. Everything a student saves stays in their own browser.

## Run it

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Hosting

GitHub Pages serves this folder as it is: Settings → Pages → Deploy from a branch → `main`, `/ (root)`.
If the repository is renamed, update the `<base href>` line in `404.html`.

## Where things are

| File | What it does |
| --- | --- |
| `js/theme.js` | Brand colours, all 12 colour packs, contrast checks, pack sharing |
| `js/data.js` | Ready-made kits, starter flashcards, Scholar Quiz questions |
| `js/store.js` | Saved data and the study planner |
| `js/site.js` | Header, footer, colour menu |
| `assets/` | Logo and the three owl poses |

## Swapping in the real brand art

- Logo: replace `assets/logo.svg` (square, shown in a circle).
- Mascot: replace `assets/owl.svg`, `assets/owl-panic.svg` and `assets/owl-night.svg`.
- Colours: edit the `classic` row at the top of `js/theme.js`.
