(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.getElementById("site-header");
  const main = document.getElementById("main");
  const footer = document.querySelector(".site-footer");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.getElementById("mobile-menu");
  const navLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
  const sections = ["about", "method", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let menuFocusTimer = null;

  /* -----------------------------------------------------------------------
     Year
     ----------------------------------------------------------------------- */

  const setYear = () => {
    document.querySelectorAll("[data-year]").forEach((node) => {
      node.textContent = String(new Date().getFullYear());
    });
  };

  /* -----------------------------------------------------------------------
     Active section
     ----------------------------------------------------------------------- */

  let scrollFrame = null;

  const updateActiveSection = () => {
    const probe = (window.scrollY || window.pageYOffset) + window.innerHeight * 0.32;
    let active = "";

    sections.forEach((section) => {
      if (section.offsetTop <= probe) active = section.id;
    });

    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === "#" + active;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    scrollFrame = null;
  };

  const requestScrollUpdate = () => {
    if (scrollFrame === null) {
      scrollFrame = window.requestAnimationFrame(updateActiveSection);
    }
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateActiveSection();

  /* -----------------------------------------------------------------------
     Mobile menu
     ----------------------------------------------------------------------- */

  const setBackgroundInert = (inert) => {
    if (main) main.inert = inert;
    if (footer) footer.inert = inert;
  };

  const getMenuFocusables = () => {
    if (!mobileMenu) return [];
    return Array.from(
      mobileMenu.querySelectorAll("a[href], button:not([disabled])")
    ).filter((element) => element.getClientRects().length > 0);
  };

  const setMenu = (open, restoreFocus) => {
    if (!menuToggle || !mobileMenu) return;

    if (menuFocusTimer) {
      window.clearTimeout(menuFocusTimer);
      menuFocusTimer = null;
    }

    menuToggle.setAttribute("aria-expanded", String(open));
    const menuLabel = menuToggle.querySelector(".sr-only");
    if (menuLabel) menuLabel.textContent = open ? "Close menu" : "Open menu";

    mobileMenu.classList.toggle("is-open", open);
    mobileMenu.inert = !open;
    mobileMenu.setAttribute("aria-hidden", String(!open));
    if (header) header.classList.toggle("is-menu-open", open);
    document.body.classList.toggle("menu-open", open);
    setBackgroundInert(open);

    if (open) {
      menuFocusTimer = window.setTimeout(() => {
        const focusables = getMenuFocusables();
        if (focusables[0]) focusables[0].focus();
        menuFocusTimer = null;
      }, 160);
    } else if (restoreFocus) {
      menuToggle.focus();
    }
  };

  if (menuToggle && mobileMenu) {
    setMenu(false, false);

    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") !== "true";
      setMenu(open, !open);
    });

    header.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false, false));
    });

    document.addEventListener("keydown", (event) => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";

      if (event.key === "Escape" && isOpen) {
        setMenu(false, true);
        return;
      }

      if (event.key !== "Tab" || !isOpen) return;

      const focusables = [menuToggle].concat(getMenuFocusables());
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* -----------------------------------------------------------------------
     Reveal on scroll
     ----------------------------------------------------------------------- */

  const revealItems = Array.from(document.querySelectorAll(".reveal"));
  const showAllReveals = () => {
    revealItems.forEach((item) => {
      item.classList.remove("reveal-pending");
      item.classList.add("is-visible");
    });
  };

  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    revealItems.forEach((item) => {
      if (item.getBoundingClientRect().top > window.innerHeight * 0.92) {
        item.classList.add("reveal-pending");
      }
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -5% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));

    reduceMotion.addEventListener("change", (event) => {
      if (event.matches) showAllReveals();
    });
  } else {
    showAllReveals();
  }

  /* -----------------------------------------------------------------------
     Copy email
     ----------------------------------------------------------------------- */

  const copyButtons = Array.from(document.querySelectorAll("[data-copy-email]"));
  const copyTimers = new WeakMap();

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await Promise.race([
          navigator.clipboard.writeText(text),
          new Promise((_, reject) => {
            window.setTimeout(() => reject(new Error("Clipboard timeout")), 1200);
          })
        ]);
        return;
      } catch (error) {
        // Fall through to the selection-based fallback.
      }
    }

    const helper = document.createElement("textarea");
    helper.className = "copy-helper";
    helper.value = text;
    helper.setAttribute("readonly", "");
    document.body.appendChild(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();

    if (!copied) throw new Error("Copy command failed");
  };

  const flashCopied = (button) => {
    const label = button.querySelector(".copy-label");
    if (!label) return;

    if (!button.dataset.originalLabel) {
      button.dataset.originalLabel = label.textContent;
    }

    label.textContent = "Copied";
    button.classList.add("is-copied");

    const currentTimer = copyTimers.get(button);
    if (currentTimer) window.clearTimeout(currentTimer);

    const timer = window.setTimeout(() => {
      label.textContent = button.dataset.originalLabel;
      button.classList.remove("is-copied");
      copyTimers.delete(button);
    }, 1800);

    copyTimers.set(button, timer);
  };

  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const email = button.dataset.email;
      if (!email) return;

      try {
        await copyText(email);
        flashCopied(button);
      } catch (error) {
        const label = button.querySelector(".copy-label");
        if (label) {
          const original = label.textContent;
          label.textContent = "Copy failed — select manually";
          window.setTimeout(() => {
            label.textContent = original;
          }, 2200);
        }
      }
    });
  });

  /* -----------------------------------------------------------------------
     Keep menus tidy on viewport changes
     ----------------------------------------------------------------------- */

  window.addEventListener(
    "resize",
    () => {
      if (
        window.innerWidth > 900 &&
        menuToggle &&
        menuToggle.getAttribute("aria-expanded") === "true"
      ) {
        setMenu(false, false);
      }
    },
    { passive: true }
  );

  setYear();
})();
