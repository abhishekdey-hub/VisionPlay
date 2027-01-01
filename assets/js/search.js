document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("app-search-input");
  const voiceBtn = document.getElementById("voice-search-btn");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const statusEl = document.getElementById("search-status");
  const clearBtn = document.getElementById("clear-search-btn");
  const resultsEl = document.getElementById("search-results");

  const FAVORITES_KEY = "visionplay_favorites";
  let appsData = [];
  let activeFilter = "all";
  let showAllExplicitly = false;
  let searchTimer = null;

  const jsonUrl = window.SEARCH_JSON_URL || "/search.json";
  const siteBaseUrl = (window.SITE_BASE_URL || (window.location.origin + "/")).replace(/\/?$/, "/");

  const categorySlugMap = {
    "Games": "games/",
    "OCR": "optical-character-recognition/",
    "Screen Readers": "screen-readers/",
    "Text-to-Speech": "text-to-speech/",
    "Tools": "tools/",
    "Vision": "vision/"
  };

  function slugify(text) {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parts[2];
    if (monthIndex < 0 || monthIndex > 11) return dateStr;
    return months[monthIndex] + " " + day + ", " + year;
  }

  function getFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavorites(list) {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("Could not save favorites:", e);
    }
  }

  function updateFavoriteButtonUI(btn, appName, saved) {
    btn.classList.toggle("saved", saved);
    btn.setAttribute("aria-pressed", saved ? "true" : "false");
    btn.textContent = saved ? "Saved" : "Save to Favorites";
    btn.setAttribute(
      "aria-label",
      saved ? "Remove " + appName + " from Favorites" : "Save " + appName + " to Favorites"
    );
  }

  function syncAllFavoriteButtons() {
    const favs = getFavorites();
    document.querySelectorAll(".fav-app-btn").forEach(function (btn) {
      const name = btn.getAttribute("data-app-name");
      if (name) {
        updateFavoriteButtonUI(btn, name, favs.includes(name));
      }
    });
  }

  // Sync static category page buttons on initial load
  syncAllFavoriteButtons();

  // Global Favorite Toggle Handler
  document.addEventListener("click", function (e) {
    const favBtn = e.target.closest(".fav-app-btn");
    if (!favBtn) return;

    const appName = favBtn.getAttribute("data-app-name");
    if (!appName) return;

    let favs = getFavorites();
    let savedNow = false;

    if (favs.includes(appName)) {
      favs = favs.filter(function (item) { return item !== appName; });
      savedNow = false;
    } else {
      favs.push(appName);
      savedNow = true;
    }

    saveFavorites(favs);
    syncAllFavoriteButtons();

    if (statusEl) {
      statusEl.textContent = savedNow
        ? appName + " added to Saved Apps (" + favs.length + " total)."
        : appName + " removed from Saved Apps (" + favs.length + " remaining).";
    }

    if (activeFilter === "saved") {
      runSearchAndFilter();
    }
  });

  // Global Share Handler
  document.addEventListener("click", function (e) {
    const btn = e.target.closest(".share-app-btn");
    if (!btn) return;

    const appName = btn.getAttribute("data-app-name") || "VisionPlay App";
    const appDesc = btn.getAttribute("data-app-desc") || "";
    const appUrl = btn.getAttribute("data-app-url") || window.location.href;
    const shareText = appName + " - " + appDesc + " (Available on VisionPlay)";

    if (navigator.share) {
      navigator.share({
        title: appName + " | VisionPlay",
        text: shareText,
        url: appUrl
      }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(appName + ": " + appUrl).then(function () {
        const originalText = btn.textContent;
        btn.textContent = "Link Copied!";
        if (statusEl) statusEl.textContent = "Share link copied to clipboard for " + appName;
        setTimeout(function () {
          btn.textContent = originalText;
        }, 2000);
      });
    }
  });

  if (!searchInput || !resultsEl) return;

  fetch(jsonUrl)
    .then(function (response) { return response.json(); })
    .then(function (data) {
      appsData = data.sort(function (a, b) {
        return (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" });
      });
    })
    .catch(function (err) {
      console.error("Search data load error:", err);
    });

  function hasDirectApk(app) {
    return Boolean(app.apk_url || (app.downloads && app.downloads.length > 0));
  }

  function hasPlayStore(app) {
    return Boolean(app.playstore_url);
  }

  function clearAllResults() {
    searchInput.value = "";
    activeFilter = "all";
    showAllExplicitly = false;
    resultsEl.innerHTML = "";
    statusEl.textContent = "";
    if (clearBtn) clearBtn.hidden = true;

    filterBtns.forEach(function (b) {
      const isAll = b.getAttribute("data-filter") === "all";
      b.classList.toggle("active", isAll);
      b.setAttribute("aria-pressed", isAll ? "true" : "false");
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      clearAllResults();
      searchInput.focus();
    });
  }

  function runSearchAndFilter() {
    const query = searchInput.value.trim();
    const qLower = query.toLowerCase();
    const favs = getFavorites();

    if (!query && activeFilter === "all" && !showAllExplicitly) {
      resultsEl.innerHTML = "";
      statusEl.textContent = "";
      if (clearBtn) clearBtn.hidden = true;
      return;
    }

    const matches = appsData.filter(function (app) {
      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "saved" && favs.includes(app.name)) ||
        (activeFilter === "new" && Boolean(app.new)) ||
        (activeFilter === "apk" && hasDirectApk(app)) ||
        (activeFilter === "playstore" && hasPlayStore(app));

      if (!matchesFilter) return false;
      if (!query) return true;

      return (
        (app.name && app.name.toLowerCase().includes(qLower)) ||
        (app.description && app.description.toLowerCase().includes(qLower)) ||
        (app.category && app.category.toLowerCase().includes(qLower))
      );
    });

    if (activeFilter === "new") {
      matches.sort(function (a, b) {
        const dateA = a.added_date || "";
        const dateB = b.added_date || "";
        if (dateA !== dateB) {
          return dateB.localeCompare(dateA);
        }
        return (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" });
      });
    }

    renderResults(matches, query);
  }

  function appendMetaItem(parent, label, value, addSeparator) {
    if (addSeparator) {
      parent.appendChild(document.createTextNode(" | "));
    }
    const strong = document.createElement("strong");
    strong.textContent = label + ":";
    parent.appendChild(strong);
    parent.appendChild(document.createTextNode(" " + value));
  }

  function renderResults(matches, query) {
    resultsEl.innerHTML = "";
    if (clearBtn) clearBtn.hidden = false;

    const filterLabel =
      activeFilter === "saved" ? " (Saved Apps)" :
      activeFilter === "new" ? " (New Arrivals)" :
      activeFilter === "apk" ? " (Direct APK)" :
      activeFilter === "playstore" ? " (Play Store)" :
      (showAllExplicitly && !query ? " (All Apps A–Z)" : "");

    if (matches.length === 0) {
      if (activeFilter === "saved" && !query) {
        statusEl.textContent = "You have no saved apps yet. Tap 'Save to Favorites' on any app card to bookmark it.";
      } else {
        statusEl.textContent = query
          ? 'No apps found matching "' + query + '"' + filterLabel + "."
          : "No apps found for this filter.";
      }
      return;
    }

    statusEl.textContent =
      matches.length +
      (matches.length === 1 ? " app found" : " apps found") +
      filterLabel + ":";

    const fragment = document.createDocumentFragment();
    const favs = getFavorites();

    matches.forEach(function (app) {
      const article = document.createElement("article");
      article.className = "app-card";

      const title = document.createElement("h3");
      title.textContent = app.name + " ";
      if (app.new) {
        const badge = document.createElement("span");
        badge.className = "new-badge";
        badge.textContent = "New";
        title.appendChild(badge);
      }
      article.appendChild(title);

      const meta = document.createElement("p");
      meta.className = "app-meta";
      appendMetaItem(meta, "Category", app.category || "", false);
      if (app.version) {
        appendMetaItem(meta, "APK Version", app.version, true);
      }
      if (app.added_date) {
        appendMetaItem(meta, "Updated", formatDate(app.added_date), true);
      }
      article.appendChild(meta);

      const desc = document.createElement("p");
      desc.textContent = app.description || "";
      article.appendChild(desc);

      const ul = document.createElement("ul");

      if (app.playstore_url) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = app.playstore_url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "View " + app.name + " on Play Store";
        li.appendChild(a);
        ul.appendChild(li);
      }

      if (app.apk_url) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = app.apk_url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "Download " + app.name + " Direct APK" + (app.size ? " (" + app.size + ")" : "");
        li.appendChild(a);
        ul.appendChild(li);
      }

      if (app.downloads && Array.isArray(app.downloads)) {
        app.downloads.forEach(function (dl) {
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = dl.url;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = dl.label;
          li.appendChild(a);
          ul.appendChild(li);
        });
      }

      const actionLi = document.createElement("li");
      actionLi.className = "card-actions";

      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "fav-app-btn";
      favBtn.setAttribute("data-app-name", app.name);
      updateFavoriteButtonUI(favBtn, app.name, favs.includes(app.name));

      const shareBtn = document.createElement("button");
      shareBtn.type = "button";
      shareBtn.className = "share-app-btn";
      shareBtn.textContent = "Share " + app.name;
      shareBtn.setAttribute("aria-label", "Share " + app.name);
      shareBtn.setAttribute("data-app-name", app.name);
      shareBtn.setAttribute("data-app-desc", app.description || "");
      const catFolder = categorySlugMap[app.category] || "";
      shareBtn.setAttribute("data-app-url", siteBaseUrl + catFolder + "#" + slugify(app.name));

      const reportLink = document.createElement("a");
      const subject = encodeURIComponent("Broken Link Report: " + app.name);
      const body = encodeURIComponent("Hi Abhishek, the download link for " + app.name + " on VisionPlay is not working.");
      reportLink.href = "mailto:Abhishekdey297@yahoo.com?subject=" + subject + "&body=" + body;
      reportLink.setAttribute("aria-label", "Report broken link for " + app.name);
      reportLink.textContent = "Report Broken Link";

      actionLi.appendChild(favBtn);
      actionLi.appendChild(shareBtn);
      actionLi.appendChild(reportLink);
      ul.appendChild(actionLi);

      article.appendChild(ul);
      fragment.appendChild(article);
      fragment.appendChild(document.createElement("hr"));
    });

    resultsEl.appendChild(fragment);
  }

  searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    if (!searchInput.value.trim() && activeFilter === "all") {
      showAllExplicitly = false;
    }
    searchTimer = setTimeout(runSearchAndFilter, 150);
  });

  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      clearTimeout(searchTimer);
      runSearchAndFilter();
      searchInput.blur();
    }
  });

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFilter = this.getAttribute("data-filter") || "all";
      if (activeFilter === "all") {
        showAllExplicitly = true;
      }
      filterBtns.forEach(function (b) {
        const isSelected = b === btn;
        b.classList.toggle("active", isSelected);
        b.setAttribute("aria-pressed", isSelected ? "true" : "false");
      });
      runSearchAndFilter();
    });
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition && voiceBtn) {
    voiceBtn.hidden = false;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    voiceBtn.addEventListener("click", function () {
      try {
        recognition.start();
        voiceBtn.textContent = "Listening...";
        voiceBtn.classList.add("listening");
        statusEl.textContent = "Listening... Please speak the app name.";
      } catch (e) {
        recognition.stop();
      }
    });

    recognition.onresult = function (event) {
      const spokenText = event.results[0][0].transcript;
      searchInput.value = spokenText;
      runSearchAndFilter();
      searchInput.focus();
    };

    recognition.onerror = function (event) {
      statusEl.textContent = "Voice search error (" + event.error + "). Please try typing.";
    };

    recognition.onend = function () {
      voiceBtn.textContent = "Voice Search";
      voiceBtn.classList.remove("listening");
    };
  }
});
