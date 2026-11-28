/* ==========================================================================
   Chapter 4 — The Blow
   ==========================================================================
   The emotional hinge. The visitor causes the fire's return themselves.

   `charge` is deliberately input-agnostic. Hold and breath both resolve to a
   single 0–1 `drive` value before they touch the integrator, so the ember
   never knows or cares which one is feeding it — and a third input could be
   added without touching anything below the input layer.

   Hold is primary and always available. The microphone is a progressive
   enhancement: the line literally says "blow on it", and on a phone that can
   be true. If permission is refused, or the room is loud, the hold silently
   remains the whole interaction.
   ========================================================================== */

(function (TV) {
  "use strict";

  var E = {
    charge: 0,
    holding: false,
    phase: "idle",       /* idle | catch | ignite | done */
    active: false,       /* is Chapter 4 the live chapter               */
    micOn: false
  };

  /* Roughly one deliberate exhale. Under 2s there is no sense of effort and
     so no earned payoff; past 4s people release out of uncertainty, because
     nothing on screen promises an end. Mobile runs shorter — sustained
     touch-hold feels longer than mouse-hold, and thumb fatigue is real. */
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var CHARGE_MS = coarse ? 2500 : 2800;
  var DECAY_MS  = CHARGE_MS / 0.45;   /* decay at 45% of charge rate */
  var FLOOR     = 0.12;               /* it never returns to cold    */
  var LOCK      = 0.97;

  /* A breath is a different gesture from a hold. Asking someone to keep
     blowing for three seconds — and hard — feels silly. One short puff is
     enough: once ~120ms of breath has been heard, the ember catches and
     swells to ignition on its own. The breath lights it; the fire does the
     rest. */
  var BREATH_MS = 120;
  var CAUGHT_MS = 1100;

  var el = {};
  var touched = false, releases = 0, nudged = false;
  var phaseT = 0, drive = 0, blowDrive = 0, holdDrive = 0;
  var breathT = 0, caught = false;
  var onIgnite = null;
  var pointerStart = null;

  /* --- Microphone ---------------------------------------------------------- */
  var mic = { ctx: null, analyser: null, data: null, floor: 0, calibrating: false, stream: null };

  function lowBandEnergy() {
    if (!mic.analyser) return 0;
    mic.analyser.getByteFrequencyData(mic.data);
    /* Blowing across a microphone is broadband low-frequency turbulence, not
       a tone. Sum the bins under roughly 500 Hz — phone mics roll off the
       very bottom, so the band has to reach a little higher to hear them. */
    var nyquist = mic.ctx.sampleRate / 2;
    var top = Math.max(4, Math.floor((500 / nyquist) * mic.data.length));
    var sum = 0;
    for (var i = 1; i < top; i++) sum += mic.data[i];
    return sum / (top - 1) / 255;
  }

  function startMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micFailed("No microphone available");
      return;
    }
    el.micInvite.textContent = "Asking for the microphone…";
    navigator.mediaDevices.getUserMedia({
      audio: {
        /* All three must be off. Browsers treat a blow as noise and will
           helpfully remove the entire interaction if you let them. */
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    }).then(function (stream) {
      var AC = window.AudioContext || window.webkitAudioContext;
      mic.stream = stream;
      mic.ctx = new AC();
      var src = mic.ctx.createMediaStreamSource(stream);
      mic.analyser = mic.ctx.createAnalyser();
      mic.analyser.fftSize = 1024;
      mic.analyser.smoothingTimeConstant = 0.55;
      mic.data = new Uint8Array(mic.analyser.frequencyBinCount);
      src.connect(mic.analyser);

      /* Measure the room before trusting anything it says. */
      mic.calibrating = true;
      mic.floor = 0;
      var samples = 0, peak = 0;
      el.micInvite.textContent = "Listening to the room — hold still";
      var cal = setInterval(function () {
        var v = lowBandEnergy();
        peak = Math.max(peak, v);
        mic.floor += v; samples++;
      }, 40);

      setTimeout(function () {
        clearInterval(cal);
        mic.floor = samples ? (mic.floor / samples) : 0;
        mic.floor = Math.max(mic.floor, peak * 0.8);
        mic.calibrating = false;
        E.micOn = true;
        el.micInvite.hidden = true;
        el.instr.textContent = "Blow";
        el.hint.hidden = false;
        el.hint.textContent = "or hold";
      }, 900);
    }).catch(function () {
      micFailed();
    });
  }

  function micFailed(reason) {
    /* No apology, no retry nagging, no second ask. The hold was always the
       real interaction; the microphone was only ever a bonus. */
    el.micInvite.hidden = true;
    el.instr.textContent = "Hold to blow";
    if (reason) { el.hint.hidden = false; el.hint.textContent = reason; }
  }

  function stopMic() {
    if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); });
    if (mic.ctx) mic.ctx.close();
    mic.stream = null; mic.ctx = null; mic.analyser = null;
    E.micOn = false;
  }

  /* --- Input --------------------------------------------------------------- */

  function press(e) {
    if (!E.active || E.phase !== "idle") return;
    if (e && e.cancelable) e.preventDefault();
    E.holding = true;
    holdDrive = 1;
  }

  function release() {
    if (E.holding && E.charge < LOCK) releases++;
    E.holding = false;
    holdDrive = 0;
    pointerStart = null;
  }

  E.cancelHold = function () { E.holding = false; holdDrive = 0; pointerStart = null; };

  function onPointerDown(e) {
    pointerStart = { x: e.clientX, y: e.clientY };
    press(e);
  }

  function onPointerMove(e) {
    /* Press versus swipe. A finger that travels is trying to leave the
       chapter, not blow on it — hand it back to the chapter controller. */
    if (!pointerStart || !E.holding) return;
    var dy = e.clientY - pointerStart.y;
    if (Math.abs(dy) > 60) {
      E.cancelHold();
      if (E.onSwipe) E.onSwipe(dy < 0 ? 1 : -1);
    }
  }

  function onKeyDown(e) {
    if (!E.active) return;
    if (e.code === "Space" || e.key === " ") { e.preventDefault(); if (!E.holding) press(null); }
  }
  function onKeyUp(e) {
    /* Only swallow the key if we were actually using it. Space activates a
       focused button on keyup, so an unguarded preventDefault here would break
       every button on the main site. */
    if (!E.active && !E.holding) return;
    if (e.code === "Space" || e.key === " ") { e.preventDefault(); release(); }
  }

  /* --- Frame --------------------------------------------------------------- */

  function frame(now, dt) {
    if (!el.target) return;

    /* Resolve every input to one number before it reaches the integrator. */
    if (E.micOn && !mic.calibrating) {
      /* A fixed margin over the room, not a multiple of it — a multiple
         makes quiet rooms hair-trigger and loud ones need a shout. */
      var v = lowBandEnergy();
      var thresh = mic.floor + Math.max(0.035, mic.floor * 0.35);
      blowDrive = TV.sat((v - thresh) / 0.12);
      if (blowDrive < 0.08) blowDrive = 0;
      /* Leaky, so a puff that wavers still counts but stray clicks don't
         add up over time. */
      if (blowDrive > 0) breathT += dt * 1000;
      else breathT = Math.max(0, breathT - dt * 1000 * 0.5);
      if (E.active && E.phase === "idle" && breathT >= BREATH_MS) caught = true;
    } else {
      blowDrive = 0;
    }
    drive = Math.max(holdDrive, blowDrive);

    if (E.active && E.phase === "idle") {
      if (caught) {
        E.charge += dt * 1000 / CAUGHT_MS;
        touched = true;
      } else if (drive > 0) {
        E.charge += (dt * 1000 / CHARGE_MS) * drive;
        touched = true;
      } else {
        E.charge -= dt * 1000 / DECAY_MS;
      }
      E.charge = TV.clamp(E.charge, touched ? FLOOR : 0, 1);

      if (E.charge >= LOCK) {
        /* Past this point input no longer matters. The fire has taken over.
           Everything contracts for 120ms — a held breath, the inhale before
           the flame — and only then does it go. */
        E.phase = "catch";
        phaseT = 0;
        caught = false; breathT = 0;
        E.holding = false; holdDrive = 0;
        TV.Scene.beginCatch();
        TV.Audio.holdBreath();
      }
    } else if (E.phase === "catch") {
      phaseT += dt * 1000;
      if (phaseT >= 120) {
        E.phase = "ignite";
        phaseT = 0;
        TV.Scene.beginIgnite();
        TV.Audio.ignite();
        if (navigator.vibrate) { try { navigator.vibrate(18); } catch (err) {} }
      }
    } else if (E.phase === "ignite") {
      phaseT += dt * 1000;
      /* Chapter 5 is already behind the light. We do not advance to it — we
         come out of the over-exposure into it. */
      if (phaseT >= 200 && onIgnite) { var cb = onIgnite; onIgnite = null; cb(); }
      if (phaseT >= 900) {
        E.phase = "done";
        /* The ember has become Chapter 5's fire. Hand the charge back or it
           follows the camera into a chapter that has no ember in it. */
        E.charge = 0;
        TV.Scene.resetPhase();
      }
    }

    /* --- push state outward ------------------------------------------------ */
    TV.Scene.charge = E.charge;
    TV.Audio.setCharge(E.phase === "idle" ? E.charge : 0);

    /* The bloom outlives the chapter — by the time it is fading, the camera
       has already moved on, so this must run whether or not we are still the
       live chapter. */
    if (E.phase === "ignite") {
      var f = phaseT < 200 ? phaseT / 200 : Math.max(0, 1 - (phaseT - 200) / 700);
      el.bloom.style.opacity = (f * 0.96).toFixed(3);
    } else if (E.phase === "done") {
      el.bloom.style.opacity = 0;
    }

    if (!E.active) return;

    /* The metronome locks tight the instant input is acknowledged — the
       visitor must never get zero feedback, even during the resistance beat
       when nothing else has started happening yet. */
    if (E.charge > 0.004 || drive > 0 || caught) {
      el.ring.classList.remove("is-breathing");
      var dilate = E.charge > 0.85 ? 1 + (E.charge - 0.85) * 14 : 1;
      el.ring.style.transform = "scale(" + dilate.toFixed(3) + ")";
      el.ring.style.opacity = E.phase !== "idle" ? 0 : Math.max(0, 0.9 - E.charge * 1.1).toFixed(3);
    } else {
      el.ring.classList.add("is-breathing");
      el.ring.style.transform = "";
      el.ring.style.opacity = "";
    }

    /* The words step out of the way. Nothing competes with the light.
       Only touch these once there is actually charge — writing inline
       opacity at rest would clobber the affordance's own 800ms fade-in. */
    if (E.charge > 0.005) {
      if (el.copy) {
        el.copy.style.opacity = (1 - E.charge * 0.62).toFixed(3);
        el.copy.style.transform = "translateY(" + (-E.charge * 10).toFixed(1) + "px)";
      }
      el.instrWrap.style.opacity = TV.sat(1 - E.charge * 1.05).toFixed(3);
    } else if (el.copy && el.copy.style.opacity) {
      el.copy.style.opacity = "";
      el.copy.style.transform = "";
      el.instrWrap.style.opacity = "";
    }

    /* Tremble — the scene layer only, never the type. Shaking words looks
       cheap and costs legibility at exactly the wrong moment. */
    if (!TV.reduced && E.phase === "idle" && E.charge > 0.85) {
      var amp = ((E.charge - 0.85) / 0.12) * 1.5;
      el.scene.style.transform =
        "translate(" + ((Math.random() - 0.5) * amp).toFixed(2) + "px," +
                       ((Math.random() - 0.5) * amp).toFixed(2) + "px)";
    } else if (el.scene.style.transform) {
      el.scene.style.transform = "";
    }

    /* One gentle nudge, once, and only after two genuine attempts. No
       progress bar, no percentage, no encouragement. */
    if (!nudged && releases >= 2 && E.phase === "idle" && !E.micOn) {
      el.instr.textContent = "Keep holding";
      nudged = true;
    }
  }

  /* --- Public -------------------------------------------------------------- */

  E.init = function (opts) {
    el.target     = TV.$("#hinge-target");
    el.ring       = TV.$("#breath-ring");
    el.bloom      = TV.$("#bloom");
    el.scene      = TV.$("#scene");
    el.instrWrap  = TV.$("#hinge-instr");
    el.instr      = TV.$("#hinge-instr-text");
    el.hint       = TV.$("#hinge-hint");
    el.micInvite  = TV.$("#mic-invite");
    el.copy       = TV.$("#ch4 .chapter__copy");

    E.onSwipe = opts && opts.onSwipe;

    el.target.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);

    el.micInvite.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      startMic();
    });

    TV.onFrame(frame);
  };

  /* Called when Chapter 4 becomes the live chapter. */
  E.activate = function (igniteCallback) {
    E.active = true;
    onIgnite = igniteCallback;
  };

  E.deactivate = function () {
    E.active = false;
    E.cancelHold();
    if (E.micOn) stopMic();
  };

  E.reset = function () {
    E.charge = 0; E.phase = "idle"; phaseT = 0;
    touched = false; releases = 0; nudged = false;
    caught = false; breathT = 0;
    TV.Scene.charge = 0;
    TV.Scene.resetPhase();
    if (el.bloom) el.bloom.style.opacity = 0;
    if (el.instr) el.instr.textContent = "Hold to blow";
  };

  TV.Ember = E;
})(window.TV);
