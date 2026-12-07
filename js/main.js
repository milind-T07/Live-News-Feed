/* ============================================
   MAIN.JS — Application Controller
   Coordinates state, debounced search, trending topics,
   bookmarks, modals, and keyboard shortcuts.
   ============================================ */

const RECENT_SEARCHES_KEY = "dev_agency_recent_searches";
const COUNTRY_STORAGE_KEY = "dev_agency_country";
const SEARCH_DEBOUNCE_MS = 400;

const appState = {
  currentCategory: "top",
  currentQuery: "",
  activeTopic: "",
  activeView: "discover", // 'discover' | 'bookmarks'
  currentSort: "latest",  // 'latest' | 'oldest'
  articles: [],
  requestSeq: 0,
  isFallbackPreview: false,
  lastNotice: null
};

let searchDebounceTimer = null;

document.addEventListener("DOMContentLoaded", function () {
  updateBookmarkBadgeCount();

  initNavigation();
  initSearch();
  initCategoryFilters();
  initTrendingTopics();
  initSortControl();
  initApiKeyModal();
  initShareModal();
  initReaderModal();
  initScrollProgressBar();
  initPwaServiceWorker();
  initGlobalDelegation();
  initKeyboardShortcuts();

  loadCategory("top");
});

/**
 * Loads articles for a category with optional cache bypass.
 */
async function loadCategory(category, forceRefresh = false) {
  const seq = ++appState.requestSeq;
  appState.currentCategory = category || "top";
  appState.currentQuery = "";
  appState.activeTopic = "";
  appState.activeView = "discover";

  updateNavViewState("discover");
  setCategoryActiveState(appState.currentCategory);
  clearTrendingActiveStates();
  showEditorialLoading();

  try {
    const result = await fetchTopHeadlines(appState.currentCategory, forceRefresh);
    if (seq !== appState.requestSeq) return;

    if (result.success) {
      appState.isFallbackPreview = Boolean(result.isFallbackPreview);
      appState.lastNotice = result.notice || null;
      appState.articles = applySort(result.articles, appState.currentSort);
      renderEditorialLayout(appState.articles, {
        isSearch: false,
        category: appState.currentCategory,
        view: "discover",
        isFallbackPreview: appState.isFallbackPreview,
        notice: appState.lastNotice
      });
    } else {
      showErrorState(result.error, () => loadCategory(appState.currentCategory, true));
    }
  } catch (err) {
    if (seq !== appState.requestSeq) return;
    console.error("Load category error:", err);
    showErrorState("Unable to retrieve stories at this time.", () => loadCategory(appState.currentCategory, true));
  }
}

/**
 * Searches articles across sources by keyword.
 */
async function executeSearch(query, forceRefresh = false, options = {}) {
  const trimmed = (query || "").trim();
  if (!trimmed) {
    loadCategory(appState.currentCategory, forceRefresh);
    return;
  }

  const seq = ++appState.requestSeq;
  appState.currentQuery = trimmed;
  appState.activeTopic = options.topic || "";
  appState.activeView = "discover";

  updateNavViewState("discover");
  clearCategoryActiveStates();
  if (!options.topic) {
    clearTrendingActiveStates();
  }
  showEditorialLoading();

  try {
    const result = await searchNews(trimmed, forceRefresh, appState.currentCategory);
    if (seq !== appState.requestSeq) return;

    if (result.success) {
      if (!options.skipRecent) {
        addRecentSearch(trimmed);
      }
      appState.isFallbackPreview = Boolean(result.isFallbackPreview);
      appState.lastNotice = result.notice || null;
      appState.articles = applySort(result.articles, appState.currentSort);
      renderEditorialLayout(appState.articles, {
        isSearch: true,
        query: trimmed,
        category: appState.currentCategory,
        view: "discover",
        isFallbackPreview: appState.isFallbackPreview,
        notice: appState.lastNotice
      });
    } else {
      showErrorState(result.error, () => executeSearch(trimmed, true, options));
    }
  } catch (err) {
    if (seq !== appState.requestSeq) return;
    console.error("Search error:", err);
    showErrorState("Search request failed.", () => executeSearch(trimmed, true, options));
  }
}

/**
 * Displays the saved articles / bookmarks view.
 */
function showBookmarksView() {
  appState.requestSeq++;
  appState.activeView = "bookmarks";
  appState.activeTopic = "";
  updateNavViewState("bookmarks");
  clearCategoryActiveStates();
  clearTrendingActiveStates();

  const saved = getSavedArticles();
  appState.articles = applySort(saved, appState.currentSort);

  renderEditorialLayout(appState.articles, {
    view: "bookmarks",
    category: "saved",
    isFallbackPreview: appState.isFallbackPreview
  });
}

/**
 * Sorts articles array by publication timestamp.
 */
function applySort(articles, sortMode) {
  if (!Array.isArray(articles)) return [];
  const list = [...articles];

  return list.sort((a, b) => {
    const dateA = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const dateB = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return sortMode === "oldest" ? dateA - dateB : dateB - dateA;
  });
}

/**
 * Sets up navigation links (Brand Home, Discover, Bookmarks).
 */
function initNavigation() {
  const brandHome = document.getElementById("brand-home");
  const navDiscover = document.getElementById("nav-discover");
  const navBookmarks = document.getElementById("nav-bookmarks");

  function goDiscover(e) {
    e.preventDefault();
    if (typeof closeMobileMenu === "function") closeMobileMenu();
    if (appState.activeView !== "discover" || appState.currentQuery) {
      clearSearchInputUi();
      loadCategory(appState.currentCategory);
    }
  }

  if (brandHome) brandHome.addEventListener("click", goDiscover);
  if (navDiscover) navDiscover.addEventListener("click", goDiscover);

  if (navBookmarks) {
    navBookmarks.addEventListener("click", (e) => {
      e.preventDefault();
      if (typeof closeMobileMenu === "function") closeMobileMenu();
      showBookmarksView();
    });
  }
}

/**
 * Updates header navigation active tab state.
 */
function updateNavViewState(activeView) {
  const navDiscover = document.getElementById("nav-discover");
  const navBookmarks = document.getElementById("nav-bookmarks");

  if (navDiscover) {
    const isDiscover = activeView === "discover";
    navDiscover.classList.toggle("active", isDiscover);
    if (isDiscover) {
      navDiscover.setAttribute("aria-current", "page");
    } else {
      navDiscover.removeAttribute("aria-current");
    }
  }

  if (navBookmarks) {
    const isBookmarks = activeView === "bookmarks";
    navBookmarks.classList.toggle("active", isBookmarks);
    if (isBookmarks) {
      navBookmarks.setAttribute("aria-current", "page");
    } else {
      navBookmarks.removeAttribute("aria-current");
    }
  }
}

/**
 * Retrieves past search queries from localStorage.
 */
function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

/**
 * Saves a search query into recent search history.
 */
function addRecentSearch(query) {
  const trimmed = (query || "").trim();
  if (!trimmed) return;
  let list = getRecentSearches().filter(q => q.toLowerCase() !== trimmed.toLowerCase());
  list.unshift(trimmed);
  if (list.length > 5) list = list.slice(0, 5);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch (e) {}
  renderRecentSearches();
}

/**
 * Clears search history.
 */
function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch (e) {}
  renderRecentSearches();
}

/**
 * Renders clickable recent search chips.
 */
function renderRecentSearches() {
  const container = document.getElementById("recent-searches-container");
  const chipsContainer = document.getElementById("recent-chips");
  if (!container || !chipsContainer) return;

  const list = getRecentSearches();
  if (list.length === 0) {
    container.hidden = true;
    chipsContainer.innerHTML = "";
    return;
  }

  container.hidden = false;
  chipsContainer.innerHTML = list
    .map(q => `<button type="button" class="recent-chip" data-query="${escapeHtml(q)}">${escapeHtml(q)}</button>`)
    .join("");
}

/**
 * Clears the header search input and hides its clear button.
 */
function clearSearchInputUi() {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = null;
  }
  const searchInput = document.getElementById("search-input");
  const searchClearBtn = document.getElementById("search-clear-btn");
  if (searchInput) searchInput.value = "";
  if (searchClearBtn) searchClearBtn.hidden = true;
}

/**
 * Sets up Search form, 400ms debounced input, clear button, and recent search chips.
 */
function initSearch() {
  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search-input");
  const searchClearBtn = document.getElementById("search-clear-btn");
  const recentContainer = document.getElementById("recent-searches-container");
  const clearRecentBtn = document.getElementById("clear-recent-btn");

  renderRecentSearches();

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
      }
      const q = searchInput.value.trim();
      if (q) {
        executeSearch(q);
      } else if (appState.currentQuery) {
        loadCategory(appState.currentCategory);
      }
    });

    searchInput.addEventListener("input", function () {
      const value = searchInput.value;
      if (searchClearBtn) {
        searchClearBtn.hidden = value.length === 0;
      }

      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
      }

      const trimmed = value.trim();
      if (trimmed.length === 0) {
        if (appState.currentQuery) {
          searchDebounceTimer = setTimeout(() => {
            loadCategory(appState.currentCategory);
          }, SEARCH_DEBOUNCE_MS);
        }
        return;
      }

      if (trimmed.length >= 2) {
        searchDebounceTimer = setTimeout(() => {
          executeSearch(trimmed, false, { skipRecent: true });
        }, SEARCH_DEBOUNCE_MS);
      }
    });

    if (searchClearBtn) {
      searchClearBtn.addEventListener("click", function () {
        clearSearchInputUi();
        searchInput.focus();
        if (appState.currentQuery) {
          loadCategory(appState.currentCategory);
        }
      });
    }
  }

  if (recentContainer) {
    recentContainer.addEventListener("click", function (e) {
      const chip = e.target.closest(".recent-chip");
      if (chip && searchInput) {
        const query = chip.getAttribute("data-query");
        if (query) {
          searchInput.value = query;
          if (searchClearBtn) searchClearBtn.hidden = false;
          executeSearch(query);
        }
      }
    });
  }

  if (clearRecentBtn) {
    clearRecentBtn.addEventListener("click", clearRecentSearches);
  }
}

/**
 * Highlights the active category pill.
 */
function setCategoryActiveState(category) {
  const pills = document.querySelectorAll(".category-pill");
  pills.forEach(btn => {
    const isMatch = btn.getAttribute("data-category") === category;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", String(isMatch));
  });
}

/**
 * Removes active highlighting from category pills.
 */
function clearCategoryActiveStates() {
  document.querySelectorAll(".category-pill").forEach(btn => {
    btn.classList.remove("active");
    btn.setAttribute("aria-selected", "false");
  });
}

/**
 * Removes active highlighting from trending pills.
 */
function clearTrendingActiveStates() {
  document.querySelectorAll(".trend-chip").forEach(chip => {
    chip.classList.remove("active");
    chip.setAttribute("aria-pressed", "false");
  });
}

/**
 * Sets up category filter tabs.
 */
function initCategoryFilters() {
  const categoryContainer = document.querySelector(".category-pills");
  if (!categoryContainer) return;

  categoryContainer.addEventListener("click", function (e) {
    const btn = e.target.closest(".category-pill");
    if (!btn) return;
    const cat = btn.getAttribute("data-category");
    if (!cat) return;

    clearSearchInputUi();
    loadCategory(cat);
  });
}

/**
 * Sets up interactive Trending topic pills with active highlight & toggle-off support.
 */
function initTrendingTopics() {
  const trendingContainer = document.getElementById("trending-topics-container");
  if (!trendingContainer) return;

  trendingContainer.addEventListener("click", function (e) {
    const chip = e.target.closest(".trend-chip");
    if (!chip) return;

    const topic = chip.getAttribute("data-topic");
    if (!topic) return;

    const wasActive = chip.classList.contains("active");
    clearTrendingActiveStates();

    if (wasActive) {
      clearSearchInputUi();
      loadCategory(appState.currentCategory);
      return;
    }

    chip.classList.add("active");
    chip.setAttribute("aria-pressed", "true");

    const searchInput = document.getElementById("search-input");
    const searchClearBtn = document.getElementById("search-clear-btn");
    if (searchInput) searchInput.value = topic;
    if (searchClearBtn) searchClearBtn.hidden = false;

    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
    }

    executeSearch(topic, false, { topic });
  });
}

/**
 * Sets up Sort dropdown, Region selector, and Refresh button.
 */
function initSortControl() {
  const sortSelect = document.getElementById("sort-select");
  const editionSelect = document.getElementById("edition-select");
  const refreshBtn = document.getElementById("refresh-btn");

  if (sortSelect) {
    sortSelect.addEventListener("change", function () {
      appState.currentSort = sortSelect.value;
      appState.articles = applySort(appState.articles, appState.currentSort);

      renderEditorialLayout(appState.articles, {
        isSearch: Boolean(appState.currentQuery),
        query: appState.currentQuery,
        category: appState.currentCategory,
        view: appState.activeView,
        isFallbackPreview: appState.isFallbackPreview,
        notice: appState.lastNotice
      });
    });
  }

  if (editionSelect) {
    let savedEdition = "us";
    try {
      savedEdition = localStorage.getItem(COUNTRY_STORAGE_KEY) || "us";
    } catch (e) {}
    editionSelect.value = savedEdition;
    if (typeof NEWS_API_CONFIG !== "undefined") {
      NEWS_API_CONFIG.defaultCountry = savedEdition;
    }

    editionSelect.addEventListener("change", function () {
      const newEdition = editionSelect.value;
      if (typeof NEWS_API_CONFIG !== "undefined") {
        NEWS_API_CONFIG.defaultCountry = newEdition;
      }
      try {
        localStorage.setItem(COUNTRY_STORAGE_KEY, newEdition);
      } catch (e) {}
      showToast(`Switched region to ${newEdition.toUpperCase()}`);

      if (appState.currentQuery) {
        executeSearch(appState.currentQuery, false, { topic: appState.activeTopic });
      } else {
        loadCategory(appState.currentCategory, false);
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      refreshBtn.classList.add("spinning");
      setTimeout(() => refreshBtn.classList.remove("spinning"), 900);

      if (appState.activeView === "bookmarks") {
        showBookmarksView();
      } else if (appState.currentQuery) {
        executeSearch(appState.currentQuery, true, { topic: appState.activeTopic });
      } else {
        loadCategory(appState.currentCategory, true);
      }
    });
  }
}

/**
 * Finds an article by ID in active feed or saved bookmarks.
 */
function findArticleById(articleId) {
  if (!articleId) return null;
  return (
    appState.articles.find(a => a.id === articleId) ||
    getSavedArticles().find(a => a.id === articleId) ||
    null
  );
}

/**
 * Global event delegation for cards, bookmarks, banners, and actions.
 */
function initGlobalDelegation() {
  document.addEventListener("click", function (e) {
    // 1. Bookmark toggle
    const bookmarkBtn = e.target.closest('[data-action="bookmark"]');
    if (bookmarkBtn) {
      e.preventDefault();
      e.stopPropagation();

      const articleId = bookmarkBtn.getAttribute("data-article-id");
      const article = findArticleById(articleId);
      if (article) {
        toggleBookmark(article);
        if (appState.activeView === "bookmarks") {
          showBookmarksView();
        }
      }
      return;
    }

    // 2. Clear Search banner button
    if (e.target.closest("#clear-search-btn")) {
      e.preventDefault();
      clearSearchInputUi();
      loadCategory(appState.currentCategory);
      return;
    }

    // 3. Empty state action button
    if (e.target.closest("#empty-state-action-btn")) {
      e.preventDefault();
      clearSearchInputUi();
      loadCategory("top");
      return;
    }

    // 4. Fallback browse bookmarks button
    if (e.target.closest("#fallback-browse-btn")) {
      e.preventDefault();
      showBookmarksView();
      return;
    }

    // 5. Dismiss demo notice banner
    if (e.target.closest("#dismiss-preview-banner-btn")) {
      e.preventDefault();
      dismissDemoBanner();
      return;
    }

    // 6. Open API key dialog from error or demo banner
    if (e.target.closest("#error-config-key-btn") || e.target.closest("#banner-config-key-btn")) {
      e.preventDefault();
      const apiSettingsBtn = document.getElementById("api-settings-btn");
      if (apiSettingsBtn) apiSettingsBtn.click();
      return;
    }

    // 7. Share action
    const shareBtn = e.target.closest('[data-action="share"]');
    if (shareBtn) {
      e.preventDefault();
      e.stopPropagation();
      const article = findArticleById(shareBtn.getAttribute("data-article-id"));
      if (article) handleArticleShare(article);
      return;
    }

    // 8. Reader preview action
    const quickReadBtn = e.target.closest('[data-action="quick-read"]');
    if (quickReadBtn) {
      e.preventDefault();
      e.stopPropagation();
      const article = findArticleById(quickReadBtn.getAttribute("data-article-id"));
      if (article) openReaderModal(article);
      return;
    }

    // 9. Export bookmarks JSON
    if (e.target.closest("#export-bookmarks-btn")) {
      e.preventDefault();
      exportBookmarksToJson();
      return;
    }

    // 10. Clear all bookmarks
    if (e.target.closest("#clear-all-bookmarks-btn")) {
      e.preventDefault();
      if (confirm("Remove all saved bookmarks?")) {
        try {
          localStorage.removeItem(BOOKMARKS_STORAGE_KEY);
        } catch (err) {}
        updateBookmarkBadgeCount();
        showToast("All bookmarks cleared");
        showBookmarksView();
      }
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "import-bookmarks-input") {
      const file = e.target.files && e.target.files[0];
      if (file) importBookmarksFromJson(file);
      e.target.value = "";
    }
  });
}

/**
 * Exports saved bookmarks as JSON.
 */
function exportBookmarksToJson() {
  const bookmarks = getSavedArticles();
  if (bookmarks.length === 0) {
    showToast("No bookmarks to export");
    return;
  }

  const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dev-agency-dispatch-bookmarks-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`Exported ${bookmarks.length} bookmarked stories`);
}

/**
 * Imports bookmarks from JSON file.
 */
function importBookmarksFromJson(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) {
        showToast("Invalid bookmarks file format");
        return;
      }

      const current = getSavedArticles();
      let addedCount = 0;

      for (const item of imported) {
        if (!item || !item.id || !item.title) continue;
        const exists = current.some(
          existing => existing.id === item.id || (existing.link && existing.link !== "#" && existing.link === item.link)
        );
        if (!exists) {
          current.unshift(item);
          addedCount++;
        }
      }

      localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(current));
      updateBookmarkBadgeCount();
      showToast(`Imported ${addedCount} new stories`);
      showBookmarksView();
    } catch (err) {
      showToast("Error parsing bookmarks JSON file");
    }
  };
  reader.readAsText(file);
}

/**
 * Registers PWA service worker for offline static caching.
 */
function initPwaServiceWorker() {
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
}

/**
 * Updates scroll progress indicator at the top of the sticky header.
 */
function initScrollProgressBar() {
  const bar = document.getElementById("scroll-progress");
  if (!bar) return;

  window.addEventListener(
    "scroll",
    () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = `${Math.min(100, Math.max(0, scrollPercent))}%`;
    },
    { passive: true }
  );
}

/**
 * Enables backdrop light-dismiss on <dialog> in browsers lacking closedby="any" (e.g. Safari).
 */
function attachBackdropLightDismiss(dialog) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => {
    pressedOutside = isOutside(e);
  });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  });
}

/**
 * Populates and displays the Article Reader Modal.
 */
function openReaderModal(article) {
  const dialog = document.getElementById("reader-modal");
  if (!dialog) return;

  const img = document.getElementById("reader-modal-img");
  const mediaFallback = document.getElementById("reader-media-fallback");
  const categoryPill = document.getElementById("reader-category-pill");
  const sourceName = document.getElementById("reader-source-name");
  const pubTime = document.getElementById("reader-pub-time");
  const readTime = document.getElementById("reader-read-time");
  const title = document.getElementById("reader-modal-title");
  const summary = document.getElementById("reader-modal-summary");
  const openExternal = document.getElementById("reader-open-external");
  const bookmarkBtn = document.getElementById("reader-bookmark-btn");
  const shareBtn = document.getElementById("reader-share-btn");
  const bookmarkText = document.getElementById("reader-bookmark-text");

  const category = getPrimaryCategory(article);

  if (mediaFallback) {
    mediaFallback.setAttribute("data-category", category.toLowerCase());
    mediaFallback.innerHTML = `
      <span class="media-fallback-kicker">${escapeHtml(category)}</span>
      <span class="media-fallback-title">${escapeHtml(article.title)}</span>
      <span class="media-fallback-source">${escapeHtml(article.sourceName)}</span>
    `;
  }

  if (img && mediaFallback) {
    if (article.imageUrl) {
      img.hidden = false;
      mediaFallback.hidden = true;
      img.alt = article.title;
      img.setAttribute("data-fallback-img", "true");
      img.src = article.imageUrl;
    } else {
      img.hidden = true;
      img.removeAttribute("src");
      mediaFallback.hidden = false;
    }
  }

  if (categoryPill) categoryPill.textContent = category;
  if (sourceName) sourceName.textContent = article.sourceName;
  if (pubTime) pubTime.textContent = formatRelativeTime(article.pubDate);
  if (readTime) readTime.textContent = estimateReadTime(`${article.title} ${article.description}`);
  if (title) title.textContent = article.title;
  if (summary) summary.textContent = article.description;
  if (openExternal) openExternal.href = article.link;

  if (bookmarkBtn) {
    bookmarkBtn.setAttribute("data-article-id", article.id);
    const isSaved = isArticleSaved(article.id);
    bookmarkBtn.classList.toggle("active", isSaved);
    if (bookmarkText) bookmarkText.textContent = isSaved ? "Saved" : "Save";
    const svg = bookmarkBtn.querySelector("svg");
    if (svg) svg.setAttribute("fill", isSaved ? "currentColor" : "none");
  }

  if (shareBtn) {
    shareBtn.setAttribute("data-article-id", article.id);
  }

  dialog.showModal();
}

/**
 * Sets up Reader modal listeners.
 */
function initReaderModal() {
  const dialog = document.getElementById("reader-modal");
  const closeBtn = document.getElementById("close-reader-modal");

  if (closeBtn && dialog) {
    closeBtn.addEventListener("click", () => dialog.close());
  }

  if (dialog) {
    attachBackdropLightDismiss(dialog);
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
  }
}

/**
 * Handles sharing via Web Share API on mobile or falls back to Share Dialog.
 */
async function handleArticleShare(article) {
  if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
    try {
      await navigator.share({
        title: article.title,
        text: article.description,
        url: article.link
      });
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
    }
  }

  openShareModal(article);
}

/**
 * Populates and opens the Share Dialog.
 */
function openShareModal(article) {
  const dialog = document.getElementById("share-dialog");
  if (!dialog) return;

  const titleEl = document.getElementById("share-preview-title");
  const sourceEl = document.getElementById("share-preview-source");
  const timeEl = document.getElementById("share-preview-time");
  const linkInput = document.getElementById("share-link-input");

  if (titleEl) titleEl.textContent = article.title;
  if (sourceEl) sourceEl.textContent = article.sourceName;
  if (timeEl) timeEl.textContent = formatRelativeTime(article.pubDate);
  if (linkInput) linkInput.value = article.link;

  const encodedUrl = encodeURIComponent(article.link);
  const encodedTitle = encodeURIComponent(article.title);

  const xBtn = document.getElementById("share-x-btn");
  const linkedInBtn = document.getElementById("share-linkedin-btn");
  const whatsAppBtn = document.getElementById("share-whatsapp-btn");
  const redditBtn = document.getElementById("share-reddit-btn");

  if (xBtn) xBtn.href = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
  if (linkedInBtn) linkedInBtn.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
  if (whatsAppBtn) whatsAppBtn.href = `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`;
  if (redditBtn) redditBtn.href = `https://reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`;

  dialog.showModal();
}

/**
 * Sets up Share modal listeners.
 */
function initShareModal() {
  const dialog = document.getElementById("share-dialog");
  const closeBtn = document.getElementById("close-share-dialog");
  const copyBtn = document.getElementById("copy-share-link-btn");
  const linkInput = document.getElementById("share-link-input");

  if (closeBtn && dialog) {
    closeBtn.addEventListener("click", () => dialog.close());
  }

  if (dialog) {
    attachBackdropLightDismiss(dialog);
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
  }

  if (copyBtn && linkInput) {
    copyBtn.addEventListener("click", async () => {
      const url = linkInput.value;
      if (!url) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          linkInput.select();
          document.execCommand("copy");
        }
        showToast("Link copied to clipboard");
      } catch (err) {
        linkInput.select();
        showToast("Press Cmd+C / Ctrl+C to copy");
      }
    });
  }
}

/**
 * Sets up API Key Configuration Modal and live status indicator.
 */
function initApiKeyModal() {
  const dialog = document.getElementById("api-key-dialog");
  const openBtn = document.getElementById("api-settings-btn");
  const closeBtn = document.getElementById("close-api-dialog");
  const saveBtn = document.getElementById("save-api-key-btn");
  const testBtn = document.getElementById("test-api-key-btn");
  const clearBtn = document.getElementById("clear-api-key-btn");
  const keyInput = document.getElementById("api-key-input");
  const toggleVisibilityBtn = document.getElementById("toggle-key-visibility");
  const statusBanner = document.getElementById("api-status-banner");
  const statusText = document.getElementById("api-status-text");

  function updateModalStatusDisplay() {
    const key = getEffectiveApiKey();
    const hasKey = Boolean(key && key.length > 5);

    updateHeaderApiStatus(!hasKey || appState.isFallbackPreview);

    if (statusBanner && statusText) {
      if (hasKey) {
        const masked = `${key.slice(0, 6)}...${key.slice(-4)}`;
        statusBanner.className = "api-status-banner connected";
        statusText.innerHTML = `Configured key: <code>${escapeHtml(masked)}</code>`;
      } else {
        statusBanner.className = "api-status-banner";
        statusText.textContent = "Demo Mode active. Add a NewsData.io API key to stream live articles.";
      }
    }
  }

  function openDialog() {
    if (!dialog) return;
    if (typeof closeMobileMenu === "function") closeMobileMenu();
    if (keyInput) keyInput.value = getEffectiveApiKey();
    updateModalStatusDisplay();
    dialog.showModal();
  }

  function closeDialog() {
    if (dialog) dialog.close();
  }

  if (openBtn) openBtn.addEventListener("click", openDialog);
  if (closeBtn) closeBtn.addEventListener("click", closeDialog);

  if (dialog) {
    attachBackdropLightDismiss(dialog);
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
  }

  if (toggleVisibilityBtn && keyInput) {
    toggleVisibilityBtn.addEventListener("click", () => {
      const isPass = keyInput.type === "password";
      keyInput.type = isPass ? "text" : "password";
      toggleVisibilityBtn.setAttribute("aria-label", isPass ? "Hide API key" : "Show API key");
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const newKey = keyInput ? keyInput.value.trim() : "";
      if (!newKey) {
        showToast("Enter an API key or click Clear Key");
        return;
      }
      setCustomApiKey(newKey);
      showToast("API key saved");
      closeDialog();
      if (appState.currentQuery) {
        executeSearch(appState.currentQuery, true, { topic: appState.activeTopic });
      } else {
        loadCategory(appState.currentCategory, true);
      }
    });
  }

  if (testBtn) {
    testBtn.addEventListener("click", async () => {
      const candidateKey = keyInput ? keyInput.value.trim() : "";
      if (!candidateKey) {
        showToast("Enter a key to test");
        return;
      }
      testBtn.disabled = true;
      testBtn.textContent = "Testing...";
      try {
        const testUrl = `${NEWS_API_CONFIG.baseUrl}?apikey=${encodeURIComponent(candidateKey)}&country=us&language=en&category=top`;
        const res = await fetch(testUrl);
        const data = await res.json();
        if (res.ok && data.status === "success") {
          statusBanner.className = "api-status-banner connected";
          statusText.innerHTML = `<strong>Connected!</strong> Valid key (${data.totalResults || "live"} results).`;
          showToast("Connection successful");
        } else {
          statusBanner.className = "api-status-banner";
          const err = data.results?.message || data.message || `HTTP ${res.status}`;
          statusText.textContent = `Connection failed: ${err}`;
          showToast(`Test failed: ${err}`);
        }
      } catch (err) {
        statusBanner.className = "api-status-banner";
        statusText.textContent = "Network error: Unable to reach NewsData.io.";
        showToast("Network test failed");
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = "Test Connection";
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      setCustomApiKey("");
      if (keyInput) keyInput.value = "";
      updateModalStatusDisplay();
      showToast("API key removed — switched to Demo Mode");
      closeDialog();
      loadCategory(appState.currentCategory, true);
    });
  }

  updateModalStatusDisplay();
}

/**
 * Keyboard shortcuts: '/' focuses search bar, 'Escape' blurs search input.
 */
function initKeyboardShortcuts() {
  document.addEventListener("keydown", function (e) {
    const searchInput = document.getElementById("search-input");
    if (!searchInput) return;

    const tag = document.activeElement ? document.activeElement.tagName : "";
    const isTyping =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(document.activeElement && document.activeElement.isContentEditable);

    if (e.key === "/" && !isTyping) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === "Escape" && document.activeElement === searchInput) {
      searchInput.blur();
    }
  });
}
