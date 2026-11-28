/* ==========================================================================
   The chapter controller
   ==========================================================================
   Not CSS scroll-snap. Six mandatory-snap 100vh sections rubber-band against
   trackpad momentum and leave the visitor parked in partial states between
   chapters, which is exactly what would undo the one-continuous-camera-move
   ambition. Instead: intercept wheel, pointer and keys; one gesture equals
   one chapter; a locked 1000ms transition with an input cooldown.

   It also lets navigation hard-lock while the ember is being held — something
   native snap cannot do cleanly, and the single most important reason to own
   this behaviour rather than delegate it.
   ========================================================================== */

(function (TV) {
  "use strict";

  var S = { index: 0, locked: false, live: false, ignited: false };

  var COUNT = 6;
  var HINGE = 3;                         /* Chapter 4, zero-indexed */
  var DUR = TV.reduced ? 400 : 1000;

  /* The travelling grade. Interpolated against the same fractional position
     the camera uses, so the ash-cold of Chapter 2 begins creeping in during
     the back half of Chapter 1. The flame dies as you scroll — it is never
     cut away from. */
  var GRADE = [
    { c: [122,  46,  18], a: 0.10 },
    { c: [ 92,  95,  99], a: 0.55 },
    { c: [ 92,  95,  99], a: 0.26 },
    { c: [ 20,  13,  10], a: 0.34 },
    { c: [232, 117,  43], a: 0.16 },
    { c: [122,  46,  18], a: 0.20 }
  ];

  var seq, chapters, numeral, afford, grade, handoff, soundBtn;
  var pos = 0, from = 0, to = 0, animT = 0, animating = false;
  var timers = [], wheelAcc = 0, wheelCool = null, ptr = null;

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /* ---------------------------------------------------------------------- */

  function applyGrade(position) {
    var i0 = Math.floor(TV.clamp(position, 0, COUNT - 1));
    var i1 = Math.min(i0 + 1, COUNT - 1);
    var t = TV.smooth(position - i0);
    var a = GRADE[i0], b = GRADE[i1];
    var c = [
      Math.round(TV.lerp(a.c[0], b.c[0], t)),
      Math.round(TV.lerp(a.c[1], b.c[1], t)),
      Math.round(TV.lerp(a.c[2], b.c[2], t))
    ];
    grade.style.setProperty("--grade-tint", "rgb(" + c.join(",") + ")");
    grade.style.setProperty("--grade-amount", TV.lerp(a.a, b.a, t).toFixed(3));
  }

  function frame(now, dt) {
    if (!animating) return;
    animT += dt * 1000;
    var t = TV.sat(animT / DUR);
    pos = TV.lerp(from, to, TV.ease.settle(t));
    TV.Scene.setPosition(pos);
    applyGrade(pos);
    if (t >= 1) {
      animating = false;
      S.locked = false;
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Chapter arrival                                                         */
  /* ---------------------------------------------------------------------- */

  function enter(index, immediate) {
    var prev = chapters[S.index];
    var next = chapters[index];
    var isHinge = index === HINGE;

    clearTimers();
    numeral.classList.remove("is-shown");
    afford.classList.remove("is-shown");
    seq.classList.toggle("is-hinge", isHinge);

    if (prev && prev !== next) {
      prev.classList.add("is-leaving");
      prev.classList.remove("is-lit");
      later(function () {
        prev.classList.remove("is-active", "is-leaving");
      }, TV.reduced ? 200 : 600);
    }

    S.index = index;
    next.classList.add("is-active");
    next.classList.remove("is-leaving");

    /* The camera arrives, and then the words catch light. Starting the reveal
       partway into the move is what makes them feel lit BY the arrival rather
       than merely scheduled after it. */
    var textDelay = immediate ? 60 : (TV.reduced ? 120 : 340);
    later(function () { next.classList.add("is-lit"); }, textDelay);

    numeral.textContent = String(index + 1);
    if (!isHinge) {
      later(function () { numeral.classList.add("is-shown"); }, textDelay + 1200);
      /* Never show the affordance until they have finished reading. This is
         the single most valuable thing in the reference recording. */
      later(function () { afford.classList.add("is-shown"); }, textDelay + 2600);
    }

    TV.Audio.setChapter(index);

    if (isHinge) {
      TV.Ember.reset();
      TV.Ember.activate(function () { S.ignited = true; go(HINGE + 1, true); });
      /* Unlike every other chapter, the instruction arrives with the ember,
         not after the reading. This chapter is a gate — leaving the visitor
         without the way through, even for a couple of seconds, reads as a
         dead end. */
      later(showHinge, immediate ? 60 : textDelay + 600);
      TV.$("#hinge").classList.add("is-live");
    } else {
      TV.Ember.deactivate();
      TV.$("#breath-ring").classList.remove("is-shown", "is-breathing");
      TV.$("#hinge-instr").classList.remove("is-shown");
      TV.$("#hinge").classList.remove("is-live");
    }

    /* Sound is invited once, at Chapter 1, and never mentioned again. */
    if (index === 0) later(function () { soundBtn.classList.add("is-shown"); }, 4200);
  }

  function showHinge() {
    TV.$("#breath-ring").classList.add("is-shown", "is-breathing");
    TV.$("#hinge-instr").classList.add("is-shown");
  }

  /* Someone tried to move on without blowing. Don't move, don't scold —
     just make sure the way through is visible and draw the eye to it. */
  function nudgeHinge() {
    showHinge();
    var instr = TV.$("#hinge-instr");
    instr.classList.remove("is-nudged");
    void instr.offsetWidth;
    instr.classList.add("is-nudged");
  }

  /* ---------------------------------------------------------------------- */
  /* Navigation                                                              */
  /* ---------------------------------------------------------------------- */

  function go(index, fromIgnition) {
    if (!S.live) return;
    if (index < 0) return;

    if (index >= COUNT) { finish(); return; }
    if (index === S.index) return;

    /* The ember is a gate, not a suggestion. Nobody goes past Chapter 4 until
       they have brought the fire back — once they have, it stays open, so
       revisiting the chapter doesn't make them earn it twice. */
    if (S.index === HINGE && index > HINGE && !fromIgnition && !S.ignited) {
      nudgeHinge();
      return;
    }

    /* Nothing interrupts a held breath. */
    if (TV.Ember.holding && !fromIgnition) return;
    if (S.locked && !fromIgnition) return;

    S.locked = true;
    from = pos;
    to = index;
    animT = 0;
    animating = true;

    enter(index, false);
  }

  S.next = function () { go(S.index + 1); };
  S.prev = function () { go(S.index - 1); };

  /* --- The handoff ---------------------------------------------------------
     "Sitting around the fire…" — and the first time the visitor sees the name
     is here, after the myth, not before it. */
  function finish(skipped) {
    if (!S.live) return;
    S.live = false;
    S.locked = true;
    clearTimers();
    TV.Ember.deactivate();

    var line = TV.$("#handoff-line");
    chapters[S.index].classList.add("is-leaving");
    chapters[S.index].classList.remove("is-lit");
    numeral.classList.remove("is-shown");
    afford.classList.remove("is-shown");
    soundBtn.classList.remove("is-shown");

    /* Someone who asked to skip the sequence should not then have to sit
       through its closing line. */
    if (!skipped) {
      handoff.classList.add("is-shown");
      later(function () { line.classList.add("is-lit"); }, 500);
    }

    /* Compose the site underneath first, then dissolve the sequence away over
       it. Fading both at once double-exposes the handoff line across the
       site's own headline, which reads as a glitch rather than a transition. */
    var out = skipped ? 120 : (TV.reduced ? 1600 : 4200);
    later(function () {
      document.body.classList.remove("is-sequence");
      TV.Site.reveal();
    }, out);
    later(function () { seq.classList.add("is-dismissed"); }, out + 500);
    later(function () {
      seq.hidden = true;
      TV.Audio.disable();
    }, out + 1500);
  }

  /* --- Input --------------------------------------------------------------- */

  function onWheel(e) {
    if (!S.live) return;
    e.preventDefault();
    if (TV.Ember.holding) TV.Ember.cancelHold();
    if (S.locked) return;

    wheelAcc += e.deltaY;
    clearTimeout(wheelCool);
    /* Trackpads fire long inertial bursts. Accumulate to a threshold, act
       once, then ignore everything until the burst has actually stopped. */
    wheelCool = setTimeout(function () { wheelAcc = 0; }, 220);

    if (wheelAcc > 42) { wheelAcc = 0; S.next(); }
    else if (wheelAcc < -42) { wheelAcc = 0; S.prev(); }
  }

  function onPointerDown(e) {
    /* Gestures beginning inside the hold target belong to the ember; it
       decides for itself whether they are a press or a swipe. */
    if (S.index === HINGE && e.target.closest("#hinge-target")) { ptr = null; return; }
    ptr = { y: e.clientY, t: performance.now() };
  }

  function onPointerUp(e) {
    if (!ptr || !S.live) return;
    var dy = e.clientY - ptr.y;
    var dt = performance.now() - ptr.t;
    ptr = null;
    if (dt > 900 || Math.abs(dy) < 45) return;
    if (dy < 0) S.next(); else S.prev();
  }

  function onKey(e) {
    if (!S.live) return;
    /* Space is the hold, not a scroll — it never navigates. */
    switch (e.key) {
      case "ArrowDown": case "PageDown": e.preventDefault(); S.next(); break;
      case "ArrowUp":   case "PageUp":   e.preventDefault(); S.prev(); break;
      case "End":       e.preventDefault(); finish(true); break;
      default: break;
    }
  }

  /* ---------------------------------------------------------------------- */

  S.init = function () {
    seq      = TV.$("#sequence");
    chapters = TV.$$(".chapter");
    numeral  = TV.$("#seq-numeral");
    afford   = TV.$("#seq-afford");
    grade    = TV.$("#grade");
    handoff  = TV.$("#handoff");
    soundBtn = TV.$("#sound-toggle");

    /* Split every headline once, before anything is visible. */
    TV.$$("[data-words]").forEach(TV.splitWords);

    TV.Ember.init({
      onSwipe: function (dir) { if (dir > 0) S.next(); else S.prev(); }
    });

    seq.addEventListener("wheel", onWheel, { passive: false });
    seq.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    document.addEventListener("keydown", onKey);

    soundBtn.addEventListener("click", function () {
      var on = TV.Audio.toggle();
      soundBtn.classList.toggle("is-on", !!on);
      TV.$("#sound-label").textContent = on ? "Sound on" : "Sound off";
    });

    TV.$$("[data-skip-sequence]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); finish(true); });
    });

    document.body.classList.add("is-sequence");
    S.live = true;
    pos = 0; from = 0; to = 0;
    TV.Scene.setPosition(0);
    applyGrade(0);
    TV.onFrame(frame);
    enter(0, true);
  };

  /* Offered in the site footer — the myth is worth a second visit, and the
     ember behaves differently once you know what it does. */
  S.restart = function () {
    clearTimers();
    TV.Ember.reset();
    TV.Site.hide();
    seq.hidden = false;
    /* force reflow so the opacity transition runs from the hidden state */
    void seq.offsetWidth;
    seq.classList.remove("is-dismissed");
    handoff.classList.remove("is-shown");
    TV.$("#handoff-line").classList.remove("is-lit");
    chapters.forEach(function (c) { c.classList.remove("is-active", "is-lit", "is-leaving"); });
    document.body.classList.add("is-sequence");
    window.scrollTo(0, 0);
    S.index = 0; pos = 0; from = 0; to = 0;
    S.ignited = false;
    animating = false; S.locked = false; S.live = true;
    TV.Scene.setPosition(0);
    applyGrade(0);
    enter(0, true);
  };

  TV.Sequence = S;
})(window.TV);
