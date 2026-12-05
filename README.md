# Face and Anatomy Lab

A static website (no server, no accounts, no build step) with two separate sections:

0. English and German, switch at the top right (it follows your browser language at first and remembers your choice).
1. **Face analyzer** - upload a front photo (and optionally a side photo). It finds 468 landmarks in your browser,
   measures symmetry, proportions, eyes, brows, nose, mouth, jaw and side profile, scores each area against reference
   ranges, shows each area zoomed in with its measurement lines, and ranks the overall result on a ladder.
   **Private photos** lets you save photos encrypted on your own device and compare scores over time.
2. **3D anatomy** - a generic stylized body, realistic or X-ray (muscles, organs, skeleton), spin with drag.

## Run it on your computer

    cd face-anatomy-lab
    python3 -m http.server 8000

Then open http://localhost:8000 in Chrome, Edge or Firefox. (Opening index.html by double-click will not work:
browsers block the face model from loading that way.)

## Put it online (GitHub Pages, free)

1. Create a public repository, for example `analyz-face`, and upload everything in this folder to its main branch
   (keep `index.html` at the top level; the `.nojekyll` file must come along).
2. In the repository open Settings, then Pages, choose "Deploy from a branch", branch `main`, folder `/ (root)`, Save.
3. After a minute the site is at `https://USERNAME.github.io/analyz-face/`. Name the GitHub account `analyz-face`
   and the repository `analyz-face.github.io` to get `https://analyz-face.github.io/` instead.
4. To change the site later, edit the files in the repository (or ask Claude Code to). Each push republishes it.

Notes: the page must be served over HTTPS (GitHub does this) or the vault refuses to work. Saved photos are tied to
the web address, so decide on the final address first (or use the backup button to move them). GitHub Pages ignores
the `_headers` file, so the page's own security tag is what applies there; Netlify and Cloudflare Pages use `_headers`.
GitHub does not allow Pages as free hosting for a business, so move the site if you start charging for it.
The site asks search engines not to list it (`robots.txt` and a `noindex` tag). That is a request, not a lock:
anyone with the link can still open it.

## How private photos stay private

- No server: photos never leave your device, so there is nothing to hack on a server and no one to hand data to.
- Each photo is encrypted with AES-256-GCM. The key comes from your passphrase (PBKDF2-SHA256, 600,000 rounds), exists
  only in memory while unlocked, and is dropped by Lock, after 5 idle minutes, or after 1 minute in a hidden tab.
- Photo ids are authenticated, so a stored record cannot be edited or swapped without decryption failing.
- The page has no third-party scripts, and its Content-Security-Policy only lets it talk to its own origin.
- Limits: there is no passphrase recovery. Clearing the site's browser data deletes the vault, so download the encrypted
  backup now and then. Anyone who knows the passphrase and uses your unlocked browser can see the photos.
  The number of saved photos is visible, but not their contents, dates or scores.

## What the scores mean

Each score (0-100) is how close one measurement is to a commonly cited reference range. It describes geometry only.
It is not a measure of attractiveness or health. The reference ranges are approximate and not calibrated to any
population, and faces under 18 are still changing. Expression, head tilt, lens distortion and lighting change the
numbers. Side-profile landmarks are less reliable than front ones.

## 3D notes

- The body is a generic educational model built from simple shapes, not medically exact and not made from your photos.
  To use a professional anatomy model, replace `buildBody()` in `js/anatomy.js` with a loader for a licensed glTF file.

## Files

    index.html, css/style.css          page
    js/metrics.js                      all face measurements and scores (pure functions)
    js/i18n.js                         English and German texts, number formats, error texts
    js/face.js                         face screen
    js/vault.js, js/vault-ui.js        encrypted storage and its screen
    js/anatomy.js, js/viewer.js        3D body and the shared spin controls
    vendor/                            three.js (MIT) and Google MediaPipe Face Mesh (Apache-2.0), unmodified
    robots.txt, .nojekyll, _headers    hosting files
    tests/metrics.test.mjs             node tests/metrics.test.mjs
    tests/i18n.test.mjs                node tests/i18n.test.mjs   (every text exists in both languages, every body part,
                                       every measurement, every error)
    tests/vault.test.html              open at /tests/vault.test.html on the local server; the log is in window.result

When you add a new measurement or text, add its German version too: the i18n test fails until you do.
The MediaPipe library needs `'unsafe-eval'` in the Content-Security-Policy, so that permission is granted to the page.
The "Choose file" button text comes from your browser, not from this site.

## Latest changes

- Entrance notice plus privacy policy, cookie policy and terms of use (EN/DE, `js/legal.js`). The site sets no cookies; it stores only the language, the consent flag and the optional encrypted vault in the browser. **Before publishing, fill in the operator name and address placeholder in `js/legal.js` (German law requires an imprint) and have the texts checked.**
- Analysis view: a scan sweep, then outlines and measurements are drawn one after another (about ten seconds), thin lines with a very small glow, numbered markers pushed apart so they do not overlap, range gauges per measurement and an overall score ring.
- Realistic body: sculpted torso (chest, abdomen, back), head with face and hair, shorts. Still a procedural model, not a scan.

## Honest limits

A single photo cannot give a perfect 3D scan. The face surface comes from MediaPipe landmark depth; the back of the head is inferred.

## Realistic character (Blender)
`assets/character.glb` is a muscular, lean character made in Blender (MPFB base body) with underpants, swept-back hair and three swappable faces (Noah, Marcus, Kenji) stored as morph targets. The anatomy view's "Realistic" mode shows it; the hair drifts slowly backwards (`js/character.js`). `vendor/GLTFLoader.js` is the three.js 0.170 loader. X-ray mode still uses the procedural body. Limits: the skin has no photo texture, and the hair is simple ribbon strands.

## Colours
Lines, markers, gauges, bars and rings share four bands: red below 40, yellow 40-69, green 70-89, blue 90 and up. The overview shows one rating, the mean of all areas. The 3D face view was removed.

## Owner setup: trial and paywall
The paywall is off until `js/config.js` has both `paymentUrl` and `licensePublicKey`.
1. On your own computer run `node tools/license.mjs keygen`. It creates `license-private.jwk.json` (keep it secret; it is git-ignored) and prints the public key. Paste that into `licensePublicKey`.
2. Create a payment link with your payment provider (for example a Stripe Payment Link) and put it into `paymentUrl`. Set `trialScans` to the number of free analyses.
3. After a payment, run `node tools/license.mjs issue --days 30 --id some-label` and send the printed key to the buyer.
The check runs on the visitor's device, so the site never sees who the buyer is. It is a trial limit, not copy protection: clearing browser data resets the counter, and a key can be shared. For stronger protection a small server that issues keys per payment is needed.
Fill in the operator name, address and contact in `js/legal.js` before going public.
