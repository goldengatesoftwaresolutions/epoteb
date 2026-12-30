/* Behaviour for the site. Everything here is an enhancement: with JavaScript
   off the markup is still complete, readable and navigable. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- keep --header-h in step with the real header -------------------- */
  var topbar = document.querySelector(".topbar");

  function measureHeader() {
    if (!topbar) return;
    var h = Math.round(topbar.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty("--header-h", h + "px");
  }

  /* ---- solidify the header, and move it aside on the way down ----------- */
  var lastY = window.scrollY;

  function onScroll() {
    if (!topbar) return;
    var y = window.scrollY;
    topbar.classList.toggle("is-stuck", y > 24);

    /* Only hide once the bar's own height has been passed, so the first few
       pixels of scroll do not make it flicker; the 4px slack keeps momentum
       scrolling from toggling it. An open menu always stays put. The CSS only
       acts on .is-hidden below 1040px, so desktop is untouched. */
    var navOpen = nav && nav.getAttribute("data-open") === "true";
    var floor = Math.max(topbar.getBoundingClientRect().height, 60);
    if (navOpen || y <= floor) {
      topbar.classList.remove("is-hidden");
    } else if (y > lastY + 4) {
      topbar.classList.add("is-hidden");
    } else if (y < lastY - 4) {
      topbar.classList.remove("is-hidden");
    }
    lastY = y;
  }

  /* ---- mobile menu ------------------------------------------------------ */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
      if (topbar) topbar.classList.remove("is-hidden");
      measureHeader();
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

    items.forEach(function (li) { li.removeAttribute("data-overflow"); });
    moreMenu.textContent = "";
    more.hidden = true;

    if (window.matchMedia("(max-width: 1040px)").matches) return;

    var wrap = nav.parentElement;
    var brand = wrap.querySelector(".brand");
    var cta = wrap.querySelector(".header-cta");
    var wrapStyle = getComputedStyle(wrap);
    var rowGap = parseFloat(wrapStyle.columnGap || wrapStyle.gap || "24") || 24;
    var available = wrap.clientWidth
      - parseFloat(wrapStyle.paddingLeft || 0)
      - parseFloat(wrapStyle.paddingRight || 0)
      - (brand ? brand.getBoundingClientRect().width : 0)
      - (cta ? cta.getBoundingClientRect().width + rowGap : 0)
      - rowGap;

    var gap = parseFloat(getComputedStyle(list).columnGap || "24") || 24;
    var widths = items.map(function (li) { return li.getBoundingClientRect().width; });
    var total = widths.reduce(function (a, b) { return a + b + gap; }, -gap);
    if (total <= available) return;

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
    moreBtn.addEventListener("click", function (e) {
      e.stopPropagation();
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
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        more.setAttribute("data-open", "false");
        moreBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---- reveal on scroll -------------------------------------------------- */
  function setUpReveals() {
    var targets = [].slice.call(document.querySelectorAll("[data-reveal]"));
    // give the cards and bios their own stagger inside a revealed section
    [].forEach.call(document.querySelectorAll(".card, .doctor, .location"), function (el) {
      if (!el.hasAttribute("data-reveal")) {
        el.setAttribute("data-reveal", "");
        targets.push(el);
      }
    });

    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var siblings = el.parentElement
          ? [].slice.call(el.parentElement.children).filter(function (n) {
              return n.hasAttribute && n.hasAttribute("data-reveal");
            })
          : [];
        var i = siblings.indexOf(el);
        el.style.transitionDelay = (i > 0 ? Math.min(i, 5) * 70 : 0) + "ms";
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0 });

    targets.forEach(function (el) { io.observe(el); });

    /* Safety net. A fast flick, an anchor jump or a restored scroll position
       can outrun the observer and strand a section at opacity 0. Anything that
       has reached or passed the viewport is revealed outright. */
    function sweep() {
      targets.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        /* Once the top edge has reached the foot of the viewport the section
           has been seen, or been scrolled straight past. Either way it must
           not be left invisible. */
        if (el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-in");
          io.unobserve(el);
        }
      });
    }
    window.addEventListener("scroll", sweep, { passive: true });
    window.addEventListener("load", sweep);
  }

  /* ---- carousel --------------------------------------------------------- */
  [].forEach.call(document.querySelectorAll(".carousel"), function (car) {
    var track = car.querySelector(".carousel-track");
    var slides = [].slice.call(car.querySelectorAll(".carousel-slide"));
    var thumbs = [].slice.call(car.querySelectorAll(".carousel-thumbs button"));
    if (!track || !slides.length) return;

    function goTo(i) {
      var n = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({
        left: slides[n].offsetLeft - track.offsetLeft,
        behavior: reduceMotion ? "auto" : "smooth"
      });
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

  /* ---- boot -------------------------------------------------------------- */
  measureHeader();
  onScroll();
  layoutNav();
  setUpReveals();

  window.addEventListener("scroll", onScroll, { passive: true });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      measureHeader();
      layoutNav();
    }, 150);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { measureHeader(); layoutNav(); });
  }
})();
