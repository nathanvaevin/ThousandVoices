/* ==========================================================================
   Imago Solis — the guest book
   ==========================================================================
   Reads and edits `fire_guests` in Supabase as a signed-in admin. Everything
   a guest typed is written to the page with textContent, never as HTML.
   ========================================================================== */

(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const cfg = window.IMAGO_CONFIG || {};
  const configured = /^https:\/\/.+/.test(cfg.supabaseUrl || "") && (cfg.supabaseAnonKey || "").length > 20;

  const views = { setup: $("#setup"), login: $("#login"), app: $("#app") };
  const showView = (name) => Object.keys(views).forEach((k) => { views[k].hidden = k !== name; });

  if (!configured) { showView("setup"); return; }
  if (!window.supabase) {
    $("#setup-msg").textContent = "The Supabase library could not be loaded. Check your connection and reload.";
    showView("setup");
    return;
  }

  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const STATUSES = { new: "To invite", invited: "Invited", replied: "Replied", archived: "Archived" };

  let guests = [];
  let known = null;            /* ids seen so far, so arrivals can be lit up */
  let filter = "all";
  let query = "";
  let openId = null;
  let poll = null;
  let signedIn = false;

  /* --- Small helpers ------------------------------------------------------ */

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    });
    kids.flat().forEach((kid) => { if (kid != null && kid !== false) el.append(kid); });
    return el;
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
  }

  function when(iso) {
    const d = new Date(iso), now = new Date();
    const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return "Today " + time;
    return d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) + " " + time;
  }

  const firstName = (name) => (name || "").trim().split(/\s+/)[0] || "";

  /* Dutch-first: a local 06… number becomes 316… for WhatsApp. */
  function waNumber(phone) {
    let d = (phone || "").replace(/[^\d+]/g, "");
    if (d.startsWith("+")) d = d.slice(1);
    else if (d.startsWith("00")) d = d.slice(2);
    else if (d.startsWith("0")) d = "31" + d.slice(1);
    return d.replace(/\D/g, "");
  }

  function inviteLink(g) {
    const subject = "Your invitation to Imago Solis";
    const body = "Dear " + firstName(g.name) + ",\n\n";
    return "mailto:" + encodeURIComponent(g.email) + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  /* --- Data --------------------------------------------------------------- */

  async function load(quiet) {
    const btn = $("#refresh");
    btn.classList.add("is-busy");
    const { data, error } = await sb.from("fire_guests").select("*").order("created_at", { ascending: false });
    btn.classList.remove("is-busy");
    if (error) {
      if (!quiet) toast("Couldn’t load guests: " + error.message);
      return;
    }
    const fresh = known ? data.filter((g) => !known.has(g.id)).map((g) => g.id) : [];
    known = new Set(data.map((g) => g.id));
    guests = data;
    $("#updated").textContent = "Updated " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (fresh.length && quiet) toast(fresh.length === 1 ? "A new guest joined the fire" : fresh.length + " new guests joined the fire");

    /* Never redraw under someone's fingers. */
    const active = document.activeElement;
    if (quiet && active && $("#list").contains(active) && /TEXTAREA|SELECT/.test(active.tagName)) { renderStats(); return; }
    render(fresh);
  }

  async function patch(id, changes, done) {
    const { error } = await sb.from("fire_guests").update(changes).eq("id", id);
    if (error) { toast("Not saved: " + error.message); return false; }
    const g = guests.find((x) => x.id === id);
    if (g) Object.assign(g, changes);
    if (done) toast(done);
    return true;
  }

  async function checkAdmin() {
    const { data, error } = await sb.rpc("is_fire_admin");
    const banner = $("#banner");
    if (error) {
      banner.textContent = "The database isn’t set up yet. Run fire/supabase.sql in the Supabase SQL editor, then reload.";
      banner.hidden = false;
    } else if (data !== true) {
      banner.textContent = "You’re signed in, but this account isn’t on the admin list, so no guests are visible. Run the last step of fire/supabase.sql with this account’s email.";
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  /* --- Rendering ---------------------------------------------------------- */

  function visible() {
    const q = query.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === "all" ? g.status === "archived" && !q : g.status !== filter) return false;
      if (!q) return true;
      return [g.name, g.email, g.phone, g.notes].some((v) => (v || "").toLowerCase().includes(q));
    });
  }

  function renderStats() {
    const count = (s) => guests.filter((g) => g.status === s).length;
    $("#s-total").textContent = guests.filter((g) => g.status !== "archived").length;
    $("#s-new").textContent = count("new");
    $("#s-invited").textContent = count("invited");
    $("#s-replied").textContent = count("replied");
  }

  function guestRow(g, isFresh) {
    const isOpen = g.id === openId;
    const li = h("li", { class: "guest" + (isFresh ? " is-fresh" : "") });

    li.append(h("button", {
      class: "guest__head", type: "button", "aria-expanded": String(isOpen),
      onclick: () => { openId = isOpen ? null : g.id; render(); }
    },
      h("span", { class: "guest__main" },
        h("span", { class: "guest__name", text: g.name }),
        h("span", { class: "guest__sub", text: when(g.created_at) + " · " + g.email })
      ),
      h("span", { class: "pill pill--" + g.status, text: STATUSES[g.status] || g.status })
    ));
    if (!isOpen) return li;

    const wa = g.phone ? waNumber(g.phone) : "";
    const notes = h("textarea", { class: "notes", rows: "2", placeholder: "Where you met, what you talked about…" });
    notes.value = g.notes || "";
    notes.addEventListener("change", () => patch(g.id, { notes: notes.value.trim() || null }, "Note saved"));

    const status = h("select", { "aria-label": "Status" },
      Object.entries(STATUSES).map(([v, label]) => h("option", { value: v, text: label, selected: v === g.status })));
    status.addEventListener("change", async () => {
      const changes = { status: status.value };
      if (status.value === "invited" && !g.invited_at) changes.invited_at = new Date().toISOString();
      if (status.value === "new") changes.invited_at = null;
      if (await patch(g.id, changes, "Saved")) render();
    });

    li.append(h("div", { class: "guest__body" },
      h("div", { class: "guest__rows" },
        h("a", { href: "mailto:" + encodeURIComponent(g.email), text: g.email }),
        g.phone ? h("a", { href: "tel:" + g.phone.replace(/[^\d+]/g, ""), text: g.phone }) : h("small", { text: "No phone number" }),
        h("small", { text: [g.event, g.invited_at ? "Invited " + when(g.invited_at) : null].filter(Boolean).join(" · ") })
      ),
      h("div", { class: "guest__actions" },
        h("a", { class: "act act--primary", href: inviteLink(g), text: "Write invitation" }),
        g.status === "new" ? h("button", {
          class: "act", type: "button", text: "Mark invited",
          onclick: async () => { if (await patch(g.id, { status: "invited", invited_at: new Date().toISOString() }, "Marked as invited")) render(); }
        }) : null,
        wa ? h("a", { class: "act", href: "https://wa.me/" + wa, target: "_blank", rel: "noopener", text: "WhatsApp" }) : null,
        g.phone ? h("a", { class: "act", href: "tel:" + g.phone.replace(/[^\d+]/g, ""), text: "Call" }) : null
      ),
      h("div", { class: "guest__edit" },
        h("label", { text: "Status" }), status,
        h("label", { text: "Notes" }), notes
      ),
      h("div", { class: "guest__actions" },
        h("button", {
          class: "act act--danger", type: "button", text: "Delete guest",
          onclick: async () => {
            if (!window.confirm("Delete " + g.name + " permanently? This cannot be undone.")) return;
            const { error } = await sb.from("fire_guests").delete().eq("id", g.id);
            if (error) return toast("Not deleted: " + error.message);
            guests = guests.filter((x) => x.id !== g.id);
            openId = null;
            toast("Deleted");
            render();
          }
        })
      )
    ));
    return li;
  }

  function render(fresh) {
    renderStats();
    const rows = visible();
    const list = $("#list");
    list.replaceChildren(...rows.map((g) => guestRow(g, fresh && fresh.includes(g.id))));
    const empty = $("#empty");
    empty.hidden = rows.length > 0;
    if (!rows.length) {
      empty.textContent = guests.length ? "No guests match." : "No one has sat down yet. The first guest will appear here.";
    }
  }

  /* --- Toolbar ------------------------------------------------------------ */

  $("#search").addEventListener("input", (e) => { query = e.target.value; render(); });
  $("#chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip) return;
    filter = chip.dataset.filter;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-on", c === chip));
    render();
  });
  $("#refresh").addEventListener("click", () => load(false));
  $("#signout").addEventListener("click", () => sb.auth.signOut());

  $("#copy-emails").addEventListener("click", async () => {
    const emails = Array.from(new Set(visible().map((g) => g.email)));
    if (!emails.length) return toast("No guests in this view");
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      toast(emails.length + (emails.length === 1 ? " email copied" : " emails copied"));
    } catch (e) {
      window.prompt("Copy these addresses:", emails.join(", "));
    }
  });

  $("#export").addEventListener("click", () => {
    const rows = visible();
    if (!rows.length) return toast("No guests in this view");
    /* Guests typed these values. A leading = + - @ would be run as a formula
       by a spreadsheet, so defuse it. */
    const cell = (v) => {
      let s = v == null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const cols = ["name", "email", "phone", "status", "created_at", "invited_at", "event", "notes"];
    const csv = [cols.join(",")].concat(rows.map((g) => cols.map((c) => cell(g[c])).join(","))).join("\r\n");
    const a = h("a", {
      href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })),
      download: "imago-solis-guests-" + new Date().toISOString().slice(0, 10) + ".csv"
    });
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  const dialog = $("#add-dialog");
  $("#add").addEventListener("click", () => { $("#add-form").reset(); $("#add-error").hidden = true; dialog.showModal(); });
  $("#add-cancel").addEventListener("click", () => dialog.close());
  $("#add-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await sb.from("fire_guests").insert({
      name: $("#a-name").value.trim(),
      email: $("#a-email").value.trim().toLowerCase(),
      phone: $("#a-phone").value.trim() || null,
      notes: $("#a-notes").value.trim() || null,
      event: "Added by hand"
    });
    if (error) { $("#add-error").textContent = error.message; $("#add-error").hidden = false; return; }
    dialog.close();
    toast("Guest added");
    load(false);
  });

  /* --- Session ------------------------------------------------------------ */

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#login-btn"), err = $("#login-error");
    btn.disabled = true; btn.textContent = "Signing in…"; err.hidden = true;
    const { error } = await sb.auth.signInWithPassword({ email: $("#l-email").value.trim(), password: $("#l-pass").value });
    btn.disabled = false; btn.textContent = "Sign in";
    if (error) { err.textContent = error.message; err.hidden = false; }
  });

  sb.auth.onAuthStateChange((event, session) => {
    const now = !!session;
    if (now === signedIn && event !== "INITIAL_SESSION") return;
    signedIn = now;
    clearInterval(poll);
    if (!session) {
      guests = []; known = null; openId = null;
      $("#list").replaceChildren();
      showView("login");
      return;
    }
    showView("app");
    /* Supabase asks that no other Supabase call is awaited inside this
       callback, so step out of it first. */
    setTimeout(() => {
      checkAdmin();
      load(false);
      /* New guests appear on their own while the page is open. */
      poll = setInterval(() => { if (!document.hidden) load(true); }, 20000);
    }, 0);
  });

  document.addEventListener("visibilitychange", () => { if (!document.hidden && signedIn) load(true); });
})();
