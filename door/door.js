/* ==========================================================================
   Imago Solis: the door
   ==========================================================================
   Signs you in with Google and then asks the server for what is inside.
   Nothing of the inside is in this file or anywhere else on this site: the
   server checks who you are first, and checks again on every request.
   ========================================================================== */

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.IMAGO_CONFIG || {};
  const base = (cfg.supabaseUrl || "").replace(/\/+$/, ""), key = cfg.supabaseAnonKey || "";
  const SESSION = "imago-door", PKCE = "imago-door-pkce", APP = "imago-door-room";

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: lasts until the tab closes */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  let session = store.get(SESSION);

  /* --- What the door says -------------------------------------------------- */

  function show(line, { enter = false, leave = false } = {}) {
    $("room").hidden = true;
    $("room").replaceChildren();
    $("door").hidden = false;
    $("door-line").textContent = line;
    $("door-in").hidden = !enter;
    $("door-out").hidden = !leave;
  }

  /* --- The session ----------------------------------------------------------- */

  function keep(s) {
    session = { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000 };
    store.set(SESSION, session);
  }
  function forget() {
    session = null;
    [SESSION, APP, PKCE].forEach(store.del);
  }

  const auth = (path, body, token) => fetch(base + "/auth/v1/" + path, {
    method: "POST",
    headers: Object.assign({ "Content-Type": "application/json", "apikey": key }, token ? { "Authorization": "Bearer " + token } : {}),
    body: JSON.stringify(body || {})
  });

  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function signIn() {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    store.set(PKCE, { verifier, hash: location.hash });
    location.assign(base + "/auth/v1/authorize?" + new URLSearchParams({
      provider: "google",
      redirect_to: location.origin + location.pathname,
      code_challenge: b64(new Uint8Array(digest)),
      code_challenge_method: "s256",
      prompt: "select_account"
    }));
  }

  /* Back from Google, with a code that only this browser can use. */
  async function arrive() {
    const q = new URLSearchParams(location.search);
    if (!q.has("code") && !q.has("error")) return;
    const left = store.get(PKCE) || {};
    store.del(PKCE);
    history.replaceState(null, "", location.pathname + (left.hash || ""));
    if (!q.has("code") || !left.verifier) return;
    const res = await auth("token?grant_type=pkce", { auth_code: q.get("code"), code_verifier: left.verifier });
    if (res.ok) keep(await res.json());
  }

  /* A refresh token works once, so only one tab at a time may use it. */
  let refreshing = null;
  function refresh() {
    const work = async () => {
      const latest = store.get(SESSION);
      if (latest && latest.access !== session.access && latest.until > Date.now() + 30000) { session = latest; return; }
      const res = await auth("token?grant_type=refresh_token", { refresh_token: session.refresh });
      if (res.ok) return keep(await res.json());
      if (res.status >= 400 && res.status < 500 && res.status !== 429) { forget(); throw gone(); }
      throw new Error("The server is resting. Please try again in a moment.");
    };
    refreshing = refreshing || (navigator.locks ? navigator.locks.request("imago-door", work) : work()).finally(() => { refreshing = null; });
    return refreshing;
  }
  const gone = () => Object.assign(new Error("Please sign in again."), { gone: true });

  async function ask(path, init = {}, again = true) {
    if (!session) throw gone();
    if (session.until < Date.now() + 30000) await refresh();
    const res = await fetch(base + path, Object.assign({}, init, {
      headers: { "Content-Type": "application/json", "apikey": key, "Authorization": "Bearer " + session.access }
    }));
    if (res.status === 401 && again) { session.until = 0; return ask(path, init, false); }
    const body = await res.json().catch(() => null);
    if (res.ok) return body;
    throw Object.assign(new Error((body && body.message) || "That did not work."), { status: res.status, code: body && body.code });
  }

  /* --- Going in ---------------------------------------------------------------- */

  function failed(e) {
    if (e.gone) return show("Please sign in again.", { enter: true });
    if (e.status === 404 || e.status === 401 || e.status === 403) { store.del(APP); return show("This door is not yours to open.", { leave: true }); }
    return false;
  }

  const api = {
    call: async (op, input = {}, opts = {}) => {
      try { return await ask("/rest/v1/rpc/door", { method: "POST", body: JSON.stringify({ op, input }), keepalive: !!opts.keepalive }); }
      catch (e) { failed(e); throw e; }
    },
    reflect: (from) => ask("/functions/v1/door", { method: "POST", body: JSON.stringify({ reflect: from }) }),
    server: (body) => ask("/functions/v1/door", { method: "POST", body: JSON.stringify(body) }),
    signOut: async () => {
      const token = session && session.access;
      forget();
      if (token) await auth("logout?scope=local", {}, token).catch(() => {});
      location.replace(location.pathname);
    }
  };

  async function open(app) {
    const url = URL.createObjectURL(new Blob([app.js], { type: "text/javascript" }));
    const room = await import(url);
    URL.revokeObjectURL(url);
    const style = document.createElement("style");
    style.textContent = app.css;
    document.head.append(style);
    $("door").hidden = true;
    $("room").hidden = false;
    room.default($("room"), api);
  }

  async function start() {
    if (!/^https?:\/\/.+/.test(base) || key.length < 20) return show("The door is not connected yet.");
    await arrive().catch(() => {});
    if (!session) return show("", { enter: true });

    /* Your own phone remembers the room, so it opens at once. What is in it
       still comes from the server, every time. */
    const known = store.get(APP);
    const latest = ask("/functions/v1/door" + (known ? "?v=" + known.version : "")).then((app) => {
      if (app.js) store.set(APP, app);
      return app;
    });
    try {
      if (known && known.js) { latest.catch(() => {}); return await open(known); }
      show("One moment");
      await open(await latest);
    } catch (e) {
      if (failed(e) === false) show(e.message === "Failed to fetch" || e instanceof TypeError ? "There is no connection right now." : e.message, { enter: false, leave: true });
    }
  }

  $("door-in").addEventListener("click", signIn);
  $("door-out").addEventListener("click", api.signOut);
  start();
})();
