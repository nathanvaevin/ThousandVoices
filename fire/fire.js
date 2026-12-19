/* ==========================================================================
   Imago Solis — the digital fire invitation
   ==========================================================================
   One file, no dependencies. In order: the typewriter, the three chapters,
   the living fire, the contact exchange, the card.
   ========================================================================== */

(() => {
  "use strict";

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 60) : ms));
  const show = (sel) => { const el = typeof sel === "string" ? $(sel) : sel; if (el) el.classList.add("is-in"); };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------------------------------------------------------------------- */
  /* The typewriter                                                          */
  /* ----------------------------------------------------------------------
     Every character is laid out from the start and only made visible, so a
     line never reflows as it is typed. The caret is drawn on the trailing
     edge of the newest character. Screen readers get the whole line at once. */

  function prepType(el) {
    const text = el.textContent.trim().replace(/\s+/g, " ");
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = text;
    const vis = document.createElement("span");
    vis.setAttribute("aria-hidden", "true");
    const chars = [];
    text.split(" ").forEach((word, i, all) => {
      const w = document.createElement("span");
      w.className = "w";
      for (const ch of word) {
        const c = document.createElement("span");
        c.className = "c";
        c.textContent = ch;
        w.appendChild(c);
        chars.push(c);
      }
      vis.appendChild(w);
      if (i < all.length - 1) vis.appendChild(document.createTextNode(" "));
    });
    el.textContent = "";
    el.append(sr, vis);
    el.classList.add("tw");
    el._chars = chars;
  }

  async function type(el, speed = 36) {
    const cs = el._chars;
    if (!cs || el._typed) return;
    el._typed = true;
    if (reduced) { cs.forEach((c) => c.classList.add("on")); return; }
    for (let i = 0; i < cs.length; i++) {
      if (i) cs[i - 1].classList.remove("caret");
      cs[i].classList.add("on", "caret");
      const pause = /[.,?—]/.test(cs[i].textContent) ? 240 : 0;
      await new Promise((r) => setTimeout(r, speed * (0.55 + Math.random() * 0.9) + pause));
    }
    const last = cs[cs.length - 1];
    last.classList.add("caret-out");
    setTimeout(() => last.classList.remove("caret", "caret-out"), 1600);
  }

  $$("[data-type]").forEach(prepType);

  /* ---------------------------------------------------------------------- */
  /* The chapters                                                            */
  /* ---------------------------------------------------------------------- */

  const scroller = $("#chapters");
  const chapters = $$(".chapter");
  const ran = {};

  const run = {
    async 1() {
      $("#logo").classList.add("is-built");
      await wait(2700);
      show("#wordmark");
      await wait(900);
      await type($("#tagline"), 44);
      show("#rule");
      await wait(500);
      show("#ch1 .afford");
    },
    async 2() {
      await wait(900);                       /* let the fire arrive first */
      await type($("#h-invite"), 46);
      await wait(250);
      show("#lede-invite");
      await wait(1100);
      show("#whisper-invite");
      await wait(700);
      show("#ch2 .afford");
    },
    async 3() {
      await wait(500);
      await type($("#h-connect"), 38);
      await wait(200);
      show("#lede-connect");
      await wait(500);
      show("#cta");
    }
  };

  function setChapter(n) {
    document.body.dataset.ch = n;
    chapters.forEach((c) => c.classList.toggle("is-active", c.dataset.ch === String(n)));
    if (!ran[n]) { ran[n] = true; run[n](); }
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setChapter(Number(e.target.dataset.ch)); });
    }, { root: scroller, threshold: 0.55 });
    chapters.forEach((c) => io.observe(c));
  }

  function goTo(id, smooth = true) {
    const el = document.getElementById(id);
    if (el) scroller.scrollTo({ top: el.offsetTop, behavior: smooth && !reduced ? "smooth" : "auto" });
  }
  $$("[data-next]").forEach((b) => b.addEventListener("click", () => goTo(b.dataset.next)));

  /* ---------------------------------------------------------------------- */
  /* The fire                                                                */
  /* ----------------------------------------------------------------------
     A photograph, kept honest. Three things make it live: the flame region is
     redrawn every frame in thin rows that sway harder the higher they sit;
     a warm glow breathes over it on a noise curve; and sparks leave the top
     of the flame and wander upward. Nothing loops visibly. */

  const fireEl = $("#fire");
  const fireImg = $("#fire-img");
  const warp = $("#fire-warp");
  const wctx = warp.getContext("2d");
  const glow = $("#fire-glow");
  const BOX = { x: 392, y: 226, w: 176, h: 220 };   /* flame region, source px */
  const BASE = 432;                                  /* where flame meets ground */
  let mask = null;

  function drawFlame(t) {
    if (!fireImg.complete || !fireImg.naturalWidth) return;
    const W = warp.width, H = warp.height, k = W / BOX.w;
    wctx.globalCompositeOperation = "source-over";
    wctx.clearRect(0, 0, W, H);
    /* The whole flame stretches and shortens a little, about its base. */
    const stretch = 1 + 0.035 * Math.sin(t * 5.1) + 0.022 * Math.sin(t * 8.3 + 1.2) + 0.018 * Math.sin(t * 2.2);
    for (let y = 0; y < BOX.h; y += 2) {
      const sy = BOX.y + y;
      let src = sy;
      let dx = 0;
      if (sy < BASE) {
        const up = Math.min(1, (BASE - sy) / 150);       /* 0 at the base, 1 at the tip */
        src = BASE - (BASE - sy) / stretch;
        dx = up * up * 6 * (
          0.55 * Math.sin(sy * 0.05 + t * 2.6) +
          0.30 * Math.sin(sy * 0.12 + t * 4.4 + 1.7) +
          0.15 * Math.sin(t * 1.15)
        );
      }
      wctx.drawImage(fireImg, BOX.x, src, BOX.w, 2, dx * k, y * k, W, 2 * k + 0.6);
    }
    if (!mask) {
      mask = wctx.createRadialGradient(W * 0.49, H * 0.61, W * 0.2, W * 0.49, H * 0.61, W * 0.5);
      mask.addColorStop(0, "rgba(0,0,0,1)");
      mask.addColorStop(1, "rgba(0,0,0,0)");
    }
    wctx.globalCompositeOperation = "destination-in";
    wctx.fillStyle = mask;
    wctx.fillRect(0, 0, W, H);
  }

  /* --- Sparks ------------------------------------------------------------- */
  const sp = $("#sparks");
  const sctx = sp.getContext("2d");
  let SW = 0, SH = 0, dpr = 1, fireRect = null, rectAge = 0;
  const parts = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    SW = window.innerWidth; SH = window.innerHeight;
    sp.width = Math.round(SW * dpr); sp.height = Math.round(SH * dpr);
    fireRect = null;
  }
  window.addEventListener("resize", resize);
  resize();

  function spawn(fromFire) {
    const r = Math.random;
    if (fromFire && fireRect) {
      const fx = fireRect.left + fireRect.width * 0.502;
      const fy = fireRect.top + fireRect.height * 0.56;
      const fw = fireRect.width * 0.07;
      parts.push({
        x: fx + (r() - 0.5) * fw, y: fy - r() * fireRect.height * 0.08,
        vx: (r() - 0.5) * 16, vy: -(34 + r() * 78),
        life: 0, max: 1.3 + r() * 2.4, size: 0.5 + r() * 1.1, seed: r() * 100, a: 0.95
      });
    } else {
      parts.push({
        x: r() * SW, y: SH + 8,
        vx: (r() - 0.5) * 8, vy: -(14 + r() * 26),
        life: 0, max: 5 + r() * 6, size: 0.4 + r() * 0.9, seed: r() * 100, a: 0.5
      });
    }
  }

  function drawSparks(t, dt, fireOn) {
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, SW, SH);
    const rate = fireOn ? 15 : 2.4;                    /* per second */
    if (Math.random() < rate * dt && parts.length < 90) spawn(fireOn);
    sctx.globalCompositeOperation = "lighter";
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.max || p.y < -10) { parts.splice(i, 1); continue; }
      p.vx += Math.sin(t * 1.7 + p.seed) * 22 * dt;
      p.vy *= 1 - 0.12 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.life / p.max;
      const alpha = Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.15)), 0.6) * p.a;
      const g = Math.round(208 - 110 * k), b = Math.round(138 - 110 * k);
      sctx.fillStyle = "rgba(255," + g + "," + b + "," + alpha.toFixed(3) + ")";
      sctx.beginPath();
      sctx.arc(p.x, p.y, p.size * (1 - k * 0.4), 0, 6.283);
      sctx.fill();
    }
  }

  /* --- One loop for everything -------------------------------------------- */
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const t = now / 1000;
    const fireOn = document.body.dataset.ch !== "1";

    if (fireOn) {
      drawFlame(t);
      const n = 0.5 + 0.22 * Math.sin(t * 3.1) + 0.16 * Math.sin(t * 7.3 + 0.6) + 0.12 * Math.sin(t * 12.9 + 2.1);
      glow.style.opacity = (0.42 + 0.5 * n).toFixed(3);
      /* The fire eases between sizes, so keep re-reading where it is. */
      if (!fireRect || (rectAge += dt) > 0.2) { fireRect = fireEl.getBoundingClientRect(); rectAge = 0; }
    }
    drawSparks(t, dt, fireOn);
  }
  if (!reduced) requestAnimationFrame(frame);

  /* ---------------------------------------------------------------------- */
  /* The exchange                                                            */
  /* ---------------------------------------------------------------------- */

  const sheet = $("#sheet");
  const form = $("#guest-form");
  const submitBtn = $("#submit");
  const errorEl = $("#form-error");
  const anyway = $("#card-anyway");
  const PENDING = "imago-fire-pending";
  let busy = false;

  function openLayer(el) {
    el.hidden = false;
    document.body.classList.add("is-over");
    void el.offsetWidth;                     /* so the fade runs from zero */
    el.classList.add("is-open");
    el.scrollTop = 0;
  }
  function closeLayer(el) {
    el.classList.remove("is-open");
    setTimeout(() => {
      el.hidden = true;
      if (sheet.hidden && cardScene.hidden) document.body.classList.remove("is-over");
    }, 560);
  }

  $("#open-sheet").addEventListener("click", () => {
    openLayer(sheet);
    /* Must happen inside the tap, or iOS will not raise the keyboard. */
    try { $("#f-name").focus({ preventScroll: true }); } catch (e) {}
  });
  $("#close-sheet").addEventListener("click", () => closeLayer(sheet));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!sheet.hidden) closeLayer(sheet);
    else if (!cardScene.hidden) closeLayer(cardScene);
  });

  function fail(msg, field) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
    if (field) { field.classList.add("is-invalid"); field.focus(); }
  }
  form.addEventListener("input", (e) => {
    e.target.classList.remove("is-invalid");
    errorEl.hidden = true;
  });

  /* Where a guest is saved. Two stores, used together when both are set up
     in config.js, and a guest counts as saved when either one accepts them:

       Supabase  — the `leave_details` function, which feeds the guest book.
                   The key in config.js is the public one: calling this
                   function is the only thing it can do, and it answers
                   nothing back.
       Inbox     — each guest is emailed to `relayEmail` through FormSubmit.
                   No account, no database; the guest's own address is the
                   reply-to, so answering the email answers them. */
  const cfg = window.IMAGO_CONFIG || {};
  const hasSupabase = /^https?:\/\/.+/.test(cfg.supabaseUrl || "") && (cfg.supabaseAnonKey || "").length > 20;
  const hasRelay = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfg.relayEmail || "");

  async function post(url, headers, payload) {
    const ctl = "AbortController" in window ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, headers),
        body: JSON.stringify(payload),
        /* FormSubmit activates a form per referring address. Always send the
           bare site address, so every guest counts as the same form however
           they arrived (/fire, /fire/, with a tracking suffix…). */
        referrerPolicy: "origin",
        signal: ctl ? ctl.signal : undefined
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res;
    } finally {
      clearTimeout(timer);
    }
  }

  function toSupabase(guest) {
    return post(cfg.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/rpc/leave_details", {
      "apikey": cfg.supabaseAnonKey
    }, {
      guest_name: guest.name,
      guest_email: guest.email,
      guest_phone: guest.phone,
      source: guest.event,
      wants_invitation: guest.sunday_invitation
    });
  }

  async function toInbox(guest) {
    const res = await post("https://formsubmit.co/ajax/" + encodeURIComponent(cfg.relayEmail), { "Accept": "application/json" }, {
      _subject: "Around the fire — " + guest.name,
      _template: "table",
      _captcha: "false",
      name: guest.name,
      email: guest.email,                    /* becomes the reply-to */
      phone: guest.phone || "—",
      event: guest.event
    });
    /* It answers 200 even when it has not delivered — for instance before the
       address has been activated — so read what it actually says. */
    const out = await res.json().catch(() => ({}));
    if (String(out.success) !== "true") {
      const err = new Error(out.message || "Not delivered");
      /* Before the address is activated, every attempt makes FormSubmit send
         a NEW activation email and cancels the link in the last one. So this
         failure must never be retried automatically. */
      err.noRetry = /activat/i.test(out.message || "");
      throw err;
    }
  }

  async function send(guest) {
    const stores = [];
    if (hasSupabase) stores.push(toSupabase(guest));
    if (hasRelay) stores.push(toInbox(guest));
    /* With nowhere to save to, fail rather than report a success that kept nothing. */
    if (!stores.length) throw new Error("No store is configured");
    const results = await Promise.allSettled(stores);
    if (!results.some((r) => r.status === "fulfilled")) {
      const err = results[0].reason || new Error("Not saved");
      err.noRetry = results.some((r) => r.reason && r.reason.noRetry);
      throw err;
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const name = $("#f-name"), email = $("#f-email");
    name.value = name.value.trim();
    email.value = email.value.trim();
    if (!name.value) return fail("Tell us your name, so we know who to write to.", name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value)) return fail("That email address doesn’t look quite right.", email);

    /* A filled honeypot is a bot. Let it believe it worked. */
    if (form.elements["bot-field"].value) { closeLayer(sheet); openCard(false); return; }

    const guest = {
      name: name.value.slice(0, 200),
      email: email.value.slice(0, 320).toLowerCase(),
      phone: $("#f-phone").value.trim().slice(0, 40) || null,
      event: form.elements["event"].value,
      sunday_invitation: true
    };
    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";
    errorEl.hidden = true;

    try {
      try { await send(guest); }
      catch (first) {
        if (first.noRetry) throw first;
        await new Promise((r) => setTimeout(r, 1200));
        await send(guest);
      }
      store.del(PENDING);
      store.set("imago-fire-connected", "1");
      closeLayer(sheet);
      openCard(true);
    } catch (err) {
      /* A guest at a gala should never be left staring at an error. They get
         the card regardless; their details stay on this phone and are sent
         again, quietly, until they go through. The Sunday promise is only
         shown once they actually have. */
      store.set(PENDING, JSON.stringify(guest));
      closeLayer(sheet);
      openCard(false);
      if (!err.noRetry) keepTrying();
    } finally {
      busy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Exchange details";
    }
  });

  function flushPending() {
    let guest = null;
    try { guest = JSON.parse(store.get(PENDING)); } catch (e) { store.del(PENDING); }
    if (!guest || !guest.email) return;
    send(guest).then(() => {
      store.del(PENDING);
      store.set("imago-fire-connected", "1");
      clearInterval(retryTimer);
      cardScene.dataset.connected = "true";  /* now the promise is true */
    }).catch(() => {});
  }
  let retryTimer = null, retries = 0;
  function keepTrying() {
    clearInterval(retryTimer);
    retries = 0;
    retryTimer = setInterval(() => {
      if (++retries > 40 || !store.get(PENDING)) return clearInterval(retryTimer);
      flushPending();
    }, 8000);
  }
  window.addEventListener("online", flushPending);
  setTimeout(flushPending, 0);

  /* ---------------------------------------------------------------------- */
  /* The card                                                                */
  /* ---------------------------------------------------------------------- */

  const cardScene = $("#card-scene");
  const card = $("#card");
  const cardLogo = $("#card-logo");
  let cardRan = false;

  function flip(to) {
    const on = typeof to === "boolean" ? to : !card.classList.contains("is-flipped");
    card.classList.toggle("is-flipped", on);
    card.setAttribute("aria-pressed", String(on));
  }

  async function openCard(connected) {
    cardScene.dataset.connected = String(!!connected);
    openLayer(cardScene);
    if (cardRan) return;
    cardRan = true;

    await wait(350);
    cardLogo.classList.add("is-built");
    await wait(2300);
    cardLogo.classList.add("is-settled");
    await wait(1250);                        /* let it land before the words start */
    await type($("#h-thanks"), 34);
    show("#lede-thanks");
    await wait(450);
    show("#card-stage");
    await wait(500);
    show("#card-actions");
    readyCardPicture();
    await wait(1100);
    flip(true);                              /* show them it turns */
    await wait(500);
    show("#promise");
    show("#close-card");
  }

  /* The card as a moving picture, for their gallery. On a phone the share
     sheet offers "Save Image", which only opens straight from a tap, so the
     picture is fetched as soon as the card is shown. Anywhere else, and
     until it has arrived, the link simply downloads it. */
  const saveCard = $("#save-card");
  let cardPicture = null;
  function readyCardPicture() {
    if (cardPicture || !navigator.canShare || !window.matchMedia("(pointer: coarse)").matches) return;
    fetch(saveCard.href).then((r) => r.ok ? r.blob() : null).then((blob) => {
      if (blob) cardPicture = new File([blob], saveCard.getAttribute("download"), { type: "image/gif" });
    }).catch(() => {});
  }
  saveCard.addEventListener("click", (e) => {
    if (!cardPicture || !navigator.canShare({ files: [cardPicture] })) return;
    e.preventDefault();
    navigator.share({ files: [cardPicture] }).catch(() => {});
  });

  /* Tap, key, or a sideways swipe — all of them turn the card. */
  let down = null, swiped = false;
  card.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; swiped = false; });
  card.addEventListener("pointermove", (e) => {
    if (!down || swiped) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(e.clientY - down.y) * 1.4) { swiped = true; flip(); }
  });
  window.addEventListener("pointerup", () => { down = null; });
  card.addEventListener("click", () => { if (!swiped) flip(); swiped = false; });
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
  });

  $("#open-card").addEventListener("click", () => openCard(store.get("imago-fire-connected") === "1"));
  anyway.addEventListener("click", () => { closeLayer(sheet); openCard(false); });
  $("#close-card").addEventListener("click", () => closeLayer(cardScene));

  /* ---------------------------------------------------------------------- */
  /* Begin                                                                   */
  /* ---------------------------------------------------------------------- */

  function begin() {
    document.body.classList.add("is-ready");
    const hash = window.location.hash;
    if (hash === "#ch2" || hash === "#ch3") {
      goTo(hash.slice(1), false);
      setChapter(Number(hash.slice(3)));
    } else {
      setChapter(1);
    }
    if (hash === "#card") openCard(store.get("imago-fire-connected") === "1");
  }

  /* Wait for the type and the first logo layer — but never for long. A guest
     on gala wifi should see something within a second and a half. */
  const ready = [
    document.fonts && document.fonts.ready,
    $(".logo__arch").decode ? $(".logo__arch").decode().catch(() => {}) : null
  ];
  Promise.race([Promise.all(ready), new Promise((r) => setTimeout(r, 1500))]).then(begin);
})();
