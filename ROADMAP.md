# AFRAZ PORTFOLIO — UPGRADE ROADMAP

> Handoff document for any AI continuing this work. Read this before touching code.

## Environment & ground rules

- Stack: **Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion 13, Lenis, react-icons.** No rewrite. No new framework.
- `data/site.ts` is the **single source of truth** for all text, projects, stats, and links. Change content there, not inside components.
- **Critical:** the scroll container is NOT `window`. `app/page.tsx` creates a div ref (`containerRef`) that `Hero` receives via `onScrubContainer`. Lenis wraps that div. To scroll anywhere, use the `goTo(id)` / `onNavigate` callback passed down from `Home`. **Never use `window.scrollTo`.**
- `Home` in `app/page.tsx` tracks `activeId` and passes it to `<Navbar>`. Reuse it for any HUD/chapter UI.
- `Projects` reads `containerRef` for its horizontal scroll-scrub carousel. `TOTAL_PANELS = 6` means **5 projects + 1 "View all" card**. Do not change it unless the project count changes.
- `TechIntroGate` wraps `<Technologies>`; while active, the navbar hides and `techEpoch` re-mounts the tech section. Don't break this.
- Always respect `prefers-reduced-motion` and `(pointer: coarse)`. Native cursor is hidden on fine pointers via CSS; custom cursor is `components/CustomCursor.tsx`.
- Z-index order to preserve: `Preloader` (top) > `CustomCursor` > overlays > page content > `ParticleBackground`/`NoiseOverlay`.
- **After every phase run `npm run build` and `npm run lint`.** One phase = one reviewable change set.
- Known pre-existing lint warning: unused `index` in `components/About.tsx:7` (0 errors). Not part of any phase; fix only if asked.

## User decisions already made (do not re-ask)

- **No LinkedIn** — deleted, not replaced.
- **Keep the lime/black identity** as the base. The two newer cards originally shared warm gold; RIAF is now rose `#fb7185` and PotholeFix is sky `#38bdf8` so they are distinct. User can veto any visual change with "remove it".
- **Conservative tech claims** — only label stacks with verified tech; don't invent databases.
- **Project 5 is named "PotholeFix"** (not "PH Filler").
- **Project 6 deleted.**
- **Project previews = code-built mini mockups**, not downloaded images.
- The `showcaseUrl` (`https://afraz-project-hub.vercel.app/`) was verified live and must stay.

---

## PHASE 0 — Content cleanup — ✅ COMPLETE

Goal: remove every placeholder; make the site believable. **Files touched: `data/site.ts` only.**

- [x] 0.1 Project slot 4 → **RIAF** (`E-commerce`, `business`, `live`, `https://riafstores.vercel.app/`, accent `#d7a86e`, stack `nextjs/typescript/tailwind`).
- [x] 0.2 Project slot 5 → **PotholeFix** (`Civic Tech`, `other`, `live`, `https://phfiller.vercel.app/`, accent `#d7a86e`, described honestly as a prototype).
- [x] 0.3 Project slot 6 deleted (never rendered: `slice(0, 5)`).
- [x] 0.4 `linkedin` removed from the `socials` type and object.
- [x] 0.5 All three stale TODO comments removed.
- [x] 0.6 Stat "Projects Built" changed `3+` → `5+`.
- [x] 0.7 Verified: no placeholder strings remain; build + lint pass; only `data/site.ts` changed.

Done when: `data/site.ts` contains zero placeholders and the build passes. **Achieved.**

---

## PHASE 1 — Signature interactions — ✅ COMPLETE

Goal: make the site feel like software, not a brochure.

| # | Task | File |
|---|---|---|
| 1.1 | Create `components/CommandPalette.tsx`. ⌘K / Ctrl+K / `/` opens a floating terminal-style dialog. Commands: jump to Home/About/Technologies/Projects/Contact (via `onNavigate`), open each project URL, copy email, open the project archive. Filter by typed text. Keyboard: ↑/↓/Enter/Esc, focus trap, `role="dialog"` + listbox semantics, autofocus input. Backdrop blur, no layout shift. | New |
| 1.2 | Add a small **⌘K hint chip** to `components/Navbar.tsx` so the feature is discoverable. Clicking it opens the palette. | Existing |
| 1.3 | Create `components/SystemHUD.tsx`: fixed corner widget, `pointer-events-none`. Shows a live availability dot, the visitor's local time via `Intl.DateTimeFormat`, current chapter from `activeId` (e.g. `04 / 05 — PROJECTS`), and a 5-segment progress line. Collapse to a dot on phones. Hydrate safely (`--:--` on server). | New |
| 1.4 | Extend `components/CustomCursor.tsx`: detect `data-cursor-label` via event delegation on `closest()` and show a short label beside the ring (`VIEW`, `OPEN`, `GO`). Add `[data-cursor-label]` to the interactive selector. Keep coarse-pointer hiding intact. | Existing |
| 1.5 | Add `data-cursor-label` attributes to nav links, the ⌘K chip, project cards, "View all", contact cards, and hero buttons (add an optional `cursorLabel` prop to `components/ui/MagneticButton.tsx`). | Existing |
| 1.6 | Add `.cursor-label` styles to `app/globals.css`. Keep it `pointer-events: none` and hidden for coarse pointers. | Existing |
| 1.7 | Wire 1.1/1.3 into `app/page.tsx` next to `<Navbar>`, passing `activeId` and `goTo`. Keep preloader on top. Render the palette OUTSIDE the Lenis scroll container so wheel events don't scroll the page behind it. | Existing |
| 1.8 | Verify build + lint. Manually test ⌘K, Esc, arrows, copy-email, and that scrolling still works. | — |

Done when: palette navigates correctly, HUD updates on scroll, cursor labels appear, keyboard fully works. **Achieved.** Build passed; lint 0 errors / 1 pre-existing warning.

---

## PHASE 2 — Proof & visuals — ✅ COMPLETE

Goal: show what the projects actually look like; explain the engineering.

| # | Task | Notes |
|---|---|---|
| 2.1 | Add an optional `preview` field to the `Project` type in `data/site.ts` and give each project a preview variant. | Content |
| 2.2 | Create `components/ui/ProjectPreview.tsx`: pure CSS/SVG mini mockups — storefront UI for RIAF, report-form + map panel for PotholeFix, etc. **No external image requests, no new dependencies.** Static, no animation except a subtle hover. | New |
| 2.3 | Integrate into `ProjectPanel` in `components/Projects.tsx` as a top visual area. Must scale with the phone card's container-query sizing (`.pc-stage .pc-card` uses `cqh`/`cqw` in `globals.css`). Hide/simplify on ultra-short screens. Reduced motion = static. | Existing |
| 2.4 | Create `components/BehindTheBuild.tsx` with `id="build"`, insert between Projects and Contact, register in `SECTION_IDS` + nav/HUD/palette. Initially a 3-card explainer; **upgraded to the "Control Room"** after user feedback: devtools-style panel with tabs `SCROLL · CURSOR · GATE · LIVE LOG`, condensed real code from the actual source files, and live telemetry from the real scroll container / cursor / chapter state. Props: `containerRef`, `activeId`, `onNavigate`. | New + existing |
| 2.5 | Verify build + lint + mobile screenshot check. | — |

Done when: cards have visuals, the "build" section is navigable, mobile layout doesn't overflow. **Achieved.** Build passed; lint 0 errors / 1 pre-existing warning. Section numbering is now 01 Home · 02 About · 03 Technologies · 04 Projects · 05 The Build · 06 Contact, mirrored in navbar, HUD, command palette and section headings.

---

## PHASE 3 — Depth & delight — ✅ COMPLETE

Goal: reward exploration.

| # | Task | Notes |
|---|---|---|
| 3.1 | Create `components/ui/ScrambleText.tsx` — decrypt/scramble animation on headings. Apply to `components/ui/SectionHeading.tsx` and the hero eyebrow in `Hero.tsx`. Deterministic first render (no hydration mismatch); skip animation for reduced motion. | New + existing |
| 3.2 | Create `components/technologies/TechnologiesGraph.tsx` — draggable node graph with SVG edges showing tool relationships. Add as a third view in `components/Technologies.tsx`; keep compact view as mobile default and preserve gate/snap behaviour. | New + existing |
| 3.3 | Easter eggs: Konami-code listener → temporary accent shift + toast; "achievement" toast on first palette use. Opt-out friendly, never break layout. | New |
| 3.4 | Verify build + lint. | — |

Done when: headings decrypt on entry, the graph is draggable and keyboard accessible, easter eggs fire once and can be switched off. **Achieved.** Build passed; lint 0 errors / 1 pre-existing warning.

---

## PHASE 4 — Spectacle — ✅ COMPLETE

Goal: maximum technical flex, without hurting performance.

| # | Task | Notes |
|---|---|---|
| 4.1 | Lazy-loaded WebGL/shader hero field behind `Hero` using `three` + `@react-three/fiber`. Cap DPR, pause when hidden/offscreen, fall back to existing `ParticleBackground` on low-end/reduced-motion. No layout shift. | Done — `ShaderField.tsx` + `HeroField.tsx` |
| 4.2 | Opt-in Web Audio UI clicks with a visible toggle, **default OFF**, preference in `localStorage`. Never autoplay. | Removed at user request — the SND toggle and its audio layer were deleted |
| 4.3 | Final accessibility + performance pass: keyboard focus, reduced motion, short-screen phones, build + lint. | Done — global `:focus-visible`, About warning removed |

Done when: the hero has a lazy shader field that pauses offscreen and falls back safely; keyboard focus is obvious everywhere; build + lint pass. **Achieved.** Build passed; lint 0 errors / 0 warnings. The optional audio layer was removed at user request after completion.

---

## Status log

- **Phase 0:** complete — `data/site.ts` only. Build passed; lint 0 errors / 1 pre-existing warning.
- **Phase 1:** complete — `CommandPalette.tsx` and `SystemHUD.tsx` added; `Navbar`, `CustomCursor`, `MagneticButton`, `Hero`, `Projects`, `Contact`, `globals.css`, and `page.tsx` extended. Build passed; lint 0 errors / 1 pre-existing warning.
- **Phase 2:** complete — `ProjectPreview.tsx` and `BehindTheBuild.tsx` added; `data/site.ts`, `Projects.tsx`, `globals.css`, `page.tsx`, `Navbar.tsx`, `CommandPalette.tsx`, `SystemHUD.tsx`, `Contact.tsx` updated. Build passed; lint 0 errors / 1 pre-existing warning.
- **Post-Phase 2 fix batch:** rebuilt `BehindTheBuild.tsx` as the Control Room (real code tabs + live telemetry); shortened PotholeFix description; moved project preview below the description and pinned the footer (`pc-lower` + `shrink-0`, description line-clamped); `TiltCard` now seeds tilt on `mouseenter` and tracks the live rect each frame so a stationary cursor lights up cards scrolling beneath it. `ROADMAP.md` updated. Build passed; lint 0 errors / 1 pre-existing warning.
- **Phase 3:** complete — `ScrambleText.tsx`, `TechnologiesGraph.tsx` and `EasterEggs.tsx` added; `SectionHeading`, `Hero`, `Technologies`, `CommandPalette`, `page.tsx` and `globals.css` extended. Desktop tech section gained an ORBIT/GRAPH switch (compact stays the mobile default); Konami code shifts the accent for 8s, first palette use fires an achievement toast, and a palette command toggles the whole thing off. Build passed; lint 0 errors / 1 pre-existing warning.
- **Phase 4:** complete — added `three`, `@react-three/fiber` and `@types/three`. New `ShaderField.tsx` (lazy R3F fragment shader, DPR capped at 1.5, additive lime field, mouse halo, paused via `frameloop="never"` when the hero is offscreen or the tab is hidden) and `HeroField.tsx` (capability/reduced-motion/low-end gate, `ParticleBackground` fallback, no layout shift). Final pass added global `:focus-visible` styling and removed the long-standing `About.tsx` unused-variable warning. `app/layout.tsx`, `Navbar.tsx` and `globals.css` updated. The optional Web Audio click layer and its SND toggle were built, then removed at user request. Build passed; lint 0 errors / 0 warnings.
- **Post-Phase 4 — Cinematic About:** rebuilt `About.tsx` as a 320vh sticky, scroll-driven reveal. Label and heading are scroll-scrubbed typewriters; the heading is a single segmented line (`About` + gradient `Me`) with **one** caret that vanishes when typing completes. The bio is a scroll-decoded terminal (`BioTerminal`): each of the three paragraphs types in on its own scroll window with line numbers, a lime scanline, packet counter and a faint monitor-line texture — replacing the earlier LED tile array after user feedback. The four stat cards fly in mirrored (two from each side) with a jet-like arc/roll and a final `cine-click` snap. An `about-cinematic` class on `<html>` hides fixed chrome (navbar, HUD, progress, easter toast, palette) while the sequence plays — the custom mouse cursor stays visible. On exit, an `about-ui-enter` class runs a `ui-click-in` keyframe so every hidden element blurs/slides/scales back in smoothly before Framer Motion resumes control. Reduced motion keeps the original static About. `page.tsx`, `Navbar.tsx`, `SystemHUD.tsx`, `ScrollProgress.tsx`, `EasterEggs.tsx`, `CustomCursor.tsx`, `CommandPalette.tsx` and `globals.css` updated. Build passed; lint 0 errors / 0 warnings.
- **Control Room v2:** rebuilt `BehindTheBuild.tsx` as a full mission-control console. Seven tabs (`OVERVIEW · SCROLL · CURSOR · GATE · SHADER · PALETTE · TERMINAL`) with syntax-highlighted, copyable condensed source from the real repo. Always-on vitals strip (FPS, scroll %, pointer, chapter, field mode, DPR). Live visualizations: SVG chapter topology map with pulsing active node, scroll-velocity sparkline, pointer radar with rotating sweep, shader preview, and command-bus monitor. Real data only — scroll/cursor telemetry from the actual container and pointer, background mode/pause and palette state/commands from new custom events dispatched by `HeroField.tsx` and `CommandPalette.tsx`, easter-egg state via `localStorage` + bus. Interactive terminal with `help / goto / chapter / background / palette / eggs / copy email / clear`, driving the same `goTo()` and palette as the rest of the page. Arrow-key tab navigation, screen-reader roles, reduced-motion-safe CSS. New `cr-*` animation hooks added to `globals.css`; `page.tsx` passes `onOpenPalette`. Follow-up fix: log and terminal IDs are now captured before state updates are queued (and the counter is never reset on `clear`), eliminating the duplicate-key console errors from batched updates and async clipboard results. Build passed; lint 0 errors / 0 warnings.
- **Tilt + glow fixes:** `TiltCard` now uses one shared pointer listener plus an `IntersectionObserver`, so project/info cards tilt and sweep as they scroll into view even with a stationary mouse; when the pointer is outside a card, its viewport position drives the tilt. Reduced motion stays static. Glow outlines are now true 1px borders with `border-radius: inherit` + drop-shadow (the masked conic-gradient slab that read as a box was removed). The About stat cards' `cine-click` landing flash also got the wrapper's `1rem` radius, so the ring follows the card curves instead of flashing as a rectangle. `data/site.ts` experience stat is `6+` months. Build passed; lint 0 errors / 0 warnings.
