/* ============================================
   UI.JS — Warm Editorial DOM Renderer
   Handles layout generation, typographic image fallbacks,
   relative time formatting, bookmarks, and empty/error states.
   ============================================ */

const BOOKMARKS_STORAGE_KEY = "dev_agency_saved_articles_v1";
const DEMO_BANNER_DISMISSED_KEY = "dispatch_demo_banner_dismissed";

/**
 * Attaches a global capture-phase error listener for article images so broken
 * images hide cleanly and reveal the typographic/category gradient fallback.
 */
(function initImageFallbackListener() {
  document.addEventListener(
    "error",
    function (e) {
      const target = e.target;
      if (target && target.tagName === "IMG" && target.hasAttribute("data-fallback-img")) {
        target.hidden = true;
        target.removeAttribute("src");
        const container = target.parentElement;
        const fallback = container ? container.querySelector(".media-fallback") : null;
        if (fallback) {
          fallback.hidden = false;
        }
      }
    },
    true
  );
})();

/**
 * Returns saved articles from localStorage.
 */
function getSavedArticles() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Failed to load bookmarks:", e);
    return [];
  }
}

/**
 * Checks if an article is currently bookmarked.
 */
function isArticleSaved(articleId) {
  return getSavedArticles().some(item => item.id === articleId);
}

/**
 * Toggles an article's bookmark state and persists to localStorage.
 */
function toggleBookmark(article) {
  try {
    let list = getSavedArticles();
    const exists = list.some(item => item.id === article.id);
    let isSaved = false;

    if (exists) {
      list = list.filter(item => item.id !== article.id);
      isSaved = false;
      showToast("Removed from bookmarks");
    } else {
      list.unshift(article);
      isSaved = true;
      showToast("Saved to bookmarks");
    }

    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(list));
    updateBookmarkBadgeCount();
    syncBookmarkButtonsState(article.id, isSaved);
    return isSaved;
  } catch (e) {
    console.error("Failed to update bookmark:", e);
    return false;
  }
}

/**
 * Synchronizes all visible bookmark buttons for an article ID across views & modals.
 */
function syncBookmarkButtonsState(articleId, isSaved) {
  const buttons = document.querySelectorAll('[data-action="bookmark"][data-article-id]');
  buttons.forEach(btn => {
    if (btn.getAttribute("data-article-id") !== articleId) return;
    btn.classList.toggle("active", isSaved);
    btn.setAttribute("aria-label", isSaved ? "Remove from bookmarks" : "Save article");
    btn.setAttribute("title", isSaved ? "Remove bookmark" : "Save for later");
    const svg = btn.querySelector("svg");
    if (svg) svg.setAttribute("fill", isSaved ? "currentColor" : "none");
  });

  const readerBtn = document.getElementById("reader-bookmark-btn");
  const readerText = document.getElementById("reader-bookmark-text");
  if (readerBtn && readerBtn.getAttribute("data-article-id") === articleId && readerText) {
    readerText.textContent = isSaved ? "Saved" : "Save";
  }
}

/**
 * Updates the header bookmark counter badge.
 */
function updateBookmarkBadgeCount() {
  const badge = document.getElementById("bookmark-count-badge");
  if (!badge) return;
  const count = getSavedArticles().length;
  badge.textContent = String(count);
  badge.setAttribute("data-count", String(count));
}

/**
 * Displays a non-intrusive toast notification.
 */
let toastTimeout = null;
function showToast(message) {
  let toast = document.getElementById("ui-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "ui-toast";
    toast.className = "ui-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.classList.add("visible");

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2600);
}

/**
 * Escapes HTML special characters safely.
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Safely extracts hostname from a URL without throwing on invalid/placeholder links.
 */
function getSafeHostname(url) {
  if (!url || url === "#") return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

/**
 * Formats relative time from publication timestamp.
 */
function formatRelativeTime(dateStr) {
  if (!dateStr) return "Recent";

  try {
    const cleanStr =
      typeof dateStr === "string" && dateStr.includes(" ") && !dateStr.includes("T")
        ? dateStr.replace(" ", "T") + "Z"
        : dateStr;
    const date = new Date(cleanStr);
    if (isNaN(date.getTime())) return "Recent";

    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMin < 2) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined
    });
  } catch (e) {
    return "Recent";
  }
}

/**
 * Estimates reading time from article text.
 */
function estimateReadTime(text) {
  if (!text) return "2 min read";
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.max(2, Math.min(8, Math.ceil((words + 220) / 110)));
  return `${minutes} min read`;
}

/**
 * Returns capitalized primary category label.
 */
function getPrimaryCategory(article) {
  if (article && Array.isArray(article.categories) && article.categories.length > 0) {
    const raw = article.categories[0];
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return "Dispatch";
}

/**
 * Generates a short 2-letter monogram for compact thumbnail fallbacks.
 */
function getSourceMonogram(sourceName, category) {
  const label = (sourceName || category || "DA").trim();
  const words = label.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return label.slice(0, 2).toUpperCase();
}

/**
 * Builds typographic category gradient fallback markup.
 */
function buildMediaFallbackHtml(article, variant = "card", isHidden = false) {
  const category = getPrimaryCategory(article);
  const categorySlug = category.toLowerCase();
  const hiddenAttr = isHidden ? "hidden" : "";

  if (variant === "thumb") {
    const monogram = getSourceMonogram(article.sourceName, category);
    return `
      <div class="media-fallback media-fallback-thumb" data-category="${escapeHtml(categorySlug)}" ${hiddenAttr} aria-hidden="true">
        <span class="media-fallback-monogram">${escapeHtml(monogram)}</span>
      </div>
    `;
  }

  return `
    <div class="media-fallback" data-category="${escapeHtml(categorySlug)}" ${hiddenAttr}>
      <span class="media-fallback-kicker">${escapeHtml(category)}</span>
      <span class="media-fallback-title">${escapeHtml(article.title)}</span>
      <span class="media-fallback-source">${escapeHtml(article.sourceName)}</span>
    </div>
  `;
}

/**
 * Renders media container with graceful missing/broken image fallback.
 */
function renderCardMediaInner(article, imgClass, variant = "card", eager = false) {
  const hasImage = Boolean(article.imageUrl);
  const imgMarkup = hasImage
    ? `<img
         src="${escapeHtml(article.imageUrl)}"
         alt="${variant === "thumb" ? "" : escapeHtml(article.title)}"
         class="${imgClass}"
         loading="${eager ? "eager" : "lazy"}"
         data-fallback-img="true"
       />`
    : "";

  const fallbackMarkup = buildMediaFallbackHtml(article, variant, hasImage);
  return imgMarkup + fallbackMarkup;
}

/**
 * Updates header API key status pill ("Live API" vs "Demo").
 */
function updateHeaderApiStatus(isDemoFallback = false) {
  const dot = document.getElementById("api-status-dot");
  const label = document.getElementById("api-status-label");
  const hasKey = typeof getEffectiveApiKey === "function" && Boolean(getEffectiveApiKey());
  const isLive = hasKey && !isDemoFallback;

  if (dot) {
    dot.classList.toggle("active", isLive);
    dot.setAttribute("title", isLive ? "Live NewsData.io API active" : "Demo Mode active");
  }
  if (label) {
    label.textContent = isLive ? "Live API" : "Demo";
  }
}

/**
 * Checks whether the user dismissed the demo banner this session.
 */
function isDemoBannerDismissed() {
  try {
    return sessionStorage.getItem(DEMO_BANNER_DISMISSED_KEY) === "1";
  } catch (e) {
    return false;
  }
}

/**
 * Dismisses the demo banner for the current session.
 */
function dismissDemoBanner() {
  try {
    sessionStorage.setItem(DEMO_BANNER_DISMISSED_KEY, "1");
  } catch (e) {
    // Ignore storage errors
  }
  const banner = document.getElementById("preview-mode-banner");
  if (banner) banner.hidden = true;
}

/**
 * Shows shimmer skeleton placeholders matching the editorial layout.
 */
function showEditorialLoading() {
  const editorialShowcase = document.getElementById("editorial-showcase");
  const featuredSlot = document.getElementById("featured-story");
  const headlinesList = document.getElementById("headlines-list");
  const bookmarksToolbar = document.getElementById("bookmarks-toolbar");
  const newsContainer = document.getElementById("news-container");
  const storiesTitle = document.getElementById("stories-section-title");

  if (bookmarksToolbar) bookmarksToolbar.hidden = true;
  if (storiesTitle) storiesTitle.textContent = "Latest Stories";

  if (editorialShowcase) {
    editorialShowcase.hidden = false;
  }

  if (featuredSlot) {
    featuredSlot.innerHTML = `
      <div class="featured-card skeleton-card">
        <div class="skeleton-image"></div>
        <div class="featured-content">
          <div class="skeleton-pill"></div>
          <div class="skeleton-line" style="width: 92%; height: 26px; margin: 14px 0 8px;"></div>
          <div class="skeleton-line" style="width: 72%; height: 26px; margin-bottom: 14px;"></div>
          <div class="skeleton-line" style="width: 100%; height: 15px; margin-bottom: 6px;"></div>
          <div class="skeleton-line" style="width: 84%; height: 15px;"></div>
          <div class="skeleton-meta" style="margin-top: 22px;"></div>
        </div>
      </div>
    `;
  }

  if (headlinesList) {
    headlinesList.innerHTML = [1, 2, 3, 4]
      .map(
        () => `
        <div class="headline-skeleton-item">
          <div class="skeleton-thumb"></div>
          <div class="headline-skeleton-body">
            <div class="skeleton-line" style="width: 38%; height: 11px; margin-bottom: 6px;"></div>
            <div class="skeleton-line" style="width: 95%; height: 15px; margin-bottom: 5px;"></div>
            <div class="skeleton-line" style="width: 58%; height: 12px;"></div>
          </div>
        </div>
      `
      )
      .join("");
  }

  if (newsContainer) {
    newsContainer.innerHTML = `
      <div id="stories-grid" class="news-grid">
        ${[1, 2, 3, 4, 5, 6]
          .map(
            () => `
          <div class="article-card skeleton-card">
            <div class="skeleton-image"></div>
            <div class="article-content">
              <div class="skeleton-line" style="width: 36%; height: 12px; margin-bottom: 10px;"></div>
              <div class="skeleton-line" style="width: 90%; height: 20px; margin-bottom: 8px;"></div>
              <div class="skeleton-line" style="width: 70%; height: 20px; margin-bottom: 12px;"></div>
              <div class="skeleton-line" style="width: 100%; height: 14px; margin-bottom: 6px;"></div>
              <div class="skeleton-line" style="width: 78%; height: 14px; margin-bottom: 18px;"></div>
              <div class="skeleton-meta"></div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }
}

/**
 * Renders the Featured Lead Story card.
 */
function renderFeaturedStory(article) {
  const category = getPrimaryCategory(article);
  const timeAgo = formatRelativeTime(article.pubDate);
  const readTime = estimateReadTime(`${article.title} ${article.description}`);
  const isSaved = isArticleSaved(article.id);
  const hostname = getSafeHostname(article.link);
  const sourceIconHtml = article.sourceIcon
    ? `<img src="${escapeHtml(article.sourceIcon)}" class="source-favicon" alt="" onerror="this.hidden=true" />`
    : `<span class="source-dot" aria-hidden="true"></span>`;

  return `
    <article class="featured-card" data-article-id="${escapeHtml(article.id)}">
      <div class="featured-media">
        ${renderCardMediaInner(article, "featured-image", "featured", true)}
        <div class="featured-badge-group">
          <span class="category-badge">${escapeHtml(category)}</span>
          <span class="lead-tag">Featured</span>
        </div>
        <div class="card-action-overlay">
          <button
            type="button"
            class="action-pill-btn share-action-btn"
            data-action="share"
            data-article-id="${escapeHtml(article.id)}"
            aria-label="Share story"
            title="Share story"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
          </button>
          <button
            type="button"
            class="bookmark-btn ${isSaved ? "active" : ""}"
            data-action="bookmark"
            data-article-id="${escapeHtml(article.id)}"
            aria-label="${isSaved ? "Remove from bookmarks" : "Save article"}"
            title="${isSaved ? "Remove bookmark" : "Save for later"}"
          >
            <svg viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>
        </div>
      </div>

      <div class="featured-content">
        <div class="featured-meta-top">
          <div class="source-pill">
            ${sourceIconHtml}
            <span class="source-name">${escapeHtml(article.sourceName)}</span>
          </div>
          <span aria-hidden="true">·</span>
          <time class="pub-time" datetime="${escapeHtml(article.pubDate || "")}">${escapeHtml(timeAgo)}</time>
          <span aria-hidden="true">·</span>
          <span class="read-estimate">${escapeHtml(readTime)}</span>
        </div>

        <h2 class="featured-title">
          <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="story-link">
            ${escapeHtml(article.title)}
          </a>
        </h2>

        <p class="featured-summary">${escapeHtml(article.description)}</p>

        <div class="featured-actions">
          <div class="featured-actions-left">
            <button
              type="button"
              class="btn btn-secondary"
              data-action="quick-read"
              data-article-id="${escapeHtml(article.id)}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <span>Reader View</span>
            </button>
            <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">
              <span>Read Full Story</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </div>
          ${hostname ? `<span class="external-domain">${escapeHtml(hostname)}</span>` : ""}
        </div>
      </div>
    </article>
  `;
}

/**
 * Renders an individual compact headline item for the Top Headlines panel.
 */
function renderHeadlineItem(article) {
  const category = getPrimaryCategory(article);
  const timeAgo = formatRelativeTime(article.pubDate);
  const isSaved = isArticleSaved(article.id);

  return `
    <article class="headline-item" data-article-id="${escapeHtml(article.id)}">
      <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="headline-thumb-link" tabindex="-1" aria-hidden="true">
        ${renderCardMediaInner(article, "headline-thumb", "thumb", false)}
      </a>
      <div class="headline-body">
        <div class="headline-meta">
          <span class="headline-category">${escapeHtml(category)}</span>
          <span aria-hidden="true">·</span>
          <time class="pub-time">${escapeHtml(timeAgo)}</time>
        </div>
        <h3 class="headline-title">
          <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="story-link">
            ${escapeHtml(article.title)}
          </a>
        </h3>
        <div class="headline-source-row">
          <span class="source-name">${escapeHtml(article.sourceName)}</span>
          <div class="headline-actions">
            <button
              type="button"
              class="mini-action-btn"
              data-action="quick-read"
              data-article-id="${escapeHtml(article.id)}"
              aria-label="Open reader view"
              title="Reader view"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
            <button
              type="button"
              class="mini-action-btn"
              data-action="share"
              data-article-id="${escapeHtml(article.id)}"
              aria-label="Share article"
              title="Share story"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="18" cy="5" r="3"></circle>
                <circle cx="6" cy="12" r="3"></circle>
                <circle cx="18" cy="19" r="3"></circle>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
              </svg>
            </button>
            <button
              type="button"
              class="mini-bookmark-btn ${isSaved ? "active" : ""}"
              data-action="bookmark"
              data-article-id="${escapeHtml(article.id)}"
              aria-label="${isSaved ? "Remove from bookmarks" : "Save article"}"
              title="${isSaved ? "Remove bookmark" : "Save for later"}"
            >
              <svg viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

/**
 * Renders a standard grid article card.
 */
function renderArticleCard(article) {
  const category = getPrimaryCategory(article);
  const timeAgo = formatRelativeTime(article.pubDate);
  const readTime = estimateReadTime(`${article.title} ${article.description}`);
  const isSaved = isArticleSaved(article.id);
  const sourceIconHtml = article.sourceIcon
    ? `<img src="${escapeHtml(article.sourceIcon)}" class="source-favicon" alt="" onerror="this.hidden=true" />`
    : `<span class="source-dot" aria-hidden="true"></span>`;

  return `
    <article class="article-card" data-article-id="${escapeHtml(article.id)}">
      <div class="card-media">
        ${renderCardMediaInner(article, "article-image", "card", false)}
        <div class="card-badge-wrap">
          <span class="category-badge">${escapeHtml(category)}</span>
        </div>
        <div class="card-action-overlay">
          <button
            type="button"
            class="action-pill-btn share-action-btn"
            data-action="share"
            data-article-id="${escapeHtml(article.id)}"
            aria-label="Share article"
            title="Share story"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
          </button>
          <button
            type="button"
            class="bookmark-btn ${isSaved ? "active" : ""}"
            data-action="bookmark"
            data-article-id="${escapeHtml(article.id)}"
            aria-label="${isSaved ? "Remove from bookmarks" : "Save article"}"
            title="${isSaved ? "Remove bookmark" : "Save for later"}"
          >
            <svg viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>
        </div>
      </div>

      <div class="article-content">
        <div class="article-meta">
          <div class="source-pill">
            ${sourceIconHtml}
            <span class="source-name">${escapeHtml(article.sourceName)}</span>
          </div>
          <time class="pub-time" datetime="${escapeHtml(article.pubDate || "")}">${escapeHtml(timeAgo)}</time>
        </div>

        <h3 class="article-title">
          <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="story-link">
            ${escapeHtml(article.title)}
          </a>
        </h3>

        <p class="article-description">${escapeHtml(article.description)}</p>

        <div class="card-footer">
          <span class="read-estimate">${escapeHtml(readTime)}</span>
          <div class="card-footer-actions">
            <button
              type="button"
              class="btn-quick-preview-pill"
              data-action="quick-read"
              data-article-id="${escapeHtml(article.id)}"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <span>Read</span>
            </button>
            <a href="${escapeHtml(article.link)}" target="_blank" rel="noopener noreferrer" class="read-link">
              <span>Source</span>
              <svg class="arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M7 17L17 7M17 7H7M17 7V17"/>
              </svg>
            </a>
          </div>
        </div>
      </div>
    </article>
  `;
}

/**
 * Main DOM rendering function for Discover, Search, and Bookmarks views.
 */
function renderEditorialLayout(articles, options = {}) {
  const editorialShowcase = document.getElementById("editorial-showcase");
  const featuredSlot = document.getElementById("featured-story");
  const headlinesList = document.getElementById("headlines-list");
  const headlinesTitle = document.getElementById("headlines-panel-title");
  const headlinesBadge = document.getElementById("headlines-panel-badge");
  const bookmarksToolbar = document.getElementById("bookmarks-toolbar");
  const newsContainer = document.getElementById("news-container");
  const storiesTitle = document.getElementById("stories-section-title");
  const activeSearchIndicator = document.getElementById("active-search-indicator");
  const previewModeBanner = document.getElementById("preview-mode-banner");

  updateHeaderApiStatus(Boolean(options.isFallbackPreview));

  // Search indicator banner
  if (activeSearchIndicator) {
    if (options.isSearch && options.query) {
      activeSearchIndicator.hidden = false;
      activeSearchIndicator.innerHTML = `
        <div class="search-result-info">
          <svg class="info-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <path d="M21 21l-4.35-4.35"></path>
          </svg>
          <span>Showing results for "<strong>${escapeHtml(options.query)}</strong>" (${articles.length} found)</span>
        </div>
        <button type="button" id="clear-search-btn" class="btn-clear-filter">
          <span>Clear Search</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      `;
    } else {
      activeSearchIndicator.hidden = true;
      activeSearchIndicator.innerHTML = "";
    }
  }

  // Subtle dismissible demo/fallback banner
  if (previewModeBanner) {
    if (options.isFallbackPreview && options.view !== "bookmarks" && !isDemoBannerDismissed()) {
      const message =
        options.notice ||
        "Showing curated demo stories. Add your free NewsData.io API key to stream live headlines.";
      previewModeBanner.hidden = false;
      previewModeBanner.innerHTML = `
        <div class="preview-banner-left">
          <span class="preview-badge-pill">Demo Mode</span>
          <span>${escapeHtml(message)}</span>
        </div>
        <div class="preview-banner-actions">
          <button type="button" class="btn-preview-config" id="banner-config-key-btn">Add API Key</button>
          <button type="button" class="btn-banner-dismiss" id="dismiss-preview-banner-btn" aria-label="Dismiss demo notice" title="Dismiss">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      `;
    } else {
      previewModeBanner.hidden = true;
      previewModeBanner.innerHTML = "";
    }
  }

  // 1. Empty state when 0 articles exist
  if (!articles || articles.length === 0) {
    if (editorialShowcase) editorialShowcase.hidden = true;
    if (bookmarksToolbar) bookmarksToolbar.hidden = true;

    const isBookmarks = options.view === "bookmarks";
    if (storiesTitle) storiesTitle.textContent = isBookmarks ? "Saved Articles" : "No Stories Found";

    const emptyTitle = isBookmarks ? "No Saved Bookmarks Yet" : "No Matching Stories";
    const emptyMsg = isBookmarks
      ? "Save articles from the Discover feed to read them anytime—your bookmarks stay stored locally in your browser."
      : options.isSearch
        ? `No stories matched "${options.query}". Try another keyword or clear your search filter.`
        : "No stories are available in this section right now.";

    showEmptyState(emptyTitle, emptyMsg, isBookmarks ? "Browse Discover Feed" : "Reset Filters");
    return;
  }

  // 2. Bookmarks view
  if (options.view === "bookmarks") {
    if (editorialShowcase) editorialShowcase.hidden = true;
    if (storiesTitle) storiesTitle.textContent = `Saved Articles (${articles.length})`;

    if (bookmarksToolbar) {
      bookmarksToolbar.hidden = false;
      bookmarksToolbar.innerHTML = `
        <div class="bookmarks-toolbar-left">
          <span class="bookmarks-count-pill">${articles.length} bookmarked stor${articles.length === 1 ? "y" : "ies"}</span>
        </div>
        <div class="bookmarks-toolbar-actions">
          <button type="button" id="export-bookmarks-btn" class="btn btn-secondary btn-bookmarks-tool">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
            <span>Export JSON</span>
          </button>
          <label for="import-bookmarks-input" class="btn btn-secondary btn-bookmarks-tool" style="cursor:pointer;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
            </svg>
            <span>Import JSON</span>
            <input type="file" id="import-bookmarks-input" accept=".json,application/json" hidden />
          </label>
          <button type="button" id="clear-all-bookmarks-btn" class="btn btn-danger-subtle btn-bookmarks-tool">
            <span>Clear All</span>
          </button>
        </div>
      `;
    }

    if (newsContainer) {
      newsContainer.innerHTML = `<div id="stories-grid" class="news-grid">${articles.map(renderArticleCard).join("")}</div>`;
    }
    return;
  }

  if (bookmarksToolbar) bookmarksToolbar.hidden = true;

  // 3. Search view
  if (options.isSearch) {
    if (editorialShowcase && featuredSlot && headlinesList && articles.length >= 4) {
      editorialShowcase.hidden = false;
      const featured = articles[0];
      const headlines = articles.slice(1, 4);
      const remaining = articles.slice(4);

      featuredSlot.innerHTML = renderFeaturedStory(featured);
      if (headlinesTitle) headlinesTitle.textContent = "Top Matches";
      if (headlinesBadge) headlinesBadge.textContent = "Search";
      headlinesList.innerHTML = headlines.map(renderHeadlineItem).join("");

      if (storiesTitle) storiesTitle.textContent = `More Results (${remaining.length})`;
      if (newsContainer) {
        newsContainer.innerHTML = remaining.length > 0
          ? `<div id="stories-grid" class="news-grid">${remaining.map(renderArticleCard).join("")}</div>`
          : `<div id="stories-grid" class="notice-box"><p>All matching dispatches are highlighted above.</p></div>`;
      }
    } else {
      if (editorialShowcase) editorialShowcase.hidden = true;
      if (storiesTitle) storiesTitle.textContent = `Search Results (${articles.length})`;
      if (newsContainer) {
        newsContainer.innerHTML = `<div id="stories-grid" class="news-grid">${articles.map(renderArticleCard).join("")}</div>`;
      }
    }
    return;
  }

  // 4. Standard Discover / Category view
  const categoryLabel =
    options.category && options.category !== "top"
      ? options.category.charAt(0).toUpperCase() + options.category.slice(1)
      : "Top Stories";

  if (editorialShowcase && featuredSlot && headlinesList && articles.length >= 3) {
    editorialShowcase.hidden = false;

    const featured = articles[0];
    const headlinesCount = Math.min(4, Math.max(2, articles.length - 2));
    const headlines = articles.slice(1, 1 + headlinesCount);
    const gridArticles = articles.slice(1 + headlinesCount);

    featuredSlot.innerHTML = renderFeaturedStory(featured);
    if (headlinesTitle) headlinesTitle.textContent = "Top Headlines";
    if (headlinesBadge) headlinesBadge.textContent = options.isFallbackPreview ? "Curated" : "Live";
    headlinesList.innerHTML = headlines.map(renderHeadlineItem).join("");

    if (storiesTitle) storiesTitle.textContent = `Latest Stories — ${categoryLabel}`;
    if (newsContainer) {
      newsContainer.innerHTML = gridArticles.length > 0
        ? `<div id="stories-grid" class="news-grid">${gridArticles.map(renderArticleCard).join("")}</div>`
        : `<div id="stories-grid" class="notice-box"><p>Showing top curated dispatches for ${escapeHtml(categoryLabel)}.</p></div>`;
    }
  } else {
    if (editorialShowcase) editorialShowcase.hidden = true;
    if (storiesTitle) storiesTitle.textContent = `Latest Stories — ${categoryLabel}`;
    if (newsContainer) {
      newsContainer.innerHTML = `<div id="stories-grid" class="news-grid">${articles.map(renderArticleCard).join("")}</div>`;
    }
  }
}

/**
 * Renders an empty state view inside #news-container.
 */
function showEmptyState(title, message, actionLabel = "Reset Filters") {
  const newsContainer = document.getElementById("news-container");
  if (!newsContainer) return;

  newsContainer.innerHTML = `
    <div id="stories-grid" class="editorial-empty-state">
      <div class="empty-icon-wrap">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <path d="M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1m2 13a2 2 0 0 1-2-2V7m2 13a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2m-4-3H9M7 16h6M7 8h6m-6 4h10"/>
        </svg>
      </div>
      <h3 class="empty-title">${escapeHtml(title)}</h3>
      <p class="empty-desc">${escapeHtml(message)}</p>
      <button type="button" id="empty-state-action-btn" class="btn btn-primary">
        ${escapeHtml(actionLabel)}
      </button>
    </div>
  `;
}

/**
 * Displays a graceful error state with retry and fallback options.
 */
function showErrorState(message, onRetry) {
  const editorialShowcase = document.getElementById("editorial-showcase");
  const newsContainer = document.getElementById("news-container");
  if (editorialShowcase) editorialShowcase.hidden = true;

  if (newsContainer) {
    newsContainer.innerHTML = `
      <div id="stories-grid" class="editorial-error-state">
        <div class="error-icon-wrap">
          <svg class="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h3 class="error-title">Feed Unavailable</h3>
        <p class="error-desc">${escapeHtml(message || "Unable to fetch articles right now.")}</p>
        <div class="error-actions">
          <button type="button" id="retry-feed-btn" class="btn btn-primary">Retry Connection</button>
          <button type="button" id="error-config-key-btn" class="btn btn-secondary">API Key Settings</button>
          <button type="button" id="fallback-browse-btn" class="btn btn-secondary">View Bookmarks</button>
        </div>
      </div>
    `;

    const retryBtn = document.getElementById("retry-feed-btn");
    if (retryBtn && typeof onRetry === "function") {
      retryBtn.addEventListener("click", onRetry);
    }
  }
}
