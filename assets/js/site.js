/* Small bits of behaviour the original site has. Nothing here is required for
   the content to be readable - the site works with JavaScript switched off. */
(function () {
  "use strict";

  /* ---- mobile menu ------------------------------------------------------ */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
    });
  }

  /* ---- desktop nav: push whatever does not fit into a "More" menu -------- */
  var list = nav && nav.querySelector("ul");
  var more = list && list.querySelector("li.more");
  var moreBtn = more && more.querySelector(".more-btn");
  var moreMenu = more && more.querySelector(".more-menu");

  function layoutNav() {
    if (!list || !more) return;

    var items = [].slice.call(list.children).filter(function (li) {
      return li !== more;
    });

    // reset to the measured-from-scratch state
    items.forEach(function (li) { li.removeAttribute("data-overflow"); });
    moreMenu.textContent = "";
    more.hidden = true;

    if (window.matchMedia("(max-width: 860px)").matches) return;

    var wrap = nav.parentElement;                       // .site-header .wrap
    var brand = wrap.querySelector(".brand");
    var wrapStyle = getComputedStyle(wrap);
    var rowGap = parseFloat(wrapStyle.columnGap || wrapStyle.gap || "24") || 24;
    var available = wrap.clientWidth
      - parseFloat(wrapStyle.paddingLeft || 0)
      - parseFloat(wrapStyle.paddingRight || 0)
      - (brand ? brand.getBoundingClientRect().width : 0)
      - rowGap;

    var gap = parseFloat(getComputedStyle(list).columnGap || "24") || 24;
    var widths = items.map(function (li) { return li.getBoundingClientRect().width; });
    var total = widths.reduce(function (a, b) { return a + b + gap; }, -gap);
    if (total <= available) return;

    // something has to move into "More"
    more.hidden = false;
    var budget = available - more.getBoundingClientRect().width - gap;
    var used = 0;
    var moved = false;
    items.forEach(function (li, i) {
      used += widths[i] + (i ? gap : 0);
      if (used > budget) {
        li.setAttribute("data-overflow", "true");
        moreMenu.appendChild(li.querySelector("a").cloneNode(true));
        moved = true;
      }
    });
    if (!moved) more.hidden = true;
  }

  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      var open = more.getAttribute("data-open") === "true";
      more.setAttribute("data-open", String(!open));
      moreBtn.setAttribute("aria-expanded", String(!open));
    });
    document.addEventListener("click", function (e) {
      if (more && !more.contains(e.target)) {
        more.setAttribute("data-open", "false");
        moreBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  layoutNav();
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layoutNav, 150);
  });

  /* ---- carousel --------------------------------------------------------- */
  [].forEach.call(document.querySelectorAll(".carousel"), function (car) {
    var track = car.querySelector(".carousel-track");
    var slides = [].slice.call(car.querySelectorAll(".carousel-slide"));
    var thumbs = [].slice.call(car.querySelectorAll(".carousel-thumbs button"));
    if (!track || !slides.length) return;

    function goTo(i) {
      var n = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[n].offsetLeft - track.offsetLeft, behavior: "smooth" });
    }
    function current() {
      var mid = track.scrollLeft + track.clientWidth / 2;
      var best = 0, bestDist = Infinity;
      slides.forEach(function (s, i) {
        var d = Math.abs(s.offsetLeft - track.offsetLeft + s.clientWidth / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }
    function mark() {
      var n = current();
      thumbs.forEach(function (b, i) { b.setAttribute("aria-current", String(i === n)); });
    }

    var prev = car.querySelector("[data-carousel='prev']");
    var next = car.querySelector("[data-carousel='next']");
    if (prev) prev.addEventListener("click", function () { goTo(current() - 1); });
    if (next) next.addEventListener("click", function () { goTo(current() + 1); });
    thumbs.forEach(function (b, i) { b.addEventListener("click", function () { goTo(i); }); });

    car.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(current() - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(current() + 1); }
    });
    track.addEventListener("scroll", function () {
      clearTimeout(track._t);
      track._t = setTimeout(mark, 100);
    });
    mark();
  });

  /* ---- app pop-up ------------------------------------------------------- */
  var popup = document.getElementById("app-popup");
  if (popup) {
    var KEY = "epoteb-app-popup-seen";
    var seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch (e) { /* private mode */ }

    function closePopup() {
      popup.setAttribute("data-open", "false");
      try { sessionStorage.setItem(KEY, "1"); } catch (e) { /* ignore */ }
    }
    if (!seen) {
      setTimeout(function () { popup.setAttribute("data-open", "true"); }, 600);
    }
    popup.querySelector(".app-popup-close").addEventListener("click", closePopup);
    popup.addEventListener("click", function (e) { if (e.target === popup) closePopup(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && popup.getAttribute("data-open") === "true") closePopup();
    });
  }
})();
