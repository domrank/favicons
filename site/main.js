import {
  mdiClose,
  mdiFileDocumentOutline,
  mdiGithub,
  mdiImageMultiple,
  mdiMagnify,
  mdiTableLarge,
  mdiViewGridOutline,
  mdiWeatherNight,
  mdiWhiteBalanceSunny,
} from "@mdi/js";
import "./styles.css";

const PAGE_SIZE_BY_VIEW = {
  tile: 16,
  content: 25,
};
const BASE_URL = import.meta.env.BASE_URL;

const searchInput = document.getElementById("search");
const summary = document.getElementById("summary");
const pageSummary = document.getElementById("page-summary");
const tileViewNode = document.getElementById("tile-view");
const contentViewNode = document.getElementById("content-view");
const rowsNode = document.getElementById("rows");
const emptyNode = document.getElementById("empty");
const pagerNode = document.getElementById("pager");
const tagNode = document.getElementById("tag");
const footerTagNode = document.getElementById("footer-tag");
const exportedAtNode = document.getElementById("exported-at");
const indexDialogNode = document.getElementById("index-dialog");
const indexContentNode = document.getElementById("index-content");
const indexCloseNode = document.getElementById("index-close");
const indexMenuButton = document.getElementById("index-menu-button");
const manifestDialogNode = document.getElementById("manifest-dialog");
const manifestContentNode = document.getElementById("manifest-content");
const manifestCloseNode = document.getElementById("manifest-close");
const manifestDialogTitleNode = document.getElementById("manifest-dialog-title");
const themeToggleButton = document.getElementById("theme-toggle");
const themeTogglePath = document.getElementById("theme-toggle-path");
const indexIconPath = document.getElementById("index-icon-path");
const githubIconPath = document.getElementById("github-icon-path");
const searchIconPath = document.getElementById("search-icon-path");
const tileViewIconPath = document.getElementById("tile-view-icon-path");
const contentViewIconPath = document.getElementById("content-view-icon-path");
const closeIconPath = document.getElementById("close-icon-path");
const manifestCloseIconPath = document.getElementById("manifest-close-icon-path");
const brandIconPath = document.getElementById("brand-icon-path");
const footerBrandIconPath = document.getElementById("footer-brand-icon-path");
const tileViewButton = document.getElementById("tile-view-button");
const contentViewButton = document.getElementById("content-view-button");

const state = {
  currentPage: {
    tile: 1,
    content: 1,
  },
  entries: [],
  error: "",
  index: null,
  manifestEntry: null,
  view: window.localStorage.getItem("favicon-catalog-view") === "content" ? "content" : "tile",
};

const THEME_KEY = "favicon-catalog-theme";
const VIEW_KEY = "favicon-catalog-view";
const THEME_ICONS = {
  dark: mdiWeatherNight,
  light: mdiWhiteBalanceSunny,
};

function setIconPath(node, path) {
  node.setAttribute("d", path);
}

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem(THEME_KEY, theme);
  themeToggleButton.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  themeToggleButton.setAttribute("title", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  setIconPath(themeTogglePath, theme === "dark" ? THEME_ICONS.dark : THEME_ICONS.light);
}

function toSiteUrl(relativePath) {
  return new URL(relativePath, window.location.origin + BASE_URL).toString();
}

function uniqueSorted(values) {
  return [...new Set(values)].sort((left, right) => left - right);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function iconExtension(file) {
  const parts = String(file || "").split(".");
  return parts.length > 1 ? parts.at(-1).toLowerCase() : "";
}

function buildCatalogEntry(domain, folder, manifest) {
  const icons = Array.isArray(manifest.icons) ? manifest.icons : [];

  return {
    domain,
    folder,
    icons: icons.map((icon) => ({
      assetUrl: toSiteUrl(`${folder}/${icon.file}`),
      extension: iconExtension(icon.file) || "file",
      file: icon.file,
      origin: icon.origin || "unknown",
      sizes: uniqueSorted(
        (Array.isArray(icon.sizes) ? icon.sizes : []).filter((size) => Number.isInteger(size) && size > 0),
      ),
    })),
    manifest,
    manifestUrl: toSiteUrl(`${folder}/manifest.json`),
    previewUrl: toSiteUrl(`${folder}/favicon.png`),
  };
}

function renderIconSize(icon) {
  if (icon.extension === "svg") {
    return escapeHtml(".svg");
  }
  if (icon.extension === "ico") {
    const sizeLabel = icon.sizes.length ? icon.sizes.join("/") : "ico";
    return escapeHtml(`${sizeLabel}.ico`);
  }
  const sizeLabel = icon.sizes.length ? icon.sizes.join("/") : "size n/a";
  return escapeHtml(`${sizeLabel}.${icon.extension}`);
}

function iconSortValue(icon) {
  if (icon.extension === "ico" || icon.extension === "svg") {
    return Number.POSITIVE_INFINITY;
  }
  return icon.sizes.length ? Math.min(...icon.sizes) : Number.POSITIVE_INFINITY;
}

function normalizeOrigin(origin) {
  if (origin === "html" || origin === "root") {
    return "site";
  }
  return origin || "unknown";
}

function sortIconsWithinOrigin(origin, icons) {
  return [...icons].sort((left, right) => {
    const sizeDiff = iconSortValue(left) - iconSortValue(right);
    if (sizeDiff) {
      return sizeDiff;
    }
    const extensionDiff = left.extension.localeCompare(right.extension);
    if (extensionDiff) {
      return extensionDiff;
    }
    return left.file.localeCompare(right.file);
  });
}

function iconOriginLabel(icon, groupedOrigin) {
  if (groupedOrigin === "site" && (icon.origin === "html" || icon.origin === "root")) {
    return `site ${icon.origin}`;
  }
  return icon.origin || groupedOrigin;
}

function groupIconsByOrigin(icons) {
  const groups = new Map();
  for (const icon of icons) {
    const key = normalizeOrigin(icon.origin);
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(icon);
  }

  return new Map(
    [...groups.entries()].map(([origin, groupedIcons]) => [
      origin,
      sortIconsWithinOrigin(origin, groupedIcons),
    ]),
  );
}

function renderIcons(icons, origin) {
  if (!icons.length) {
    return `<span class="hint">No ${origin} icons</span>`;
  }

  return [
    '<div class="icon-stack">',
    '<div class="icon-grid">',
    icons.map((icon) => [
      `<a class="icon-card" href="${icon.assetUrl}" title="${escapeHtml(`origin: ${iconOriginLabel(icon, origin)}`)}">`,
      `<img class="icon-thumb" src="${icon.assetUrl}" alt="" loading="lazy">`,
      `<span class="icon-size">${renderIconSize(icon)}</span>`,
      "</a>",
    ].join("")).join(""),
    "</div>",
    "</div>",
  ].join("");
}

function renderDomainButton(entry) {
  return [
    `<button class="domain-button" type="button" data-manifest-domain="${escapeHtml(entry.domain)}" aria-label="Open ${escapeHtml(entry.domain)} manifest" title="Open manifest">`,
    escapeHtml(entry.domain),
    "</button>",
  ].join("");
}

function renderDomainPreview(entry) {
  return [
    '<div class="domain">',
    `<img class="preview" src="${entry.previewUrl}" alt="" loading="lazy">`,
    renderDomainButton(entry),
    "</div>",
  ].join("");
}

function renderTileCard(entry) {
  const totalIcons = entry.icons.length;

  return [
    '<article class="tile-panel">',
    '<div class="tile-head">',
    `<img class="preview tile-preview" src="${entry.previewUrl}" alt="" loading="lazy">`,
    '<div class="tile-copy">',
    renderDomainButton(entry),
    `<p class="tile-note">${totalIcons} icon${totalIcons === 1 ? "" : "s"}</p>`,
    "</div>",
    "</div>",
    "</article>",
  ].join("");
}

function filteredEntries() {
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    return state.entries;
  }
  return state.entries.filter((entry) => entry.domain.toLowerCase().includes(query));
}

function formatTimestamp(value) {
  if (!value) {
    return "unknown";
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function searchPlaceholder(entries) {
  const faviconCount = entries.reduce((count, entry) => count + entry.icons.length, 0);
  const domainCount = entries.length;
  return `Search ${domainCount} domain${domainCount === 1 ? "" : "s"}, ${faviconCount} favicon${faviconCount === 1 ? "" : "s"}...`;
}

function pageSizeForView(view) {
  return PAGE_SIZE_BY_VIEW[view] || PAGE_SIZE_BY_VIEW.tile;
}

function getCurrentPage() {
  return state.currentPage[state.view];
}

function setCurrentPage(value) {
  state.currentPage[state.view] = Math.max(1, value);
}

function setView(view) {
  state.view = view === "content" ? "content" : "tile";
  window.localStorage.setItem(VIEW_KEY, state.view);
}

function syncViewControls(hasResults = true) {
  const tileActive = state.view === "tile";
  tileViewButton.classList.toggle("active", tileActive);
  contentViewButton.classList.toggle("active", !tileActive);
  tileViewButton.setAttribute("aria-pressed", tileActive ? "true" : "false");
  contentViewButton.setAttribute("aria-pressed", tileActive ? "false" : "true");
  tileViewNode.hidden = !hasResults || !tileActive;
  contentViewNode.hidden = !hasResults || tileActive;
}

function renderIndexPanel() {
  if (!state.index || state.error || !indexDialogNode.open) {
    indexContentNode.innerHTML = "";
    return;
  }

  const json = escapeHtml(JSON.stringify(state.index, null, 2));
  indexContentNode.innerHTML = `<pre class="index-code">${json}</pre>`;
}

function renderManifestDialog() {
  if (!state.manifestEntry || !manifestDialogNode.open) {
    manifestContentNode.innerHTML = "";
    return;
  }

  manifestDialogTitleNode.textContent = `${state.manifestEntry.domain} manifest`;
  manifestContentNode.innerHTML = `<pre class="index-code">${escapeHtml(JSON.stringify(state.manifestEntry.manifest, null, 2))}</pre>`;
}

function totalPages(entries) {
  const pageSize = pageSizeForView(state.view);
  return Math.max(1, Math.ceil(entries.length / pageSize));
}

function pageRange(entries) {
  const pageSize = pageSizeForView(state.view);
  const currentPage = getCurrentPage();
  const start = (currentPage - 1) * pageSize;
  return { pageSize, start, currentPage };
}

function renderPager(total, page) {
  pagerNode.innerHTML = "";

  const prev = document.createElement("button");
  prev.textContent = "Previous";
  prev.className = "btn";
  prev.disabled = page <= 1;
  prev.addEventListener("click", () => {
    setCurrentPage(page - 1);
    render();
  });
  pagerNode.appendChild(prev);

  const windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(total, page + 2);
  for (let value = windowStart; value <= windowEnd; value += 1) {
    const button = document.createElement("button");
    button.textContent = String(value);
    button.className = value === page ? "btn active" : "btn";
    button.addEventListener("click", () => {
      setCurrentPage(value);
      render();
    });
    pagerNode.appendChild(button);
  }

  const next = document.createElement("button");
  next.textContent = "Next";
  next.className = "btn";
  next.disabled = page >= total;
  next.addEventListener("click", () => {
    setCurrentPage(page + 1);
    render();
  });
  pagerNode.appendChild(next);
}

function renderError(message) {
  summary.textContent = message;
  pageSummary.textContent = "No results";
  tileViewNode.innerHTML = "";
  rowsNode.innerHTML = "";
  tileViewNode.hidden = true;
  contentViewNode.hidden = true;
  emptyNode.hidden = false;
  emptyNode.textContent = message;
  pagerNode.innerHTML = "";
  renderIndexPanel();
}

function handleManifestTrigger(event) {
  const button = event.target.closest("[data-manifest-domain]");
  if (!button) {
    return;
  }

  const entry = state.entries.find((item) => item.domain === button.dataset.manifestDomain);
  if (!entry || !entry.manifest) {
    return;
  }

  state.manifestEntry = entry;
  manifestDialogNode.showModal();
  renderManifestDialog();
}

function renderContentRows(entries) {
  return entries.map((entry) => {
    const groupedIcons = groupIconsByOrigin(entry.icons);
    const siteIcons = groupedIcons.get("site") || [];
    const gstaticIcons = groupedIcons.get("gstatic") || [];

    return [
      "<tr>",
      "<td>",
      renderDomainPreview(entry),
      "</td>",
      `<td>${renderIcons(siteIcons, "site")}</td>`,
      `<td>${renderIcons(gstaticIcons, "gstatic")}</td>`,
      "</tr>",
    ].join("");
  }).join("");
}

function renderTileGrid(entries) {
  return entries.length
    ? `<div class="tile-grid">${entries.map((entry) => renderTileCard(entry)).join("")}</div>`
    : "";
}

function render() {
  if (state.error) {
    renderError(state.error);
    return;
  }

  const entries = filteredEntries();
  const pages = totalPages(entries);
  const currentPage = Math.min(getCurrentPage(), pages);
  setCurrentPage(currentPage);

  const { pageSize, start } = pageRange(entries);
  const visible = entries.slice(start, start + pageSize);

  summary.textContent = `${entries.length} matching domain${entries.length === 1 ? "" : "s"}`;
  pageSummary.textContent = entries.length === 0
    ? "No results"
    : `Showing ${start + 1}-${start + visible.length} of ${entries.length}`;

  rowsNode.innerHTML = renderContentRows(visible);
  tileViewNode.innerHTML = renderTileGrid(visible);

  const hasResults = visible.length > 0;
  emptyNode.hidden = hasResults;
  syncViewControls(hasResults);
  renderPager(pages, currentPage);
  renderIndexPanel();
}

async function readJson(relativePath) {
  const response = await fetch(toSiteUrl(relativePath), { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load ${relativePath}: ${response.status}`);
  }
  return response.json();
}

async function loadCatalog() {
  try {
    const index = await readJson("index.json");
    const domainEntries = Object.entries(index.domains || {});

    const loadedEntries = await Promise.all(domainEntries.map(async ([domain, folder]) => {
      try {
        const manifest = await readJson(`${folder}/manifest.json`);
        return buildCatalogEntry(domain, folder, manifest);
      } catch (error) {
        console.error(error);
        return {
          domain,
          folder,
          icons: [],
          manifest: null,
          manifestUrl: toSiteUrl(`${folder}/manifest.json`),
          previewUrl: toSiteUrl(`${folder}/favicon.png`),
        };
      }
    }));

    state.index = index;
    state.entries = loadedEntries.sort((left, right) => left.domain.localeCompare(right.domain));

    const tag = index.tag || "snapshot";
    tagNode.textContent = tag;
    footerTagNode.textContent = tag;
    exportedAtNode.textContent = index.exported_at || "unknown";
    searchInput.placeholder = searchPlaceholder(state.entries);
    searchInput.disabled = false;

    render();
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error);
    searchInput.disabled = true;
    render();
  }
}

searchInput.addEventListener("input", () => {
  setCurrentPage(1);
  render();
});

tileViewButton.addEventListener("click", () => {
  if (state.view === "tile") {
    return;
  }
  const currentPageSize = pageSizeForView(state.view);
  const firstVisibleIndex = (getCurrentPage() - 1) * currentPageSize;
  setView("tile");
  setCurrentPage(Math.floor(firstVisibleIndex / pageSizeForView("tile")) + 1);
  render();
});

contentViewButton.addEventListener("click", () => {
  if (state.view === "content") {
    return;
  }
  const currentPageSize = pageSizeForView(state.view);
  const firstVisibleIndex = (getCurrentPage() - 1) * currentPageSize;
  setView("content");
  setCurrentPage(Math.floor(firstVisibleIndex / pageSizeForView("content")) + 1);
  render();
});

rowsNode.addEventListener("click", handleManifestTrigger);
tileViewNode.addEventListener("click", handleManifestTrigger);

themeToggleButton.addEventListener("click", () => {
  applyTheme(currentTheme() === "dark" ? "light" : "dark");
});

indexMenuButton.addEventListener("click", () => {
  if (indexDialogNode.open) {
    indexDialogNode.close();
  } else {
    indexDialogNode.showModal();
    indexMenuButton.setAttribute("aria-expanded", "true");
  }
  renderIndexPanel();
});

indexCloseNode.addEventListener("click", () => {
  indexDialogNode.close();
  renderIndexPanel();
});

indexDialogNode.addEventListener("close", () => {
  indexMenuButton.setAttribute("aria-expanded", "false");
  renderIndexPanel();
});

manifestCloseNode.addEventListener("click", () => {
  manifestDialogNode.close();
  renderManifestDialog();
});

manifestDialogNode.addEventListener("close", () => {
  renderManifestDialog();
});

setIconPath(indexIconPath, mdiFileDocumentOutline);
setIconPath(githubIconPath, mdiGithub);
setIconPath(searchIconPath, mdiMagnify);
setIconPath(tileViewIconPath, mdiViewGridOutline);
setIconPath(contentViewIconPath, mdiTableLarge);
setIconPath(closeIconPath, mdiClose);
setIconPath(manifestCloseIconPath, mdiClose);
setIconPath(brandIconPath, mdiImageMultiple);
setIconPath(footerBrandIconPath, mdiImageMultiple);
applyTheme(currentTheme());
loadCatalog();
