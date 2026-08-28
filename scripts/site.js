/* ==========================================================================
   The main site — everything after the sixth breath
   ========================================================================== */

(function (TV) {
  "use strict";

  var Site = {};
  var root, io = null;

  function observe() {
    if (!("IntersectionObserver" in window)) {
      TV.$$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        /* Stagger siblings so a section arrives as a group rather than as a
           row of independently animating boxes. */
        var delay = parseInt(entry.target.dataset.revealDelay || "0", 10);
        setTimeout(function () { entry.target.classList.add("is-in"); }, delay);
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });

    TV.$$(".reveal").forEach(function (el) { io.observe(el); });
  }

  function introVideo() {
    var wrap = TV.$("#intro-video");
    if (!wrap) return;
    var video = wrap.querySelector("video");
    var btn = TV.$("#intro-sound");
    if (!video || !video.getAttribute("src")) {
      /* No footage yet — the placeholder stays and the control stands down. */
      if (btn) btn.hidden = true;
      return;
    }
    TV.$("#intro-placeholder").hidden = true;

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { video.play().catch(function () {}); }
          else { video.pause(); }
        });
      }, { threshold: 0.45 }).observe(wrap);
    }

    btn.addEventListener("click", function () {
      video.muted = !video.muted;
      btn.querySelector(".sys").textContent = video.muted ? "Sound off" : "Sound on";
      if (!video.muted) video.play().catch(function () {});
    });
  }

  function newsletter() {
    var form = TV.$("#newsletter");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = TV.$("#newsletter-status");
      var input = form.querySelector("input");
      if (!input.value || input.value.indexOf("@") === -1) {
        status.textContent = "That address is missing an @ — check it and try again.";
        input.focus();
        return;
      }
      /* Not wired to a provider yet. Says so, rather than pretending. */
      status.textContent = "Not connected to a mailing provider yet — no address was sent.";
    });
  }

  Site.reveal = function () {
    root.hidden = false;
    void root.offsetWidth;
    root.classList.add("is-revealed");
    document.body.style.overflow = "";
    window.scrollTo(0, 0);
    observe();
  };

  Site.hide = function () {
    root.classList.remove("is-revealed");
    root.hidden = true;
  };

  Site.init = function () {
    root = TV.$("#site");
    root.hidden = true;
    introVideo();
    newsletter();

    TV.$$("[data-restart]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        TV.Sequence.restart();
      });
    });
  };

  TV.Site = Site;
})(window.TV);
