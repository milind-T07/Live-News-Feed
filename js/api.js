/* ============================================
   API.JS — Resilient News Discovery Service
   Handles NewsData.io requests, sessionStorage caching
   (keyed by category + region + query), and graceful demo fallback.
   ============================================ */

const API_CACHE = new Map();
const USER_API_KEY_STORAGE = "dev_agency_user_api_key";
const CACHE_PREFIX = "dispatch_cache_v2";

if (typeof window.NEWS_API_CONFIG === "undefined") {
  window.NEWS_API_CONFIG = {
    apiKey: "",
    baseUrl: "https://newsdata.io/api/1/news",
    defaultCountry: "us",
    defaultLang: "en",
    defaultCategory: "top",
    pageSize: 10,
    cacheTTL: 10 * 60 * 1000
  };
}

/**
 * Sanitizes external URLs to prevent unsafe schemes.
 */
function sanitizeExternalUrl(url) {
  if (!url || typeof url !== "string") return "#";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "#";
}

/**
 * Returns true if the user explicitly saved a personal API key in localStorage.
 */
function hasSavedUserApiKey() {
  try {
    const customKey = localStorage.getItem(USER_API_KEY_STORAGE);
    return Boolean(customKey && customKey.trim() && customKey.trim() !== "YOUR_API_KEY_HERE");
  } catch (e) {
    return false;
  }
}

/**
 * Resolves the active API key, prioritizing the user's localStorage key.
 */
function getEffectiveApiKey() {
  try {
    const customKey = localStorage.getItem(USER_API_KEY_STORAGE);
    if (customKey && customKey.trim() && customKey.trim() !== "YOUR_API_KEY_HERE") {
      return customKey.trim();
    }
  } catch (e) {
    // Ignore storage read error
  }

  if (
    typeof NEWS_API_CONFIG !== "undefined" &&
    NEWS_API_CONFIG.apiKey &&
    NEWS_API_CONFIG.apiKey !== "YOUR_API_KEY_HERE"
  ) {
    return NEWS_API_CONFIG.apiKey.trim();
  }

  return "";
}

/**
 * Saves or removes the user's personal API key in localStorage and clears stale cache.
 */
function setCustomApiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(USER_API_KEY_STORAGE, key.trim());
      if (typeof NEWS_API_CONFIG !== "undefined") {
        NEWS_API_CONFIG.apiKey = key.trim();
      }
    } else {
      localStorage.removeItem(USER_API_KEY_STORAGE);
      if (typeof NEWS_API_CONFIG !== "undefined") {
        NEWS_API_CONFIG.apiKey = "";
      }
    }
  } catch (e) {
    // Ignore storage errors
  }

  clearSessionCache();
}

/**
 * Clears cached news responses in memory and sessionStorage.
 */
function clearSessionCache() {
  API_CACHE.clear();
  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach(k => sessionStorage.removeItem(k));
  } catch (e) {
    // Ignore sessionStorage restrictions
  }
}

/**
 * Builds a deterministic sessionStorage cache key from category + region + query.
 */
function buildCacheKey(category, region, query = "") {
  const safeCat = (category || "top").toLowerCase().trim();
  const safeRegion = (region || "us").toLowerCase().trim();
  const safeQuery = encodeURIComponent((query || "").toLowerCase().trim());
  return `${CACHE_PREFIX}:${safeRegion}:${safeCat}:${safeQuery}`;
}

/**
 * Normalizes an article object across live API and curated sources.
 */
function normalizeArticle(item) {
  if (!item) return null;

  const title = (item.title || "").trim();
  if (!title || title === "[Removed]") return null;

  const link = sanitizeExternalUrl(item.link || item.url);

  let description = item.description || item.content || "";
  if (typeof description === "string") {
    description = description
      .replace(/ONLY AVAILABLE IN PAID PLANS/gi, "")
      .replace(/<[^>]*>?/gm, "")
      .trim();
  }

  const sourceName =
    item.source_name ||
    (item.source && item.source.name) ||
    item.source_id ||
    "Global Dispatch";

  let sourceIcon = item.source_icon || null;
  if (typeof sourceIcon === "string" && !/^https?:\/\//i.test(sourceIcon.trim())) {
    sourceIcon = null;
  }

  const pubDate = item.pubDate || item.publishedAt || item.fetched_at || null;

  let imageUrl = item.image_url || item.urlToImage || item.imageUrl || null;
  if (typeof imageUrl === "string" && !/^https?:\/\//i.test(imageUrl.trim())) {
    imageUrl = null;
  }

  let categories = [];
  if (Array.isArray(item.category)) {
    categories = item.category.filter(c => c && typeof c === "string" && c !== "top");
  } else if (Array.isArray(item.categories)) {
    categories = item.categories.filter(c => c && typeof c === "string" && c !== "top");
  } else if (typeof item.category === "string" && item.category !== "top") {
    categories = [item.category];
  }

  const id =
    item.article_id ||
    item.id ||
    encodeURIComponent(link) ||
    Math.random().toString(36).substring(2);

  return {
    id,
    title,
    description: description || "Read the complete dispatch and full reporting directly at the publisher.",
    link,
    sourceName,
    sourceIcon,
    pubDate,
    imageUrl,
    categories
  };
}

/**
 * Deduplicates articles by normalized title, link, or id.
 */
function deduplicateArticles(articles) {
  const seen = new Set();
  const result = [];

  for (const article of articles) {
    if (!article) continue;
    const titleKey = article.title.toLowerCase().replace(/[^a-z0-9]/g, "");
    const linkKey = article.link.toLowerCase();

    if (seen.has(titleKey) || (linkKey !== "#" && seen.has(linkKey)) || seen.has(article.id)) {
      continue;
    }

    seen.add(titleKey);
    if (linkKey !== "#") seen.add(linkKey);
    seen.add(article.id);
    result.push(article);
  }

  return result;
}

/**
 * Retrieves cached response from memory or sessionStorage within TTL (10 minutes).
 */
function getCachedData(cacheKey, allowExpired = false) {
  const now = Date.now();
  const ttl = (typeof NEWS_API_CONFIG !== "undefined" && NEWS_API_CONFIG.cacheTTL) || 10 * 60 * 1000;

  if (API_CACHE.has(cacheKey)) {
    const entry = API_CACHE.get(cacheKey);
    if (allowExpired || now - entry.timestamp < ttl) {
      return entry.data;
    }
    API_CACHE.delete(cacheKey);
  }

  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (raw) {
      const entry = JSON.parse(raw);
      if (allowExpired || now - entry.timestamp < ttl) {
        API_CACHE.set(cacheKey, entry);
        return entry.data;
      }
      sessionStorage.removeItem(cacheKey);
    }
  } catch (e) {
    // Ignore storage errors
  }

  return null;
}

/**
 * Persists normalized articles in memory and sessionStorage.
 */
function setCachedData(cacheKey, data) {
  const entry = {
    timestamp: Date.now(),
    data
  };
  API_CACHE.set(cacheKey, entry);
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(entry));
  } catch (e) {
    // Handle storage quota gracefully
  }
}

/**
 * Builds a clean demo fallback result object.
 */
function buildFallbackResult(category = "top", query = "", fallbackReason = "demo", notice = null) {
  const fallbackStories = typeof getCuratedEditorialStories === "function"
    ? getCuratedEditorialStories(category, query)
    : [];

  return {
    success: true,
    articles: fallbackStories,
    isFallbackPreview: true,
    fallbackReason,
    notice,
    error: null
  };
}

/**
 * Fetches top headlines by category and region with 10-minute sessionStorage caching.
 */
async function fetchTopHeadlines(category, forceRefresh = false) {
  const resolvedCategory = (!category || category === "all" || category === "general")
    ? (NEWS_API_CONFIG.defaultCategory || "top")
    : category.toLowerCase();
  const region = (NEWS_API_CONFIG.defaultCountry || "us").toLowerCase();
  const cacheKey = buildCacheKey(resolvedCategory, region, "");

  if (!forceRefresh) {
    const cached = getCachedData(cacheKey);
    if (cached) {
      return { success: true, articles: cached, isCached: true, isFallbackPreview: false, error: null };
    }
  }

  const apiKey = getEffectiveApiKey();
  if (!apiKey) {
    return buildFallbackResult(resolvedCategory, "", "no-key");
  }

  const params = new URLSearchParams({
    apikey: apiKey,
    country: region,
    language: NEWS_API_CONFIG.defaultLang || "en",
    category: resolvedCategory
  });

  const url = `${NEWS_API_CONFIG.baseUrl}?${params.toString()}`;
  return await makeApiRequest(url, cacheKey, resolvedCategory, "");
}

/**
 * Searches news articles by keyword, respecting active region and session cache.
 */
async function searchNews(query, forceRefresh = false, category = "top") {
  const trimmed = (query || "").trim();
  if (!trimmed) {
    return fetchTopHeadlines(category, forceRefresh);
  }

  const region = (NEWS_API_CONFIG.defaultCountry || "us").toLowerCase();
  const cacheKey = buildCacheKey("search", region, trimmed);

  if (!forceRefresh) {
    const cached = getCachedData(cacheKey);
    if (cached) {
      return { success: true, articles: cached, isCached: true, isFallbackPreview: false, error: null };
    }
  }

  const apiKey = getEffectiveApiKey();
  if (!apiKey) {
    return buildFallbackResult(null, trimmed, "no-key");
  }

  const params = new URLSearchParams({
    apikey: apiKey,
    country: region,
    language: NEWS_API_CONFIG.defaultLang || "en",
    q: trimmed
  });

  const url = `${NEWS_API_CONFIG.baseUrl}?${params.toString()}`;
  return await makeApiRequest(url, cacheKey, null, trimmed);
}

/**
 * Executes NewsData.io request and automatically falls back to curated stories
 * on 401, 403, 429, or network failures so the feed always remains populated.
 */
async function makeApiRequest(url, cacheKey, fallbackCategory = "top", fallbackQuery = "") {
  try {
    const response = await fetch(url);
    let data = {};
    try {
      data = await response.json();
    } catch (parseErr) {
      data = {};
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403 || response.status === 429) {
        const reason = response.status === 401 ? "invalid-key" : "rate-limit";
        const notice = response.status === 401
          ? "API key unauthorized (401). Showing curated demo stories — add your own NewsData.io key anytime."
          : `API rate limit reached (${response.status}). Showing curated demo stories — add your own key or retry later.`;

        if (cacheKey) {
          const stale = getCachedData(cacheKey, true);
          if (stale && stale.length > 0 && response.status !== 401) {
            return {
              success: true,
              articles: stale,
              isStale: true,
              isFallbackPreview: false,
              notice,
              error: null
            };
          }
        }

        return buildFallbackResult(fallbackCategory, fallbackQuery, reason, notice);
      }

      const apiMsg = data.results?.message || data.errors?.[0] || data.message || `HTTP ${response.status}`;
      return buildFallbackResult(
        fallbackCategory,
        fallbackQuery,
        "api-error",
        `Live feed unavailable (${apiMsg}). Showing curated demo stories.`
      );
    }

    if (data.status !== "success" && !Array.isArray(data.results)) {
      const errDetail = data.results?.message || data.message || "API error";
      return buildFallbackResult(
        fallbackCategory,
        fallbackQuery,
        "api-error",
        `Live feed unavailable (${errDetail}). Showing curated demo stories.`
      );
    }

    const rawList = Array.isArray(data.results) ? data.results : [];
    const normalized = rawList.map(normalizeArticle).filter(Boolean);
    const uniqueList = deduplicateArticles(normalized);

    if (cacheKey && uniqueList.length > 0) {
      setCachedData(cacheKey, uniqueList);
    }

    return {
      success: true,
      articles: uniqueList,
      totalResults: data.totalResults || uniqueList.length,
      isFallbackPreview: false,
      error: null
    };
  } catch (error) {
    console.error("News Feed API Request failed:", error);

    if (cacheKey) {
      const stale = getCachedData(cacheKey, true);
      if (stale && stale.length > 0) {
        return {
          success: true,
          articles: stale,
          isStale: true,
          isFallbackPreview: false,
          notice: "Connection offline. Displaying cached articles.",
          error: null
        };
      }
    }

    return buildFallbackResult(
      fallbackCategory,
      fallbackQuery,
      "offline",
      "Unable to reach live news service. Showing curated demo stories."
    );
  }
}
