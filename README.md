# 1000 Voices — Landing Page

> **While it is unfinished, this site is not the home page.** `index.html` is a
> one-screen Imago Solis holding page; the 1000 Voices site described below
> lives, unlisted, at `thousand-voices.html`. To launch it, swap the two back.
> The gala invitation, guest book and QR page are documented in
> [fire/README.md](fire/README.md).

A creation myth in six breaths, followed by the main site. Vanilla HTML, CSS
and JavaScript — no build step, no dependencies, no framework.

```
open thousand-voices.html   # works straight off the filesystem
python3 -m http.server   # or serve it, if you want the microphone to work
```

The microphone enhancement in Chapter 4 needs a secure context, so it works on
`localhost` and over HTTPS but not from a `file://` URL. Everything else runs
either way.

---

## The governing rule

**No bright pixel exists on this site until the visitor makes one.**

Chapters 1–3 sit inside a narrow, dim luminance band — even the opening fire is
deliberately under-exposed. The Chapter 4 bloom is by a wide margin the
brightest frame in the sequence, and the visitor causes it. If you change
anything about the grade, check it against this rule first.

---

## Palette — "Hearth & Ash"

Defined in [styles/tokens.css](styles/tokens.css). Copy these into the brand
docs; Section 8 of the build brief asked for them once approved.

### Grounds — warm-dark, never neutral black

| Token | Hex | Use |
| --- | --- | --- |
| `--deep` | `#140D0A` | Umber-biased near-black. Reads warm beside true `#000`. |
| `--ground` | `#1F1512` | The base night. Every chapter sits on this. |
| `--lift` | `#2E1F19` | What the ember reveals as it brightens the room. |

### The heat ramp — a blackbody curve, not arbitrary oranges

| Token | Hex | |
| --- | --- | --- |
| `--coal` | `#7A2E12` | barely alive |
| `--ember` | `#C4471B` | |
| `--flame` | `#E8752B` | |
| `--amber` | `#F2A33C` | |
| `--gold` | `#FFD08A` | hottest |
| `--bloom` | `#FFF3E0` | the over-exposure white — never pure `#FFF` |

The ember's hue walks this ramp as it charges and walks back down as it cools.
The same six stops drive the canvas via `TV.heat(t)` in
[scripts/util.js](scripts/util.js), so CSS and canvas never drift apart.

### The ash pole — the only cool thing on the site

| Token | Hex | |
| --- | --- | --- |
| `--ash-pale` | `#C9C3BD` | |
| `--ash` | `#8A857F` | |
| `--ash-cool` | `#5C5F63` | faintly blue; exists to make the ember read hot |

### Type

| Token | Hex | Contrast on `--ground` |
| --- | --- | --- |
| `--text` | `#F4EBE1` | 14.6:1 |
| `--dim` | `#A8998C` | 6.6:1 — AA for body |
| `--label` | `#9A8578` | 5.2:1 — AA for small caps |
| `--faint` | `#6B5D54` | 2.8:1 — **decorative only**, chapter numerals. Never small text. |

## Typography

Roman narrates. Italic feels. Grotesque instructs.

- **Newsreader** (Google Fonts) for all narration, falling back through TeX Gyre
  Pagella → Palatino → Georgia. The brief pointed at the Pagella lineage and it
  is right for a nameable reason: Palatino is the most hand-drawn of the classic
  serifs. Newsreader shares that warmth but has real optical sizing and a
  display cut that holds up at 8rem.
- **Archivo** for the system voice — every instruction, counter and toggle, at
  11px with `0.22em` tracking. Deliberately not a monospace, which would drag
  the tone back toward a terminal readout.
- Chapters 1, 2 and 5 are roman. Chapter 3's discovery and Chapter 6's question
  are italic. Nobody reads that consciously; everybody feels the softening.

## Motion

Three named curves, in [styles/tokens.css](styles/tokens.css) and mirrored as
`TV.ease` for canvas work:

| Token | Curve | For |
| --- | --- | --- |
| `--ease-wake` | `cubic-bezier(.70, 0, .20, 1)` | things coming into being, and everything leaving |
| `--ease-settle` | `cubic-bezier(.16, 1, .30, 1)` | chapter arrivals, the camera recovering out of the bloom |
| `--ease-ignite` | `cubic-bezier(.70, 0, .84, 0)` | charge → visible light |

The principle underneath all of them: **slow in, decisive out.**

Entry rhythm per chapter: headline at 0ms (90ms per-word stagger), body at
+450ms, numeral at +1200ms, affordance at **+2600ms**. That last delay is the
most valuable thing borrowed from the reference site — it refuses to tell you
what to do until you have finished reading.

---

## Architecture

Classic scripts on a `TV` namespace, loaded in dependency order. One
`requestAnimationFrame` loop for the whole page (`TV.onFrame`), which pauses
when the tab is hidden.

| File | |
| --- | --- |
| [scripts/util.js](scripts/util.js) | heat ramp, easing, seeded RNG, the frame loop, word splitting |
| [scripts/scenes.js](scripts/scenes.js) | the canvas: one camera, six chapters |
| [scripts/audio.js](scripts/audio.js) | fully synthesised sound — no audio files |
| [scripts/ember.js](scripts/ember.js) | Chapter 4: charge, hold, microphone |
| [scripts/sequence.js](scripts/sequence.js) | the chapter controller |
| [scripts/site.js](scripts/site.js) | the main site |

### The chapter controller

Deliberately **not** CSS scroll-snap. Six mandatory-snap `100vh` sections
rubber-band against trackpad momentum and strand the visitor in partial states
between chapters, which would undo the one-continuous-camera-move ambition.
Instead: wheel, pointer and keys are intercepted, one gesture equals one
chapter, and each transition is a locked 1000ms move with an input cooldown.

It also lets navigation hard-lock while the ember is being held — something
native snap cannot do cleanly, and the main reason to own this behaviour.

Space is the hold, so it never navigates. Arrows and PageUp/PageDown do.

### The scene

Everything is drawn procedurally, so the build is watchable today with no
footage. Chapters 1–4 share **one seeded ash field**: the pit in Chapter 2 is
the same pit as Chapter 1, and the macro ash of Chapters 3 and 4 is that same
field photographed closer. Nothing is ever cut to — the camera only pushes in,
and at Chapter 5 pulls back out.

Per-chapter camera and light live in the `CH` table at the top of
`scenes.js` and are interpolated against a *fractional* chapter index, which is
what makes the ash-cold of Chapter 2 start creeping in during the back half of
Chapter 1.

### Chapter 4

`charge` is input-agnostic: hold and breath both resolve to a single 0–1
`drive` value before they reach the integrator, so a third input could be added
without touching anything below the input layer.

- Full charge: **2800ms** desktop, **2500ms** on coarse pointers.
- Decay on release: **45%** of charge rate — reluctant, never a snap.
- Floor: **0.12**. It never returns to cold; the ember keeps a little of what
  you gave it.
- Lock: **0.97**. Past this, input stops mattering. Everything contracts for
  120ms — a held breath — and only then does it ignite.
- Ignition blooms to `--bloom` and Chapter 5 emerges *out of* the
  over-exposure. The bloom **is** the transition and must never read as a cut.
- On mobile the hold is accepted anywhere in the lower 60% of the screen,
  because a thumb on the ember covers the thing you are asking them to watch.
- **It is a gate.** Scrolling, swiping or arrowing forward from Chapter 4 does
  nothing until the ember has ignited; the attempt just lifts and brightens
  the instructions. Once ignited, it stays open for the rest of the visit.
  The skip link and End key still bypass it, for accessibility.
- Its instructions are the one exception to the +2600ms rule: they arrive
  with the ember (~600ms after the words start), because a gate without a
  visible way through reads as a dead end.

**The microphone** is a progressive enhancement, offered as one small optional
line. It requests audio with `echoCancellation`, `noiseSuppression` and
`autoGainControl` all **off** — browsers treat a blow as noise and will
otherwise remove the entire interaction — then calibrates against the room for
900ms before trusting anything it hears. A blow is not a hold: about **120ms** of breath
above the room is enough to *catch* the ember, which then swells to ignition
on its own over ~1.1s. One short puff, not a three-second gale. If permission is refused or the room
is loud, the hold silently remains the whole interaction. There is no second
ask.

### Sound

Synthesised at runtime: filtered noise for crackle and breath, a low sine for
the swell, a shaped burst for ignition. No audio files, and the crackle density
and breath filter track charge continuously rather than triggering samples.

Default-muted, invited once at Chapter 1, never mentioned again. Note the
resistance beat: when the visitor first presses, the crackle drops to near
silence. The first feedback they get is the *absence* of sound.

---

## Swapping in real footage

The canvas is a stand-in, not a commitment. To use real video for a chapter,
add `data-src` to its `.chapter` element in `index.html`:

```html
<section class="chapter" id="ch1" data-src="assets/video/ch1.mp4">
```

The video fades over the canvas once it can play. The camera keeps running
underneath, so the grade and every transition are unaffected by which chapters
have footage and which do not — you can swap them in one at a time.

Shots wanted, per the brief:

| Chapter | Shot |
| --- | --- |
| 1 | Fire, full and alive, dark surroundings, close and warm |
| 2 | The same pit, cold — grey ash, no flame |
| 3–4 | Close-up ember glow. Chapter 4 wants it centred, small and dim |
| 4 | Ember-to-flame ignition for the payoff |
| 5 | Wide, people gathered around a full fire |
| 6 | A single face lit by firelight |

The introduction film on the main site goes at
`assets/video/introduction.mp4`; set it as the `src` on the video element in
the `#intro` section and the placeholder hides itself. Autoplay-on-scroll and
the sound control are already wired.

---

## What is real and what is placeholder

Real: the whole opening sequence, every interaction, the grade, the sound, the
nav, all layout and responsive behaviour, the reveal-on-scroll, the newsletter
validation.

Placeholder, and marked as such on the page itself:

- **The project / method copy** paraphrases the Vision and Human Foundation
  sections of the Business Plan, which was not supplied with the build brief.
- **The mission section** is deliberately thin. The Human Foundation content
  and the Ukrainian thread belong there; that material concerns real people and
  real circumstances, and inventing a version of it to fill the space would
  have been worse than leaving the space visible.
- **Voice Films** are four empty cards. Add the country/theme filter when the
  library is big enough to need one — a filter over four items is worse than no
  filter.
- **People** carries names and roles only.
- **The newsletter** is not connected to a provider and says so rather than
  pretending to have subscribed anyone.
- **Social links** point at `#`.

## Accessibility

- A skip link, first in tab order, jumps straight past the sequence.
- `prefers-reduced-motion` removes particles, tremble, the breathing ring and
  the drag hint, and shortens every transition. The hold interaction survives —
  it is the point of the page — it just loses its decoration.
- Space or Enter holds the ember; arrows and PageUp/PageDown move between
  chapters.
- Only the active chapter is exposed to assistive technology; the rest are
  `visibility: hidden`.

## Browser support

Modern evergreen browsers. Uses `Path2D`, canvas `globalCompositeOperation`
(`saturation`, `overlay`, `lighter`), Web Audio, Pointer Events and
`IntersectionObserver`. No polyfills.
