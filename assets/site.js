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

  /* ---- footer year ---- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
