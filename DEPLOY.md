# 🚀 Deployment Instructions for Neon Wall

This is a static site (plain HTML/CSS/JS), so it can be hosted almost anywhere.
The repository is already set up to deploy to GitHub Pages automatically.

## ⚡ Quick Deploy

### Method 1: GitHub Pages (included, recommended)

The workflow at `.github/workflows/deploy.yml` publishes the repo root on every
push to `main`.

**Step 1:** Go to your repository on GitHub.

**Step 2:** Navigate to **Settings → Pages**.

**Step 3:** Set **Source** to **GitHub Actions**.

**Step 4:** Push to `main`. Wait ~2 minutes, then visit
`https://<your-username>.github.io/inc-web-game/`.

### Method 2: Vercel

```bash
npm install -g vercel
vercel --prod
```

### Method 3: Netlify

```bash
npm install -g netlify-cli
netlify deploy --prod
```

Or use the Netlify UI: **Add site → Import from GitHub → choose the repo**.
There is no build step; the publish directory is the repo root.

### Method 4: Any static host

Upload `index.html`, `css/`, and `js/` to any static web server. That's the
entire game.

---

## ✅ Post-Deployment Checklist

1. ✅ Open the live URL and confirm the menu loads.
2. ✅ Click **Start Defense** and verify arrows fire and enemies spawn.
3. ✅ Check the upgrade screen appears after clearing a wave.
4. ✅ Check mobile/touch aiming.
5. ✅ Hard-refresh once after deploying so the browser picks up new JS/CSS
   (asset URLs include a `?v=` cache-buster).

## 🆘 Troubleshooting

**Game not loading after deploy**
- Make sure the files were committed and pushed, and that the Pages workflow
  finished successfully in the Actions tab.

**Old version still showing**
- The browser or GitHub Pages CDN may be caching. Hard-refresh (`Cmd/Ctrl +
  Shift + R`). Bump the `?v=` values in `index.html` or the version in
  `js/main.js` when you ship a big change.

**Wrong content showing**
- `index.html` must be the entry point at the repository root.

---

## 🎮 Get Playing!

Once deployed, share your game URL and see who can hold the wall the longest.
