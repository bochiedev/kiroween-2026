# Portal experience: design

- Component `Portal` (inline SVG: concentric rings, a violet to cyan glow, an orange crack) and `Landing` (heading, copy, CTA). Styles in `src/landing/landing.css`, imported by `Landing` only.
- `Landing` is part of the main chunk so first paint needs no extra request. It is small. The lab stays a lazy chunk.
- CTA is an `<a href="/lab?mode=digital">`. The click handler checks `matchMedia('(prefers-reduced-motion: reduce)')`. If reduced, it navigates at once. Otherwise it sets `entering` (adds class `portal-entering` on the root), calls `import('../lab/Lab')` to warm the chunk, and navigates after `TRANSITION_MS = 1200` through a timeout held in the component. Modified clicks (ctrl, meta, shift, middle) are left to the browser.
- The timeout lives in the React component, never in the simulation kernel. The guard `entering` makes repeat activations no-ops, and cleanup clears the timer on unmount.
- Transition: `.portal-entering` scales the SVG (transform) and fades the page copy (opacity) over 1200 ms. `@media (prefers-reduced-motion: reduce)` removes ambient rotation and the transition.
- Ambient motion: slow `transform: rotate` on two rings, with `will-change` only on those rings.
- Palette tokens: `#080911`, `#170D2B`, `#8B5CF6`, `#FF7518`, `#49F5E8`, `#F4F1FF`.
- Tests: Playwright for CTA href, navigation with and without reduced motion, transition class present and timing between 1000 and 1500 ms, double click guard, 360 px overflow, and one `h1`. Unit test for the pure helper `shouldAnimate(reduced, modifiers)`.

## Space portal scene (redesign)
- Landing is a layered CSS/SVG scene: nebula gradients, three box-shadow starfield layers (far, mid, near) with slow drift, a multi-ring wormhole with a pulsing core, orbiting card glyphs and a ghost. No video, WebGL or new dependency. All decorative nodes are `aria-hidden`.
- Pointer parallax sets `--px`/`--py` on `main` (rAF throttled, fine pointers only); layers move by `transform` only. Disabled for reduced motion.
- Entry (`TRANSITION_MS` 1200): `warp-active` scales star layers and the portal, shows radial warp streaks, then a flash fades to the lab background. Reduced motion navigates immediately. The lab fades in once (opacity .6 to 1, 500 ms) and is off under reduced motion.
