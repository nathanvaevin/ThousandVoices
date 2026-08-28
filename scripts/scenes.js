/* ==========================================================================
   The Scene — one canvas, one camera, six chapters
   ==========================================================================
   Everything is drawn procedurally so the build is watchable today, with no
   footage. Chapters 1–4 share a single seeded ash field: the pit in Chapter 2
   is the same pit as Chapter 1, and the macro ash of Chapters 3 and 4 is that
   same field photographed closer. Nothing is ever cut to — the camera only
   pushes in, and at Chapter 5 pulls back out.

   To swap in real footage: add data-src="assets/video/ch1.mp4" to a .chapter
   element. The video fades over this canvas; the camera keeps running
   underneath so the grade and transitions are unaffected.
   ========================================================================== */

(function (TV) {
  "use strict";

  var TAU = Math.PI * 2;

  /* Per-chapter camera and light. Interpolated continuously against a
     fractional chapter index so a transition is a camera move, not a swap. */
  var CH = [
    /* 0 — The Fire      */ { cam: 1.00, fire: 1.00, fireW: 150, fireY: 0.87, ash: 0.24, cool: 0.10, ember: 0.00, figures: 0, smoke: 0.22, expo: 0.90 },
    /* 1 — The Ashes     */ { cam: 1.30, fire: 0.00, fireW: 150, fireY: 0.87, ash: 0.88, cool: 1.00, ember: 0.00, figures: 0, smoke: 0.55, expo: 0.76 },
    /* 2 — The Ember     */ { cam: 2.40, fire: 0.00, fireW:  95, fireY: 0.76, ash: 0.68, cool: 0.50, ember: 0.22, figures: 0, smoke: 0.16, expo: 0.78 },
    /* The ember is never fully out. Chapter 4 opens with a live coal already
       pulsing at 0.09 — it says "alive" before the copy does. */
    /* 3 — The Blow      */ { cam: 3.60, fire: 0.00, fireW:  85, fireY: 0.72, ash: 0.30, cool: 0.24, ember: 0.09, figures: 0, smoke: 0.06, expo: 0.66 },
    /* 4 — The Gathering */ { cam: 0.85, fire: 1.00, fireW: 175, fireY: 0.775, ash: 0.30, cool: 0.00, ember: 0.00, figures: 1, smoke: 0.18, expo: 1.00 },
    /* 5 — The Question  */ { cam: 1.60, fire: 0.80, fireW: 100, fireY: 0.90, ash: 0.18, cool: 0.00, ember: 0.00, figures: 0, smoke: 0.14, expo: 0.76 }
  ];

  var KEYS = ["cam", "fire", "fireW", "fireY", "ash", "cool", "ember", "figures", "smoke", "expo"];

  var Scene = {
    /* Written by ember.js — Chapter 4's ember is the visitor's, not ours. */
    charge: 0,
    phase: "idle",      /* idle | catch | ignite | done */
    ignitionT: 0,
    position: 0,
    ready: false
  };

  var cvs, ctx, W = 0, H = 0, DPR = 1;
  var lightBuf, lightCtx;        /* half-res buffer for the ember's rim-light */
  var texAsh, texWarm, TEX = 1024;
  var particles = [], sparks = [], smokePuffs = [];
  var figures = [];
  var p = {};                    /* the interpolated parameter set            */

  /* ---------------------------------------------------------------------- */
  /* Baked ash field                                                         */
  /* ---------------------------------------------------------------------- */

  function bakeAsh() {
    texAsh  = document.createElement("canvas");
    texWarm = document.createElement("canvas");
    texAsh.width = texAsh.height = texWarm.width = texWarm.height = TEX;
    var a = texAsh.getContext("2d");
    var b = texWarm.getContext("2d");
    var rand = TV.rng(20260828);

    /* Grain only — no large soft blobs. Anything low-frequency in this
       texture gets magnified three or four times by the camera push and
       reads as lens bokeh floating in front of the scene rather than ash
       lying on the ground.

       Each grain gets a highlight on its upper edge and a shadow beneath;
       that is what makes the warm pass read as rim-light rather than a wash
       of colour laid over the top. */
    var i, n = 34000;
    for (i = 0; i < n; i++) {
      var x = rand() * TEX, y = rand() * TEX;
      var r = 0.5 + Math.pow(rand(), 3.2) * 2.7;
      var v = 0.35 + rand() * 0.65;

      /* shadow */
      a.fillStyle = "rgba(18,14,12," + (0.38 * v).toFixed(3) + ")";
      a.beginPath(); a.ellipse(x, y + r * 0.42, r * 1.05, r * 0.72, 0, 0, TAU); a.fill();
      /* body */
      a.fillStyle = "rgba(" + TV.ASH.join(",") + "," + (0.44 * v).toFixed(3) + ")";
      a.beginPath(); a.ellipse(x, y, r, r * 0.78, 0, 0, TAU); a.fill();
      /* upper-edge highlight */
      a.fillStyle = "rgba(" + TV.ASH_PALE.join(",") + "," + (0.50 * v).toFixed(3) + ")";
      a.beginPath(); a.ellipse(x, y - r * 0.26, r * 0.72, r * 0.40, 0, 0, TAU); a.fill();

      /* The warm pass lights only the upper edges — grains catch the ember
         from above, exactly as they would around a real coal. */
      b.fillStyle = "rgba(242,163,60," + (0.42 * v).toFixed(3) + ")";
      b.beginPath(); b.ellipse(x, y - r * 0.28, r * 0.74, r * 0.42, 0, 0, TAU); b.fill();
      b.fillStyle = "rgba(196,71,27," + (0.20 * v).toFixed(3) + ")";
      b.beginPath(); b.ellipse(x, y + r * 0.10, r * 0.9, r * 0.6, 0, 0, TAU); b.fill();
    }

    /* The bed has a horizon. Without this the field reads as dust floating in
       front of the camera rather than ash lying on the ground — and once the
       camera pushes in past Chapter 2, the horizon leaves the frame entirely,
       which is exactly what happens when you put your face near a fire pit. */
    [a, b].forEach(function (c2) {
      c2.globalCompositeOperation = "destination-in";
      var mask = c2.createLinearGradient(0, 0, 0, TEX);
      mask.addColorStop(0.00, "rgba(0,0,0,0)");
      mask.addColorStop(0.45, "rgba(0,0,0,0)");
      mask.addColorStop(0.58, "rgba(0,0,0,0.90)");
      mask.addColorStop(0.70, "rgba(0,0,0,1)");
      mask.addColorStop(1.00, "rgba(0,0,0,1)");
      c2.fillStyle = mask;
      c2.fillRect(0, 0, TEX, TEX);
      c2.globalCompositeOperation = "source-over";
    });
  }

  function bakeFigures() {
    /* Seven people around the fire. Near figures are backlit silhouettes;
       far figures catch the light on the front of their bodies. Silhouettes,
       not faces — a rendered face would be the one uncanny thing in an
       otherwise honest frame. */
    var rand = TV.rng(4417);
    /* Composed as a real firelit circle: three in the near foreground,
       backlit and cropped by the bottom edge, and four seated across the
       fire catching the light on their fronts.
         x    — position as a fraction of width
         base — where the seat sits, as a fraction of height
         head — head radius as a fraction of the short edge */
    /* Far figures first so the near ones paint over them. */
    var spec = [
      { x: 0.168, base: 0.772, head: 0.043, near: false },
      { x: 0.312, base: 0.735, head: 0.033, near: false },
      { x: 0.688, base: 0.733, head: 0.032, near: false },
      { x: 0.836, base: 0.775, head: 0.044, near: false },
      { x: 0.098, base: 1.075, head: 0.088, near: true  },
      { x: 0.895, base: 1.115, head: 0.093, near: true  },
      { x: 0.288, base: 1.200, head: 0.104, near: true  }
    ];
    figures = spec.map(function (s) {
      return {
        x: s.x, base: s.base, head: s.head, near: s.near,
        phase: rand() * TAU,
        sway: 0.6 + rand() * 0.8,
        lean: (rand() - 0.5) * 0.085
      };
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Drawing                                                                 */
  /* ---------------------------------------------------------------------- */

  function drawAsh(now) {
    if (p.ash <= 0.005) return;
    /* Anchored on the ember, which is the world origin — that is what makes
       Chapters 2, 3 and 4 one photograph taken from progressively closer
       rather than three separate shots. */
    var cx = W / 2, cy = H * 0.68;
    var dw = Math.max(W, H) * 1.7 * p.cam;

    /* A very slow drift keeps the bed from feeling like wallpaper. */
    var dx = cx - dw / 2 + Math.sin(now / 26000) * 8 * p.cam;
    var dy = cy - dw / 2 + Math.cos(now / 31000) * 6 * p.cam;

    ctx.save();
    ctx.globalAlpha = p.ash * p.expo;
    ctx.drawImage(texAsh, dx, dy, dw, dw);

    /* The cool pole. Real cooled ash carries a faint blue-lilac cast; neutral
       grey reads dead rather than cold. Done with composite passes rather
       than ctx.filter, which is expensive enough per-frame to cost frames on
       a mid-range phone. Both passes run before the fire and ember are drawn,
       so only the ash is affected. */
    if (p.cool > 0.02) {
      ctx.globalCompositeOperation = "saturation";
      ctx.globalAlpha = p.cool * 0.85;
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = p.cool * 0.26;
      ctx.fillStyle = "rgb(" + TV.ASH_COOL.join(",") + ")";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();

    return { dx: dx, dy: dy, dw: dw };
  }

  function drawAshRimLight(bed, cx, cy, radius, amount) {
    /* The warm ash pass, masked to a radial falloff around the ember and
       composited additively. This is what makes the light look like it is
       coming FROM the ember rather than being painted on top of it. */
    if (!bed || amount <= 0.01 || radius <= 1) return;

    var bw = lightBuf.width, bh = lightBuf.height;
    var k = bw / W;   /* half-res buffer scale */

    lightCtx.setTransform(1, 0, 0, 1, 0, 0);
    lightCtx.clearRect(0, 0, bw, bh);
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.drawImage(texWarm, bed.dx * k, bed.dy * k, bed.dw * k, bed.dw * k);

    lightCtx.globalCompositeOperation = "destination-in";
    var g = lightCtx.createRadialGradient(cx * k, cy * k, 0, cx * k, cy * k, radius * k);
    g.addColorStop(0.00, "rgba(0,0,0,1)");
    g.addColorStop(0.45, "rgba(0,0,0,0.72)");
    g.addColorStop(1.00, "rgba(0,0,0,0)");
    lightCtx.fillStyle = g;
    lightCtx.fillRect(0, 0, bw, bh);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = TV.sat(amount);
    ctx.drawImage(lightBuf, 0, 0, W, H);
    ctx.restore();
  }

  function drawGlow(x, y, r, colour, alpha) {
    if (r <= 0 || alpha <= 0.002) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0.00, TV.rgba(colour, alpha));
    g.addColorStop(0.35, TV.rgba(colour, alpha * 0.42));
    g.addColorStop(1.00, TV.rgba(colour, 0));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* --- Fire ---------------------------------------------------------------- */

  function updateFire(now, dt) {
    var want = p.fire;
    if (want > 0.01 && !TV.reduced) {
      var target = Math.round(want * 260);
      var spawn = Math.min(10, Math.max(0, target - particles.length) * 0.3 + want * 3.5);
      for (var i = 0; i < spawn; i++) {
        if (particles.length > 300) break;
        /* Weighted toward the centre so the flame has a body and a taper
           rather than an even smear across the emitter. */
        var bias = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        var spread = bias * p.fireW;
        particles.push({
          x: W / 2 + spread,
          y: H * p.fireY + (Math.random() - 0.5) * 8,
          /* Particles converge as they climb — the taper of a real flame. */
          vx: (Math.random() - 0.5) * 14 - spread * 0.55,
          vy: -(90 + Math.random() * 160) * (0.6 + want * 0.6),
          life: 0,
          max: 0.6 + Math.random() * 1.0,
          r: 3 + Math.random() * 9,
          ph: Math.random() * TAU
        });
      }
    }

    for (var j = particles.length - 1; j >= 0; j--) {
      var q = particles[j];
      q.life += dt;
      if (q.life > q.max) { particles.splice(j, 1); continue; }
      q.vy *= (1 - dt * 0.55);
      q.vy -= 46 * dt;                                   /* buoyancy          */
      q.x += (q.vx + Math.sin(now / 520 + q.ph) * 26) * dt;
      q.y += q.vy * dt;
      q.vx *= (1 - dt * 0.8);
    }
  }

  function drawFire(now) {
    if (p.fire <= 0.01 && particles.length === 0) return;
    var x = W / 2, y = H * p.fireY, amt = p.fire * p.expo;

    /* Ambient wash — the light the fire throws into the room. Kept low: the
       whole sequence lives inside a narrow dim band, and a fire that lights
       the entire frame in Chapter 1 spends brightness the ember needs. */
    drawGlow(x, y - 20, Math.max(W, H) * 0.46 * (0.6 + p.fire * 0.5), TV.heat(0.20), 0.085 * amt);
    drawGlow(x, y - 10, p.fireW * 2.1, TV.heat(0.42), 0.16 * amt);

    /* The coal bed under the flame, breathing on its own. */
    var beds = 6;
    for (var i = 0; i < beds; i++) {
      var t = (i / (beds - 1)) - 0.5;
      var bx = x + t * p.fireW * 1.0;
      var pulse = 0.6 + 0.4 * Math.sin(now / (900 + i * 260) + i);
      drawGlow(bx, y + 5, 22 + pulse * 16, TV.heat(0.35 + pulse * 0.3), 0.26 * amt * pulse);
    }

    if (TV.reduced) {
      /* Static flame form — no particles, but still a fire. */
      for (var k = 0; k < 5; k++) {
        drawGlow(x + (k - 2) * p.fireW * 0.16, y - 30 - k * 22,
                 46 - k * 6, TV.heat(0.8 - k * 0.14), 0.26 * amt);
      }
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var j = 0; j < particles.length; j++) {
      var q = particles[j];
      var lf = q.life / q.max;
      /* Hottest at birth, cooling as it rises — heat leaves a flame from the
         top down, and the ramp does that for free. */
      var c = TV.heat(TV.sat(0.98 - lf * 1.05));
      var a = (1 - lf) * (1 - lf) * 0.22 * amt;
      var r = q.r * (0.55 + lf * 1.15);
      var g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, TV.rgba(c, a));
      g.addColorStop(1, TV.rgba(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* --- Smoke --------------------------------------------------------------- */

  function updateSmoke(now, dt) {
    if (p.smoke > 0.02 && !TV.reduced && smokePuffs.length < 26 && Math.random() < p.smoke * 1.6 * dt * 12) {
      smokePuffs.push({
        x: W / 2 + (Math.random() - 0.5) * p.fireW * 1.4,
        y: H * p.fireY,
        vy: -(8 + Math.random() * 16),
        r: 30 + Math.random() * 70,
        life: 0, max: 4 + Math.random() * 4,
        ph: Math.random() * TAU
      });
    }
    for (var i = smokePuffs.length - 1; i >= 0; i--) {
      var s = smokePuffs[i];
      s.life += dt;
      if (s.life > s.max) { smokePuffs.splice(i, 1); continue; }
      s.y += s.vy * dt;
      s.x += Math.sin(now / 2400 + s.ph) * 9 * dt;
      s.r += 14 * dt;
    }
  }

  function drawSmoke() {
    if (!smokePuffs.length) return;
    ctx.save();
    for (var i = 0; i < smokePuffs.length; i++) {
      var s = smokePuffs[i];
      var lf = s.life / s.max;
      var a = Math.sin(lf * Math.PI) * 0.055 * p.smoke;
      var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, "rgba(150,146,142," + a.toFixed(4) + ")");
      g.addColorStop(1, "rgba(150,146,142,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* --- The gathering ------------------------------------------------------- */

  function drawFigures(now, near) {
    if (p.figures <= 0.01) return;
    var unit = Math.min(W, H);

    ctx.save();
    ctx.globalAlpha = p.figures;

    figures.filter(function (f) { return f.near === near; }).forEach(function (f) {
      var breathe = Math.sin(now / (2600 * f.sway) + f.phase);
      var headR = f.head * unit;
      var px = f.x * W;
      var py = f.base * H;
      var tilt = f.lean + breathe * 0.010;

      /* Seated proportions, anchored at the seat. Sloped shoulders and a
         neck notch are the whole difference between a person and a bollard. */
      var torsoH = headR * 3.15;
      var shoulderW = headR * 3.25;
      var hipW = headR * 3.05;
      var neckW = headR * 0.58;
      var headCY = -(torsoH + headR * 0.30 + headR * 0.88);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tilt);

      /* Torso and head as one path, filled once. Two overlapping fills would
         leave a seam at the neck, and unclipped light would spill past the
         silhouette and turn each person into a glowing egg. */
      var silhouette = new Path2D();
      silhouette.moveTo(-hipW / 2, headR * 0.6);
      silhouette.quadraticCurveTo(-hipW / 2 - headR * 0.12, -torsoH * 0.42, -shoulderW / 2, -torsoH * 0.86);
      silhouette.quadraticCurveTo(-shoulderW * 0.42, -torsoH * 1.02, -neckW, -torsoH);
      silhouette.lineTo(neckW, -torsoH);
      silhouette.quadraticCurveTo(shoulderW * 0.42, -torsoH * 1.02, shoulderW / 2, -torsoH * 0.86);
      silhouette.quadraticCurveTo(hipW / 2 + headR * 0.12, -torsoH * 0.42, hipW / 2, headR * 0.6);
      silhouette.closePath();
      var head = new Path2D();
      head.ellipse(0, headCY, headR * 0.74, headR * 0.88, 0, 0, TAU);
      silhouette.addPath(head);

      ctx.fillStyle = f.near ? "#0A0705" : "#130C09";
      ctx.fill(silhouette);

      /* Firelight, clipped to the body. Near figures are backlit, so only
         their inward edge catches anything. Far figures face us across the
         fire, so the light lands on their fronts. */
      ctx.save();
      ctx.clip(silhouette);
      ctx.globalCompositeOperation = "lighter";
      if (f.near) {
        var edge = f.x < 0.5 ? 1 : -1;            /* the edge facing the fire */
        var g = ctx.createLinearGradient(edge * shoulderW * 0.52, 0, edge * shoulderW * 0.26, 0);
        g.addColorStop(0.00, "rgba(232,117,43,0.30)");
        g.addColorStop(0.45, "rgba(196,71,27,0.07)");
        g.addColorStop(1.00, "rgba(196,71,27,0)");
        ctx.fillStyle = g;
        ctx.fillRect(-shoulderW, headCY - headR * 2, shoulderW * 2, torsoH + headR * 4);
      } else {
        var g2 = ctx.createRadialGradient(0, -torsoH * 0.5, 0, 0, -torsoH * 0.5, shoulderW * 0.9);
        g2.addColorStop(0.00, "rgba(242,163,60,0.40)");
        g2.addColorStop(0.50, "rgba(196,71,27,0.18)");
        g2.addColorStop(1.00, "rgba(122,46,18,0)");
        ctx.fillStyle = g2;
        ctx.fillRect(-shoulderW, headCY - headR * 2, shoulderW * 2, torsoH + headR * 4);
        /* the warm crescent along the crown */
        var g3 = ctx.createLinearGradient(0, headCY - headR, 0, headCY + headR * 0.2);
        g3.addColorStop(0, "rgba(255,208,138,0.34)");
        g3.addColorStop(1, "rgba(255,208,138,0)");
        ctx.fillStyle = g3;
        ctx.fillRect(-headR, headCY - headR, headR * 2, headR * 1.4);
      }
      ctx.restore();
      ctx.restore();
    });

    ctx.restore();
  }

  /* --- The ember ----------------------------------------------------------- */

  function updateSparks(now, dt, level, rising) {
    if (TV.reduced) return;
    var x = W / 2, y = H * 0.68;

    /* Sparse. Two or three at first. A fountain reads as a video game; a few
       single sparks peeling off the top edge read as real. */
    if (rising && level > 0.3) {
      var rate = (level - 0.3) / 0.7;
      if (Math.random() < rate * 0.62) {
        var n = 1 + Math.floor(rate * 2.2);
        for (var i = 0; i < n; i++) spawnSpark(x, y, rate);
      }
    }
    if (Scene.phase === "ignite" && Scene.ignitionT < 160) {
      for (var k = 0; k < 4; k++) spawnSpark(x, y, 1);
    }

    for (var j = sparks.length - 1; j >= 0; j--) {
      var s = sparks[j];
      s.life += dt;
      /* Sparks already in flight always live out their lives. Deleting
         particles the moment input stops is the classic tell of a cheap build. */
      if (s.life > s.max) { sparks.splice(j, 1); continue; }
      s.vy *= (1 - dt * 1.15);
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(now / 380 + s.ph) * 13) * dt;
    }
  }

  function spawnSpark(x, y, hot) {
    if (sparks.length > 80) return;
    sparks.push({
      x: x + (Math.random() - 0.5) * 26 * (0.4 + hot),
      y: y - Math.random() * 8,
      vy: -(24 + Math.random() * 58) * (0.45 + hot),
      vx: (Math.random() - 0.5) * 13,
      ph: Math.random() * TAU,
      life: 0,
      max: 0.9 + Math.random() * 1.6,
      r: 0.8 + Math.random() * 1.7
    });
  }

  function drawSparks() {
    if (!sparks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var lf = 1 - s.life / s.max;
      var c = TV.heat(0.55 + 0.45 * lf);
      ctx.fillStyle = TV.rgba(c, lf * lf * 0.95);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (0.5 + lf * 0.9), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEmber(now, bed) {
    /* Chapter 2 shows a faint baseline ember; Chapter 3 hands it to the
       visitor entirely. */
    var level = Math.max(p.ember, Scene.charge);
    if (level <= 0.004 && Scene.phase === "idle") return;

    var x = W / 2, y = H * 0.68;
    var contract = 1;
    if (Scene.phase === "catch") contract = 1 - 0.20 * TV.sat(Scene.ignitionT / 120);

    var vis = level;
    var light = TV.ease.ignite(vis) * contract;
    var colour = TV.heat(vis);

    /* At rest the ember pulses on its own — a 4.5s cycle, ±8%. It says alive
       before any copy does, and it is the single most important detail in the
       chapter. */
    var restPulse = 1;
    if (Scene.phase === "idle" && vis < 0.2 && !TV.reduced) {
      restPulse = 1 + 0.08 * Math.sin(now / 716);
    }

    var core = (7 + 30 * Math.pow(vis, 0.8)) * contract * restPulse;
    /* Light outruns the object — radius grows faster than the core, which is
       what fire actually does. */
    var radius = (46 + 300 * Math.pow(vis, 1.4)) * contract;

    if (Scene.phase === "ignite") {
      var q = TV.sat(Scene.ignitionT / 200);
      core = 37 * (1 + 7 * q * q);
      radius = 346 * (1 + 3.2 * q);
      colour = TV.heat(1);
      light = 1;
    }

    /* The room wakes up: ash grains near the coal catch the light on their
       upper edges. The visitor discovers the space by lighting it. */
    drawAshRimLight(bed, x, y, radius * 1.15, TV.sat(light * 1.25 + p.ember * 0.6));

    drawGlow(x, y, radius, colour, 0.30 + 0.55 * light);
    drawGlow(x, y, radius * 0.34, TV.heat(TV.sat(vis + 0.22)), 0.45 + 0.5 * light);

    /* The core itself. */
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x, y, 0, x, y, core);
    g.addColorStop(0.00, TV.rgba(TV.heat(TV.sat(vis + 0.3)), 0.98));
    g.addColorStop(0.50, TV.rgba(colour, 0.82));
    g.addColorStop(1.00, TV.rgba(colour, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, core, 0, TAU); ctx.fill();
    ctx.restore();

    /* Heat shimmer above the coal once the room starts responding. Tiny
       detail, disproportionate credibility. */
    if (!TV.reduced && vis > 0.5 && Scene.phase === "idle") {
      var amt = (vis - 0.5) / 0.5;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var i = 0; i < 5; i++) {
        var sy = y - 26 - i * 22;
        var sx = x + Math.sin(now / 300 + i * 1.7) * 7 * amt;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 30 + i * 9);
        sg.addColorStop(0, TV.rgba(TV.heat(0.62), 0.035 * amt));
        sg.addColorStop(1, TV.rgba(TV.heat(0.62), 0));
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 30 + i * 9, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Frame                                                                   */
  /* ---------------------------------------------------------------------- */

  var lastLevel = 0;

  function frame(now, dt) {
    if (!Scene.ready) return;

    var m = TV.fitCanvas(cvs, ctx);
    if (m.w !== W || m.h !== H || m.dpr !== DPR) {
      W = m.w; H = m.h; DPR = m.dpr;
      lightBuf.width  = Math.max(1, Math.round(W * 0.5));
      lightBuf.height = Math.max(1, Math.round(H * 0.5));
    }

    /* Interpolate the camera against the fractional chapter index. */
    var pos = TV.clamp(Scene.position, 0, CH.length - 1);
    var i0 = Math.floor(pos), i1 = Math.min(i0 + 1, CH.length - 1);
    var t = TV.smooth(pos - i0);
    for (var k = 0; k < KEYS.length; k++) {
      var key = KEYS[k];
      p[key] = TV.lerp(CH[i0][key], CH[i1][key], t);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#140D0A";
    ctx.fillRect(0, 0, W, H);

    var bed = drawAsh(now);

    updateSmoke(now, dt);
    updateFire(now, dt);

    var level = Math.max(p.ember, Scene.charge);
    var rising = level > lastLevel + 0.0001;
    lastLevel = level;
    updateSparks(now, dt, level, rising);

    /* Depth order: the people across the fire, then the fire, then the people
       between us and it. Drawing the fire in front of the far figures is what
       puts the circle around it rather than behind it. */
    drawFigures(now, false);
    drawFire(now);
    drawFigures(now, true);
    drawEmber(now, bed);
    drawSparks();
    drawSmoke();

    if (Scene.phase === "catch" || Scene.phase === "ignite") Scene.ignitionT += dt * 1000;
  }

  /* ---------------------------------------------------------------------- */

  Scene.init = function (canvas) {
    cvs = canvas;
    ctx = cvs.getContext("2d", { alpha: false });
    lightBuf = document.createElement("canvas");
    lightBuf.width = 640; lightBuf.height = 360;
    lightCtx = lightBuf.getContext("2d");
    bakeAsh();
    bakeFigures();
    Scene.ready = true;
    TV.onFrame(frame);
  };

  /* Called by the chapter controller with a fractional index so a transition
     reads as one camera move rather than a cut between two shots. */
  Scene.setPosition = function (pos) { Scene.position = pos; };

  Scene.beginCatch = function () { Scene.phase = "catch"; Scene.ignitionT = 0; };
  Scene.beginIgnite = function () { Scene.phase = "ignite"; Scene.ignitionT = 0; };
  Scene.resetPhase = function () { Scene.phase = "idle"; Scene.ignitionT = 0; };

  TV.Scene = Scene;
})(window.TV);
