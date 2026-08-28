/* ==========================================================================
   Shared utilities
   Classic script, no build step — works straight off the filesystem.
   ========================================================================== */

window.TV = window.TV || {};

(function (TV) {
  "use strict";

  TV.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.matchMedia("(prefers-reduced-motion: reduce)")
    .addEventListener("change", function (e) { TV.reduced = e.matches; });

  TV.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  TV.lerp  = function (a, b, t) { return a + (b - a) * t; };
  TV.sat   = function (v) { return TV.clamp(v, 0, 1); };

  /* Smooth 0→1 with zero derivative at both ends. Used wherever a value has
     to arrive without a visible seam. */
  TV.smooth = function (t) { t = TV.sat(t); return t * t * (3 - 2 * t); };

  /* --- The heat ramp -------------------------------------------------------
     A blackbody curve. Real heat climbs deep red → orange → amber → white-gold
     as temperature rises, so the ember's hue walks this as it charges and
     walks back down as it cools. Nobody names why it feels right.
     ------------------------------------------------------------------------ */
  var STOPS = [
    [122,  46,  18],  /* coal  #7A2E12 */
    [196,  71,  27],  /* ember #C4471B */
    [232, 117,  43],  /* flame #E8752B */
    [242, 163,  60],  /* amber #F2A33C */
    [255, 208, 138],  /* gold  #FFD08A */
    [255, 243, 224]   /* bloom #FFF3E0 */
  ];

  TV.heat = function (t) {
    t = TV.sat(t) * (STOPS.length - 1);
    var i = Math.min(Math.floor(t), STOPS.length - 2);
    var f = t - i, a = STOPS[i], b = STOPS[i + 1];
    return [
      Math.round(a[0] + (b[0] - a[0]) * f),
      Math.round(a[1] + (b[1] - a[1]) * f),
      Math.round(a[2] + (b[2] - a[2]) * f)
    ];
  };

  TV.rgba = function (c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  };

  /* The ash pole. Faintly blue-lilac — real cooled ash is never neutral grey,
     and that slight coolness is the whole reason the ember reads hot. */
  TV.ASH = [138, 133, 127];
  TV.ASH_COOL = [92, 95, 99];
  TV.ASH_PALE = [201, 195, 189];

  /* --- Deterministic randomness -------------------------------------------
     Seeded so the ash bed is the same field every visit and, crucially, the
     same field across chapters 2, 3 and 4 — it is one photograph taken from
     progressively closer, never a new scene.
     ------------------------------------------------------------------------ */
  TV.rng = function (seed) {
    var s = seed >>> 0;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* --- Cubic bezier evaluation --------------------------------------------
     Same three curves as the CSS tokens, available to canvas work so motion
     stays consistent across the DOM and the scene.
     ------------------------------------------------------------------------ */
  function bezier(x1, y1, x2, y2) {
    function comp(t, a, b) {
      var u = 1 - t;
      return 3 * a * t * u * u + 3 * b * t * t * u + t * t * t;
    }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x, i;
      for (i = 0; i < 20; i++) {
        t = (lo + hi) / 2;
        if (comp(t, x1, x2) < x) lo = t; else hi = t;
      }
      return comp(t, y1, y2);
    };
  }

  TV.ease = {
    wake:   bezier(0.70, 0.00, 0.20, 1.00),
    settle: bezier(0.16, 1.00, 0.30, 1.00),
    ignite: bezier(0.70, 0.00, 0.84, 0.00)
  };

  /* --- One animation loop for the whole page ------------------------------- */
  var tasks = [], running = false, last = 0;

  function tick(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    for (var i = 0; i < tasks.length; i++) tasks[i](now, dt);
    if (running) requestAnimationFrame(tick);
  }

  TV.onFrame = function (fn) {
    tasks.push(fn);
    if (!running) { running = true; last = 0; requestAnimationFrame(tick); }
    return function () {
      var i = tasks.indexOf(fn);
      if (i > -1) tasks.splice(i, 1);
    };
  };

  /* Pause the loop when the tab is hidden — a fire nobody is watching should
     not be costing them battery. */
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
    } else if (!running && tasks.length) {
      running = true; last = 0; requestAnimationFrame(tick);
    }
  });

  /* --- DOM helpers ---------------------------------------------------------- */
  TV.$  = function (sel, root) { return (root || document).querySelector(sel); };
  TV.$$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* Splits an element's text into word spans for the catch-light reveal.
     Runs once, at boot, before anything is visible. */
  TV.splitWords = function (el) {
    if (el.dataset.split === "1") return;
    var text = el.textContent.trim();
    var parts = text.split(/(\s+)/);
    var frag = document.createDocumentFragment();
    var index = 0;
    parts.forEach(function (part) {
      if (!part.length) return;
      var span = document.createElement("span");
      if (/^\s+$/.test(part)) {
        span.className = "word word--space";
        span.textContent = part;
      } else {
        span.className = "word";
        span.textContent = part;
        span.style.setProperty("--wd", (index * 90) + "ms");
        index++;
      }
      frag.appendChild(span);
    });
    el.textContent = "";
    el.appendChild(frag);
    el.dataset.split = "1";
  };

  /* Sizes a canvas to its box, capped at 2× so a 3× phone doesn't render
     nine times the pixels for no visible gain. */
  TV.fitCanvas = function (canvas, ctx) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width * dpr));
    var h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: r.width, h: r.height, dpr: dpr };
  };
})(window.TV);
