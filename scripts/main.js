/* ==========================================================================
   Boot
   ========================================================================== */

(function (TV) {
  "use strict";

  function start() {
    TV.Scene.init(TV.$("#scene"));
    TV.Site.init();
    TV.Sequence.init();

    /* Real footage, when it exists, simply fades over the canvas. The camera
       keeps running underneath, so the grade and every transition are
       unaffected by which chapters have video and which do not. */
    TV.$$(".chapter[data-src]").forEach(function (chapter) {
      var src = chapter.dataset.src;
      if (!src) return;
      var v = document.createElement("video");
      v.className = "chapter__video";
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.src = src;
      v.addEventListener("canplay", function () {
        v.classList.add("is-ready");
        v.play().catch(function () {});
      });
      v.addEventListener("error", function () { v.remove(); });
      chapter.insertBefore(v, chapter.firstChild);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(window.TV);
