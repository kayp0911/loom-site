(function () {
  "use strict";

  /* ---- mobile menu ---- */
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav__toggle");

  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.textContent = !open ? "Close" : "Menu";
    });

    nav.querySelectorAll(".nav__links a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.setAttribute("data-open", "false");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menu";
      });
    });
  }

  /* ---- sticky nav hairline ---- */
  if (nav) {
    var onScroll = function () {
      nav.setAttribute("data-stuck", String(window.scrollY > 8));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---- scroll reveal ----
     Anything still hidden after the grace period is shown unconditionally, so a
     throttled or non-firing observer can never leave the page blank. */
  var reveals = document.querySelectorAll(".reveal");
  var showAll = function () {
    document.documentElement.classList.remove("js-reveal");
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  };

  if (reveals.length) {
    if (!("IntersectionObserver" in window)) {
      showAll();
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
      window.setTimeout(showAll, 4000);
    }
  }

  /* ---- early-access form ----
     No backend is configured. Rather than silently dropping a sign-up, the form
     hands the address to the visitor's mail client addressed to Beamaze Studio.
     To collect sign-ups automatically instead, set data-endpoint on the <form>
     to a form-handling URL that accepts a POST (see DEPLOY.md). */
  document.querySelectorAll("form[data-signup]").forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var msg = document.getElementById(form.getAttribute("aria-describedby"));

    var say = function (html, state) {
      if (!msg) return;
      msg.innerHTML = html;
      msg.setAttribute("data-state", state || "ok");
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = (input && input.value ? input.value : "").trim();

      if (!email || !input.checkValidity()) {
        say("Please enter a valid email address.", "error");
        if (input) input.focus();
        return;
      }

      var endpoint = form.getAttribute("data-endpoint");
      if (endpoint) {
        var body = new FormData();
        body.append("email", email);
        fetch(endpoint, { method: "POST", body: body, headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error("bad response");
            form.reset();
            say("Thank you — we have your address and will be in touch when LOOM opens up.");
          })
          .catch(function () {
            say(
              'That did not go through. Please email us at <a href="mailto:beamazestudio@gmail.com">beamazestudio@gmail.com</a>.',
              "error"
            );
          });
        return;
      }

      var mailto =
        "mailto:beamazestudio@gmail.com" +
        "?subject=" + encodeURIComponent("LOOM early access") +
        "&body=" + encodeURIComponent(
          "Please add me to the LOOM early-access list.\n\nEmail: " + email + "\n"
        );

      window.location.href = mailto;
      say(
        'Your email app is opening with a request addressed to us — send it and you are on the list. ' +
        'Nothing sends until you do. Prefer to write yourself? ' +
        '<a href="mailto:beamazestudio@gmail.com">beamazestudio@gmail.com</a>.'
      );
    });
  });

  /* ---- scroll spy ----
     Marks the nav link for whichever section the reader is currently in.
     Deliberately not driven by requestAnimationFrame: rAF is suspended in a
     background tab, which would leave the highlight stuck on a stale section.
     Offsets are cached so the scroll handler only reads layout after a resize. */
  (function () {
    if (!nav) return;

    var links = [].slice.call(nav.querySelectorAll('.nav__links a[href*="#"]'))
      .filter(function (a) { return !a.classList.contains("btn"); })
      .map(function (a) {
        var id = (a.getAttribute("href") || "").split("#")[1];
        var section = id ? document.getElementById(id) : null;
        return section ? { link: a, section: section, top: 0 } : null;
      })
      .filter(Boolean);

    if (!links.length) return;

    var current = null;

    var measure = function () {
      var offset = (nav.offsetHeight || 72) + 40;
      links.forEach(function (item) { item.top = item.section.offsetTop - offset; });
    };

    var update = function () {
      var y = window.scrollY;
      var active = null;

      links.forEach(function (item) { if (item.top <= y) active = item; });

      // at the very bottom the last section wins even if it is too short to reach
      if (window.innerHeight + y >= document.documentElement.scrollHeight - 2) {
        active = links[links.length - 1];
      }

      if (active === current) return;
      if (current) current.link.removeAttribute("aria-current");
      if (active) active.link.setAttribute("aria-current", "true");
      current = active;
    };

    var remeasure = function () { measure(); update(); };

    measure();
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", remeasure, { passive: true });
    window.addEventListener("load", remeasure);
  })();

  /* ---- footer year ---- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
