/* ============================================
   THEME.JS — Warm Light-Default Theme Controller & Mobile Menu
   ============================================ */

const THEME_STORAGE_KEY = "dev_agency_theme";

document.addEventListener("DOMContentLoaded", function () {
  initThemeToggle();
  initMobileMenu();
});

/**
 * Initializes theme controller with warm Light Mode as default.
 */
function initThemeToggle() {
  const toggleBtn = document.getElementById("theme-toggle");

  let savedTheme = "light";
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "dark" || stored === "light") {
      savedTheme = stored;
    }
  } catch (e) {
    // Ignore restricted storage access
  }

  applyTheme(savedTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch (e) {
        // Ignore restricted storage access
      }
    });
  }

  // Keep multiple open tabs synchronized
  window.addEventListener("storage", function (e) {
    if (e.key === THEME_STORAGE_KEY) {
      const next = e.newValue === "dark" ? "dark" : "light";
      applyTheme(next);
    }
  });
}

/**
 * Applies theme to DOM, updates meta tags, and refreshes toggle button UI.
 */
function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);

  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (schemeMeta) {
    schemeMeta.setAttribute("content", resolved);
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", resolved === "dark" ? "#161918" : "#FAF8F5");
  }

  const toggleBtn = document.getElementById("theme-toggle");
  if (!toggleBtn) return;

  const isDark = resolved === "dark";
  toggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  toggleBtn.setAttribute("title", isDark ? "Switch to light mode" : "Switch to dark mode");

  toggleBtn.innerHTML = isDark
    ? `
      <svg class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
      <span class="theme-label">Light</span>
    `
    : `
      <svg class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
      <span class="theme-label">Dark</span>
    `;
}

/**
 * Handles responsive header navigation toggle without duplicating DOM nav items.
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  const navRegion = document.getElementById("header-nav-region");
  if (!toggleBtn || !navRegion) return;

  function setMenuOpen(isOpen) {
    navRegion.classList.toggle("open", isOpen);
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  }

  toggleBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    setMenuOpen(!navRegion.classList.contains("open"));
  });

  document.addEventListener("click", function (e) {
    if (navRegion.classList.contains("open") && !navRegion.contains(e.target) && !toggleBtn.contains(e.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && navRegion.classList.contains("open")) {
      setMenuOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 768 && navRegion.classList.contains("open")) {
      setMenuOpen(false);
    }
  });
}

/**
 * Closes mobile navigation menu if currently expanded.
 */
function closeMobileMenu() {
  const navRegion = document.getElementById("header-nav-region");
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  if (navRegion) navRegion.classList.remove("open");
  if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
}
