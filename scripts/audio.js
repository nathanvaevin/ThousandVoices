/* ==========================================================================
   Sound — fully synthesised, no audio files
   ==========================================================================
   Every sound here is generated at runtime: filtered noise for crackle and
   breath, a low sine for the swell, a shaped burst for ignition. That keeps
   the build asset-free and, more usefully, lets the crackle density and the
   breath filter track the ember's charge continuously instead of triggering
   fixed samples.

   Default-muted, invited once at Chapter 1, never nagged about again. The
   hold interaction is roughly forty percent poorer in silence — the swell is
   what makes 2.8 seconds of holding feel like effort — so the ask is worth
   making, once, quietly.
   ========================================================================== */

(function (TV) {
  "use strict";

  var A = {
    enabled: false,
    ready: false
  };

  var ctxA = null, master = null, noiseBuf = null;
  var breathSrc, breathFilter, breathGain;
  var subOsc, subGain;
  var roomSrc, roomFilter, roomGain;
  var crackleTimer = null;
  var charge = 0, chapter = 0;

  function makeNoise(seconds) {
    var len = Math.floor(ctxA.sampleRate * seconds);
    var buf = ctxA.createBuffer(1, len, ctxA.sampleRate);
    var d = buf.getChannelData(0);
    /* Pink-ish: a cheap one-pole cascade. Pure white noise reads as hiss;
       pink reads as air and fire. */
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    return buf;
  }

  function build() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctxA = new AC();

    master = ctxA.createGain();
    master.gain.value = 0;
    master.connect(ctxA.destination);

    noiseBuf = makeNoise(3);

    /* --- The breath itself: broadband air through an opening lowpass ------ */
    breathSrc = ctxA.createBufferSource();
    breathSrc.buffer = noiseBuf;
    breathSrc.loop = true;
    breathFilter = ctxA.createBiquadFilter();
    breathFilter.type = "lowpass";
    breathFilter.frequency.value = 320;
    breathFilter.Q.value = 0.6;
    breathGain = ctxA.createGain();
    breathGain.gain.value = 0;
    breathSrc.connect(breathFilter).connect(breathGain).connect(master);
    breathSrc.start();

    /* --- The swell: a low sine that rises with charge --------------------- */
    subOsc = ctxA.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.value = 44;
    subGain = ctxA.createGain();
    subGain.gain.value = 0;
    subOsc.connect(subGain).connect(master);
    subOsc.start();

    /* --- Room tone for the gathering -------------------------------------
       Deliberately not synthesised voices. A warm low bed reads honestly as
       "a room with people in it"; fake murmuring would be the one dishonest
       thing in an otherwise sincere frame. */
    roomSrc = ctxA.createBufferSource();
    roomSrc.buffer = noiseBuf;
    roomSrc.loop = true;
    roomFilter = ctxA.createBiquadFilter();
    roomFilter.type = "bandpass";
    roomFilter.frequency.value = 300;
    roomFilter.Q.value = 0.8;
    roomGain = ctxA.createGain();
    roomGain.gain.value = 0;
    roomSrc.connect(roomFilter).connect(roomGain).connect(master);
    roomSrc.start();

    A.ready = true;
    return true;
  }

  /* --- Crackle -------------------------------------------------------------
     Short filtered bursts at irregular intervals. Density and brightness both
     track charge, so as the ember catches the fire audibly gets closer-miked. */
  function crackle() {
    if (!A.enabled || !ctxA) return;

    var density = chapter === 0 ? 0.55
                : chapter === 4 ? 0.75
                : chapter === 5 ? 0.4
                : chapter === 3 ? 0.15 + charge * 0.9
                : 0.12;

    /* The resistance beat: when the visitor first presses, the crackle drops
       to near-silence, as though the room held its breath. The first feedback
       they get is the ABSENCE of sound. */
    if (chapter === 3 && charge > 0.005 && charge < 0.16) density *= 0.12;

    if (Math.random() < density) {
      var t = ctxA.currentTime;
      var src = ctxA.createBufferSource();
      src.buffer = noiseBuf;
      src.playbackRate.value = 0.7 + Math.random() * 1.1;
      var f = ctxA.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 900 + Math.random() * 2600 + charge * 900;
      f.Q.value = 3 + Math.random() * 8;
      var g = ctxA.createGain();
      var peak = (0.05 + Math.random() * 0.12) * (0.5 + density);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.13);
      src.connect(f).connect(g).connect(master);
      var off = Math.random() * 2.5;
      src.start(t, off, 0.25);
      src.stop(t + 0.3);
    }

    crackleTimer = setTimeout(crackle, 55 + Math.random() * 150);
  }

  /* --- Public ------------------------------------------------------------- */

  A.enable = function () {
    if (!A.ready && !build()) return false;
    if (ctxA.state === "suspended") ctxA.resume();
    A.enabled = true;
    master.gain.cancelScheduledValues(ctxA.currentTime);
    master.gain.setTargetAtTime(0.9, ctxA.currentTime, 0.4);
    if (!crackleTimer) crackle();
    A.setChapter(chapter);
    return true;
  };

  A.disable = function () {
    if (!A.ready) { A.enabled = false; return; }
    A.enabled = false;
    master.gain.cancelScheduledValues(ctxA.currentTime);
    master.gain.setTargetAtTime(0, ctxA.currentTime, 0.25);
    clearTimeout(crackleTimer);
    crackleTimer = null;
  };

  A.toggle = function () {
    if (A.enabled) { A.disable(); return false; }
    return A.enable();
  };

  A.setChapter = function (i) {
    chapter = i;
    if (!A.ready || !A.enabled) return;
    var t = ctxA.currentTime;
    /* The gathering is the only chapter with a room in it. */
    roomGain.gain.setTargetAtTime(i === 4 ? 0.10 : 0, t, 1.2);
    roomFilter.frequency.setTargetAtTime(i === 4 ? 420 : 300, t, 1.2);
  };

  /* Drives breath and swell continuously from the ember's charge. */
  A.setCharge = function (v) {
    charge = v;
    if (!A.ready || !A.enabled) return;
    var t = ctxA.currentTime;
    breathGain.gain.setTargetAtTime(v * 0.16, t, 0.06);
    breathFilter.frequency.setTargetAtTime(320 + v * v * 2400, t, 0.08);
    subGain.gain.setTargetAtTime(Math.pow(v, 2.4) * 0.30, t, 0.10);
    subOsc.frequency.setTargetAtTime(44 + v * 18, t, 0.3);
  };

  /* The held breath at 0.97 — everything drops out for 120ms. */
  A.holdBreath = function () {
    if (!A.ready || !A.enabled) return;
    var t = ctxA.currentTime;
    breathGain.gain.setTargetAtTime(0.01, t, 0.03);
    subGain.gain.setTargetAtTime(0.03, t, 0.03);
  };

  A.ignite = function () {
    if (!A.ready || !A.enabled) return;
    var t = ctxA.currentTime;

    /* The whumpf: a broadband burst through a filter that snaps open and
       closes again. */
    var src = ctxA.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.75;
    var f = ctxA.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(240, t);
    f.frequency.exponentialRampToValueAtTime(5200, t + 0.09);
    f.frequency.exponentialRampToValueAtTime(700, t + 0.9);
    var g = ctxA.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    src.connect(f).connect(g).connect(master);
    src.start(t); src.stop(t + 1.6);

    /* A low thump underneath it — the physical thud of catching. */
    var o = ctxA.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(96, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.5);
    var og = ctxA.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.42, t + 0.03);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(og).connect(master);
    o.start(t); o.stop(t + 1.2);

    /* The room arrives under the ignition — heard a half-second before it is
       seen. */
    roomGain.gain.setTargetAtTime(0.10, t + 0.25, 0.9);

    breathGain.gain.setTargetAtTime(0, t + 0.1, 0.5);
    subGain.gain.setTargetAtTime(0, t + 0.4, 0.7);
  };

  TV.Audio = A;
})(window.TV);
