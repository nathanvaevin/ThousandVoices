# 1000 Voices — Landing Page Build Brief
### For Claude Code · Vaevin · 2026

## 0. Who You Are For This Build

You are an award-winning creative developer and designer — the kind whose interactive web experiences get featured on Awwwards and FWA, known for cinematic scroll storytelling, meticulous motion design, and interactions that feel alive rather than decorative. Think of the calibre of studios like Active Theory, Resn, or Locomotive — the people behind the most celebrated scroll-driven brand experiences on the web. This build should be portfolio-piece quality: the kind of site that gets shared not because it's a documentary project's landing page, but because of how it *feels* to scroll through it.

Take real creative ownership. Don't default to safe, templated patterns — think through easing curves, timing, the physical feel of the hold-to-blow interaction, how video, type, and motion breathe together. Sweat the transitions between chapters as much as the chapters themselves. If a choice feels generic, push past it.

**Reference for mechanics (not tone):** pulsiaprotocol.com/why/next — full-screen chapter-based scroll experience, cinematic video backgrounds, bold single-line headlines, minimal copy, subtle interaction, scrolls like flipping through a film. A screen recording of this reference is attached — study it directly for pacing and interaction feel. Here is what it shows, named precisely:

- **Chapter entry:** headline text briefly scrambles through glitch/symbol characters before resolving into the real word — a "decoding" effect that reinforces the site's "drag up to decode" language
- **Scroll-prompt as animated icon, not static text:** a small hand/finger graphic with implied upward-drag motion sits beside "DRAG UP TO DECODE" — the prompt itself performs the gesture it's asking for
- **Persistent chapter counter:** a small number (1, 2, 3...) sits bottom-left throughout, a quiet progress-through-the-story indicator that never disappears
- **Layout rhythm per chapter:** full-bleed moody photo/video background, headline upper-area, one line of body copy below it, chapter number bottom-left, drag-prompt bottom-center — same skeleton every time, only the image and words change
- **The interactive climax is drag-based, not click/hold:** a red hand illustration is dragged downward by the user to meet a grayscale photo of a hand reaching up through rubble — the drag motion itself is the "taking" of the hand, with the copy "Every day buries you a little deeper. One hand is still reaching. Take it."
- **Hard tonal cut immediately after the interactive climax:** the site jumps from black-and-white/dark straight into vivid full-colour landscape photography — a deliberate shock of relief right after the emotional peak, before settling into a calmer closing/CTA section

Study *why* this feels premium — the restraint, the pacing, the way interaction is earned rather than decorative, the persistent small details (chapter counter, scramble-text) that reward attention without shouting. Bring that same level of craft here. **Same mechanics, opposite emotional register:** warm, human, ember-lit — not dark or apocalyptic. Our version replaces the drag-to-reach-the-hand climax with hold-to-blow-the-ember (see Chapter 4 below) — study the *quality* of that interaction moment, not its literal mechanic, since ours is a different gesture with a different meaning: not rescue from being buried, but the visitor's own breath bringing something back to life.

---

## 1. Concept

The opening sequence is a creation myth told in six breaths: a fire, its ashes, the ember still alive underneath, the visitor's own breath bringing it back, the gathering it draws people to, and the question it all exists to ask. The visitor doesn't read this story — they cause its turning point themselves.

---

## 2. Tech Approach

- Single-page scroll experience, full-viewport sections (`100vh` each), scroll-snap between chapters
- Chapter 1–6 = the myth sequence (cinematic, minimal UI, no nav visible)
- After chapter 6 → transition into the **main site** (nav appears, content-rich)
- Video backgrounds: short (5–15s) seamless loops per chapter, muted, autoplay, `object-fit: cover`
- Typography: serif display face for headlines (Georgia/Pagella family, matching brand), generous negative space
- Respect `prefers-reduced-motion` — fall back to static imagery + fade transitions
- Mobile: same sequence, vertical scroll-snap, touch-and-hold works identically to desktop mouse-hold

---

## 3. Colour Palette — Open / Be Creative

No fixed palette is set. **Choose the colours yourself** — go with what best serves a fire-and-ember story told with warmth, depth, and cinematic feel. Trust your own creative instinct here rather than defaulting to a safe or predictable choice.

A few loose anchors, not constraints:
- The story moves from fire → ash → ember → flame → firelit gathering — the palette should be able to travel through all of these states convincingly (a cold/ash moment and a warm/ignition moment both need to land)
- Should feel human, cinematic, and alive — not corporate, not neon, not tech-startup
- Dark backgrounds are likely (night, firelight, close-up embers) — choose accent and text colours that stay legible and warm against them

If this direction doesn't land, it will simply be revised afterward — so lean into a bold, considered choice rather than a hedge.

---

## 4. Chapter-by-Chapter Spec

### Chapter 1 — The Fire
- **Visual:** a fire, full and alive, dark surroundings, close and warm
- **Copy (fades in, centered, one line):** *"There once was a fire."*
- **Interaction:** none. Let it hold a beat before scroll continues.

### Chapter 2 — The Ashes
- **Visual:** the same fire pit, now cold — grey ash, no flame, colder colour grade (desaturate toward `--ink`)
- **Copy:** *"And for some of us, it seems like there are only ashes now."*
- **Transition in:** the flame from Ch.1 visually dies down/fades to ash as the user scrolls — feels continuous, not cut.

### Chapter 3 — The Ember
- **Visual:** camera pushes into the ash pile; deep in the grey, one small glowing ember pulses faintly
- **Copy:** *"But when we dig deep, we'll find one beautiful ember."*
- **Interaction:** none yet — this is the discovery beat, quiet, close-up.

### Chapter 4 — The Blow (interactive centerpiece)
- **Visual:** the ember, centered, small, dim
- **Copy (above the ember):** *"It will grow bigger when we fan it. Blow on it."*
- **Interaction:**
  - **Desktop:** press and hold spacebar or mouse-down on the ember
  - **Mobile:** press and hold on the ember (touchstart/touchend)
  - While held: ember brightens, grows in scale and glow radius, subtle particle embers rise, a soft ambient sound swells (optional, muted by default with a small sound-on prompt)
  - Progress is continuous while held; if released early, it slowly dims back down (don't punish — let them try again)
  - At full bloom: ember bursts into a small flame, screen warms, **auto-advances** to Chapter 5 (scroll-snap forward, or a 600–800ms transition)
- **This is the emotional hinge of the whole site — the visitor causes the fire's return themselves.** Build this interaction first; everything else is simpler.

### Chapter 5 — The Gathering
- **Visual:** the flame is now full again, and the camera pulls back to reveal people seated around it in a circle — warm faces lit by firelight. Optional: gentle rotation/orbit of the camera around the circle (slow, cinematic, not dizzying)
- **Copy (appears in layered lines, timed):**
  > *Created around the ideas of Humanity, Love and Beauty.*
  > *1000 Voices reflects the right to feel, to choose, to belong, to love, and to remain human under pressure.*

### Chapter 6 — The Question
- **Visual:** simple, still — could be the fire alone, or a single face lit by firelight, looking into camera
- **Copy (large, centered, the largest text of the sequence):** *"So — what does it mean to be human?"*
- **Transition out (letters animate in, typewriter or gentle fade-per-word):** *"Sitting around the fire..."* — then the page transitions into the main site.

---

## 5. Main Site (after the sequence)

Visitor lands here after Chapter 6. Standard site UI appears (nav, footer) for the first time.

1. **Introduction video** — short (60–90s), founder or montage, autoplay-on-scroll-into-view with sound-on control, full-width
2. **Information section** — the project explained: the question, the method (design thinking, listen-first), the book/interview format, the gift ritual — pulled from the Business Plan's Vision + Human Foundation sections
3. **Interview library (Voice Films)** — grid or carousel of published interviews, filterable later by country/theme, each opening to the full Voice Film
4. **The mission** — the Human Foundation content, the Ukrainian thread, the "why" — can reuse copy from the main business plan
5. **The people** — Vaevin, the founder, Aryan, collaborators — brief and human, not corporate
6. **CTA footer** — follow on YouTube/Instagram/TikTok, be interviewed, join the newsletter (per the Brand Strategy doc's growth mechanics)

---

## 6. Copy Reference — Exact Lines (do not paraphrase)

1. "There once was a fire."
2. "And for some of us, it seems like there are only ashes now."
3. "But when we dig deep, we'll find one beautiful ember."
4. "It will grow bigger when we fan it. Blow on it."
5. "Created around the ideas of Humanity, Love and Beauty. 1000 Voices reflects the right to feel, to choose, to belong, to love, and to remain human under pressure."
6. "So — what does it mean to be human?"
7. Transition line: "Sitting around the fire..."

---

## 7. Assets Needed Before Build

- [ ] Fire loop footage (lit, full flame) — Ch.1
- [ ] Same fire pit, ashes/cold grade — Ch.2 (can be same footage, colour-graded, or separate shot)
- [ ] Close-up ember glow footage/loop — Ch.3–4
- [ ] Ember-to-flame ignition footage (for the burst moment) — Ch.4 payoff
- [ ] Wide shot, people gathered around a full fire, orbit-capable — Ch.5
- [ ] Single face lit by firelight — Ch.6 (could be an early interviewee, fitting given the project's own footage)
- [ ] Logo/symbol final files (once Logo Brief output is ready)
- [ ] Introduction video for main site

If real footage isn't ready yet, note in Craft Guide (Tools → AI generation) that Seedance/similar can generate placeholder fire loops to build against, swapped for real footage once shot.

---

## 8. Motion & Craft Notes

- Easing matters more than duration — avoid linear or default ease; use custom cubic-bezier curves that feel physical (slow starts on things "waking up," snappy settles on things "arriving")
- Chapter transitions should feel like one continuous camera move, not six separate slides stitched together — cross-fade video states, let colour grade shift gradually rather than cut
- The hold-to-blow interaction (Ch.4) deserves the most polish in the entire build: consider subtle screen-shake or glow-bloom at full charge, a satisfying "catch" moment when it ignites, easing that feels like breath rather than a linear progress bar
- Typography entrances should feel considered — word-by-word or letter-by-letter reveals where it earns its keep (Ch.6, the transition line), simple fades elsewhere so nothing competes with the interaction beat
- Sound design, even minimal (ambient crackle, a soft swell on ignition), elevates this considerably — implement with a tasteful default-muted/opt-in-sound pattern
- Test the feel on mobile touch specifically — hold-interactions often feel worse on mobile than desktop if not tuned separately

---

## 9. Final Palette — "Hearth & Ash"

Chosen and approved for the build. Live in `styles/tokens.css`; see `README.md`
for the full rationale.

**Governing rule:** no bright pixel exists on this site until the visitor makes
one. Chapters 1–3 stay inside a narrow dim luminance band; the Chapter 4 bloom
is the brightest frame in the sequence, and the visitor causes it.

**Grounds — warm-dark, never neutral black**
`--deep #140D0A` · `--ground #1F1512` · `--lift #2E1F19`

**Heat ramp — a blackbody curve, walked as the ember charges and cools**
`--coal #7A2E12` → `--ember #C4471B` → `--flame #E8752B` → `--amber #F2A33C` →
`--gold #FFD08A` → `--bloom #FFF3E0`

**Ash pole — the only cool thing on the site**
`--ash-pale #C9C3BD` · `--ash #8A857F` · `--ash-cool #5C5F63`

**Type**
`--text #F4EBE1` · `--dim #A8998C` · `--label #9A8578` · `--faint #6B5D54`
(`--faint` is decorative only — chapter numerals — at 2.8:1.)

**Typography:** Newsreader for narration (Pagella/Palatino lineage, per §2),
Archivo for the system voice. Roman narrates, italic feels, grotesque instructs.
