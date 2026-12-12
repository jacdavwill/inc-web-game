# Neon Wall — Arrow Defense

<div align="center">
  <a href="https://jacdavwill.github.io/inc-web-game/" target="_blank">
    <img src="https://img.shields.io/badge/Play-Now-1f6feb?style=for-the-badge&label=Play%20Now" alt="Play Now" />
  </a>
</div>

**🎮 Play the game live here:** [https://jacdavwill.github.io/inc-web-game/](https://jacdavwill.github.io/inc-web-game/)

A fast, neon-soaked browser arcade game. Enemies made of glowing geometric shapes
surge in from the right. You aim a bow mounted on a wall at the left edge of the
screen and try to hold the line before the horde tears the wall down.

The main menu is a full-screen hub: click the neon **Battlefield** gate to start a
run, or open the **Upgrades** forge with the hammer-and-anvil button to spend
cores on permanent upgrades.

## How to Play

- **Move the mouse** to aim your bow. Arrows fire automatically at the cursor.
- **Kill enemies** before they reach the wall.
- Enemies that reach the wall **attack it** and chip away its integrity.
- When the wall's health hits zero, the run ends.
- Clear a wave and the game **stops**: choose one of three upgrades, then
  **continue to the next wave** or **return to the main menu**.
- Every cleared wave awards **cores**, and a run that ends in a breach still pays
  a smaller bonus. Spend them in the main-menu **Upgrades** shop on permanent
  bonuses that apply to every future run.
- Press **Esc** or **P**, or click the pause button, to pause at any time.

Scores are awarded per kill, with tougher enemies worth more. Survive as many
waves as you can.

## Features

- **Full-screen hub menu** with a neon battlefield gate, animated torches, and a
  four-slot bottom bar (Upgrades plus three coming-soon slots)
- **Permanent upgrade shop** funded by cores earned in battle, with six
  upgrade tracks and progress saved to `localStorage`
- **Mouse-aimed archery** with a glowing aim guide and reticle
- **Auto-firing arrows** so the skill is all in the aiming
- **Geometric neon enemies** — pink triangles, yellow diamonds, purple hexagons,
  and orange boss pentagons — each with their own speed, health, and damage
- **Destructible wall** with a live integrity bar and damage feedback
- **Wave progression** with escalating enemy counts and a boss every fifth wave
- **Between-wave pause screen** where you pick an upgrade, continue to the next
  wave, or return to the main menu
- **Pause button** (or Esc / P) with resume and main-menu options
- **Roguelite upgrades** after each wave: damage, fire rate, multishot, piercing,
  arrow speed, wall reinforcement, repairs, and regeneration
- **Canvas particle effects, screen shake, and neon glow**
- **Fully responsive** and playable on touch devices
- **No build step** — plain HTML, CSS, and JavaScript, deployed via GitHub Pages

## Run Locally

```bash
# From the project root
python3 -m http.server 8000
# then open http://localhost:8000
```

Or with npm:

```bash
npm start
```

## How to Deploy to GitHub Pages

The workflow at `.github/workflows/deploy.yml` publishes the repository root on
every push to `main`.

1. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`.
3. Wait for the deploy action to finish, then visit
   `https://<your-username>.github.io/<repo-name>/`.

## Project Structure

```
inc-web-game/
├── index.html          # Canvas, HUD, and overlay markup
├── css/
│   └── styles.css      # Neon theme, HUD, overlays, upgrade cards
├── js/
│   └── main.js         # Game loop, aiming, enemies, waves, upgrades
├── .github/
│   └── workflows/
│       └── deploy.yml  # GitHub Pages deployment
├── package.json
└── README.md
```

## Tuning the Game

Most of the feel lives at the top of `js/main.js`:

- `START_WALL_HP` — how much punishment the wall can take.
- `BASE_FIRE_INTERVAL` — seconds between volleys (lower is faster).
- `BASE_ARROW_SPEED` / `BASE_DAMAGE` — arrow feel.
- `ENEMY_TYPES` — shape, color, health, speed, damage, and score for each enemy.
- `UPGRADE_POOL` — add or rebalance the between-wave upgrades.
- `META_UPGRADES` — permanent shop upgrades, their max levels, and costs.
- `grantWaveCores()` — how many cores a cleared wave pays out.

## Browser Support

- ✅ Chrome / Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers (touch to aim)

## License

A demo project for building a canvas arcade game with GitHub Pages. Feel free to
fork it or use it as inspiration.
