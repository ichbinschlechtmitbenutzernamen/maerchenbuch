/* Friedas Märchenbuch
   Data-driven picture book. Tales live in maerchen/index.json. */
(function () {
  "use strict";

  const TOC_PER_PAGE = 5;
  const PAGE_TONE = "#f3e2c2";
  let pageFlip = null;
  let model = null;
  let moonSeq = 0;

  function el(tag, attrs, kids) {
    const node = document.createElement(tag);
    const props = attrs || {};
    Object.keys(props).forEach(function (key) {
      const value = props[key];
      if (value == null) return;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else node.setAttribute(key, value);
    });
    (kids || []).forEach(function (kid) {
      if (kid) node.append(kid);
    });
    return node;
  }

  function taleFile(folder, file) {
    return (
      "maerchen/" +
      encodeURIComponent(folder) +
      "/" +
      file
        .split("/")
        .map(function (part) {
          return encodeURIComponent(part);
        })
        .join("/")
    );
  }

  function bookVersion() {
    return window.BOOK_VERSION || "dev";
  }

  function withVersion(url) {
    if (!url) return url;
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(bookVersion());
  }

  function fetchJson(url) {
    return fetch(withVersion(url), { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error(url + " (" + res.status + ")");
      return res.json();
    });
  }

  function kicker(text) {
    return el("p", { class: "kicker", text: text });
  }

  function rule() {
    const node = el("div", { class: "rule" });
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function frame() {
    const node = el("div", { class: "frame" });
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function sheet(className) {
    return el("div", { class: "page " + className, "data-density": "soft" });
  }

  function moonSvg() {
    const id = "moonGlow" + ++moonSeq;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 160 120");
    svg.setAttribute("class", "moon");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<defs><radialGradient id="' +
      id +
      '" cx="36%" cy="36%" r="68%">' +
      '<stop offset="0%" stop-color="#fff6d2"/>' +
      '<stop offset="48%" stop-color="#f2c56a"/>' +
      '<stop offset="100%" stop-color="#e0a23a"/>' +
      "</radialGradient></defs>" +
      '<g fill="#c8923a">' +
      '<circle cx="22" cy="30" r="1.3"/>' +
      '<circle cx="138" cy="24" r="1.15"/>' +
      '<circle cx="124" cy="52" r="1.5"/>' +
      '<circle cx="40" cy="16" r="1"/>' +
      '<path d="M48 20l1.1 3 3.2.25-2.45 2.1.75 3.15L48 27.1 44.4 29.5l.75-3.15-2.45-2.1 3.2-.25z"/>' +
      "</g>" +
      '<circle cx="78" cy="66" r="26" fill="url(#' +
      id +
      ')"/>' +
      '<circle cx="93" cy="57" r="20" fill="' +
      PAGE_TONE +
      '"/>';
    return svg;
  }

  function splitTitle(title) {
    const parts = String(title).trim().split(/\s+/);
    if (parts.length < 2) return [title, ""];
    if (parts.length === 2) return parts;
    return [parts[0], parts.slice(1).join(" ")];
  }

  function makeWelcome(bookTitle) {
    const page = sheet("front-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    inner.append(
      kicker("Zum Vorlesen"),
      el("h2", { class: "front-title", text: bookTitle }),
      rule(),
      el("p", { class: "front-dedication", text: "Für Frieda" }),
      moonSvg(),
      el("p", {
        class: "front-lead",
        text: "Tippe rechts einen Titel an, dann schlägt das Buch das Märchen auf.",
      })
    );
    page.append(frame(), inner);
    return page;
  }

  function makeTocPage(chunk, taleMeta, continued) {
    const page = sheet("toc-page");
    const inner = el("div", { class: "sheet-inner toc-inner" });
    inner.append(
      kicker(continued ? "Weiter" : "Inhalt"),
      el("h2", { class: "toc-heading", text: "Inhaltsverzeichnis" }),
      rule()
    );
    const list = el("div", { class: "toc-list" });
    chunk.forEach(function (entry) {
      const meta = taleMeta[entry.number - 1];
      const button = el("button", {
        class: "toc-entry",
        type: "button",
        "data-goto": String(meta.titleIndex),
      });
      button.append(
        el("span", { class: "toc-num", text: String(entry.number) }),
        el("span", { class: "toc-name", text: entry.title })
      );
      button.setAttribute("aria-label", entry.title + " aufschlagen");
      list.append(button);
    });
    inner.append(list, el("p", { class: "toc-hint", text: "Tippe auf einen Titel." }));
    page.append(frame(), inner);
    return page;
  }

  function makeFiller() {
    const page = sheet("filler-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    inner.append(moonSvg(), kicker("Es war einmal"));
    page.append(frame(), inner);
    return page;
  }

  function makeTitleLeft(bookTitle) {
    const page = sheet("front-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    inner.append(
      kicker("Es war einmal"),
      moonSvg(),
      rule(),
      el("p", { class: "front-lead", text: "Ein Märchen aus" }),
      el("p", { class: "front-dedication", text: bookTitle })
    );
    page.append(frame(), inner);
    return page;
  }

  function makeTitleRight(title) {
    const page = sheet("front-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    inner.append(
      kicker("Märchen"),
      el("h2", { class: "tale-title", text: title }),
      rule(),
      el("p", { class: "begin-note", text: "Blättere um, dann beginnt die Geschichte." })
    );
    page.append(frame(), inner);
    return page;
  }

  function openingMarkLength(text) {
    const marks = /^[\s"'«»‹›„“”‚‘’.,;:!?¡¿…()\[\]{}\u2010-\u2015\u2018-\u201F\u2039\u203A\u00AB\u00BB]+/;
    const found = String(text || "").match(marks);
    return found ? found[0].length : 0;
  }

  function makeTextPage(tale, spread) {
    const data = spread.page;
    const text = String(data.text || "");
    const page = sheet("text-page");
    const inner = el("div", { class: "sheet-inner story" });
    const paragraph = el("p", { class: "story-text" });
    const markLength = openingMarkLength(text);
    const letter = text.charAt(markLength);
    const initial = String(data.initial || letter || "A").toUpperCase();
    const matches =
      !!letter && letter.toLocaleLowerCase("de") === initial.toLocaleLowerCase("de");
    const prefix = text.slice(0, markLength).replace(/^\s+/, "");
    const rest = matches ? text.slice(markLength + 1) : text;
    const img = document.createElement("img");
    img.className = "dropcap";
    img.alt = "";
    img.draggable = false;
    img.src = taleFile(tale.folder, "initials/" + initial + ".jpg");
    img.addEventListener("error", function () {
      img.replaceWith(el("span", { class: "dropcap dropcap-fallback", text: initial }));
    });
    const shown = el("span", { "aria-hidden": "true" });
    if (matches && prefix) shown.append(el("span", { class: "opening-mark", text: prefix }));
    shown.append(document.createTextNode(matches ? rest : text));
    paragraph.lang = "de";
    paragraph.append(img, el("span", { class: "sr-only", text: matches ? text : "" }), shown);
    inner.append(paragraph, el("span", { class: "folio", text: String(data.page) }));
    page.append(frame(), inner);
    return page;
  }

  function makePicturePage(tale, spread, taleIndex) {
    const page = el("div", { class: "page picture-page", "data-density": "soft" });
    page._bookOriginal = true;
    page.dataset.pageIndex = String(spread.imageIndex);
    const stillName = spread.page.poster || spread.page.image;
    const img = document.createElement("img");
    img.className = "poster";
    img.alt = spread.page.image_description || "";
    img.draggable = false;
    img.src = taleFile(tale.folder, stillName);
    img.addEventListener("error", function () {
      const fallback = taleFile(tale.folder, spread.page.image);
      if (img.getAttribute("src") !== fallback) img.src = fallback;
    });
    page.append(img);
    if (spread.page.video) {
      // The clip is mounted later, and only for the open spread plus the
      // next one. iOS Safari plays the earliest <video> elements and never
      // delivers data for later ones, so a tag per page leaves tale 2 still.
      page.dataset.videoSrc = taleFile(tale.folder, spread.page.video);
      page.dataset.posterSrc = img.src;
      page.dataset.story = "t" + (taleIndex + 1) + "p" + spread.page.page;
      page.classList.add("has-video");
      const hit = el("button", {
        class: "video-hit",
        type: "button",
        "aria-label": "Bild bewegen",
      });
      hit.hidden = true;
      page.append(hit);
    }
    return page;
  }

  function makeEndLeft(tale) {
    const page = sheet("end-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    const button = el("button", {
      class: "end-button",
      type: "button",
      text: "Zurück zum Inhaltsverzeichnis",
      "data-goto": "0",
    });
    inner.append(
      kicker(tale.title),
      el("h2", { class: "end-word", text: "Ende" }),
      rule(),
      button
    );
    page.append(frame(), inner);
    return page;
  }

  function makeEndRight() {
    const page = sheet("night-page");
    const inner = el("div", { class: "sheet-inner center-page" });
    inner.append(
      moonSvg(),
      el("h2", { class: "good-night", text: "Gute Nacht" }),
      el("p", {
        class: "night-lead",
        text: "Und wenn du heute Nacht aus dem Fenster schaust, siehst du den Stern vielleicht auch.",
      })
    );
    page.append(frame(), inner);
    return page;
  }

  function planBook(bookTitle, tales) {
    const entries = tales.map(function (tale, index) {
      return { number: index + 1, title: tale.title };
    });
    const entryPages = Math.max(1, Math.ceil(entries.length / TOC_PER_PAGE));
    let tocCount = 1 + entryPages;
    if (tocCount % 2 === 1) tocCount += 1;

    let cursor = tocCount;
    const taleMeta = tales.map(function (tale) {
      const titleIndex = cursor;
      cursor += 2;
      const spreads = (tale.story.pages || []).map(function (page) {
        const textIndex = cursor;
        cursor += 2;
        return { textIndex: textIndex, imageIndex: textIndex + 1, page: page };
      });
      const endIndex = cursor;
      cursor += 2;
      return {
        folder: tale.folder,
        title: tale.title,
        story: tale.story,
        titleIndex: titleIndex,
        spreads: spreads,
        endIndex: endIndex,
      };
    });

    const pages = [makeWelcome(bookTitle)];
    const chunks = [];
    for (let i = 0; i < entryPages; i += 1) {
      chunks.push(entries.slice(i * TOC_PER_PAGE, (i + 1) * TOC_PER_PAGE));
    }
    pages.push(makeTocPage(chunks[0] || [], taleMeta, false));
    const extra = chunks.slice(1);
    while (pages.length < tocCount) {
      if (extra.length) pages.push(makeTocPage(extra.shift(), taleMeta, true));
      else pages.push(makeFiller());
    }

    taleMeta.forEach(function (tale, taleIndex) {
      pages.push(makeTitleLeft(bookTitle));
      pages.push(makeTitleRight(tale.title));
      tale.spreads.forEach(function (spread) {
        pages.push(makeTextPage(tale, spread));
        pages.push(makePicturePage(tale, spread, taleIndex));
      });
      pages.push(makeEndLeft(tale));
      pages.push(makeEndRight());
    });

    const images = [];
    pages.forEach(function (page) {
      page.querySelectorAll("img").forEach(function (img) {
        if (img.getAttribute("src")) images.push(img.getAttribute("src"));
      });
    });

    return { pages: pages, images: images, taleMeta: taleMeta, tocIndex: 0 };
  }

  function preload(urls) {
    return Promise.all(
      urls.map(function (src) {
        return new Promise(function (resolve) {
          const img = new Image();
          img.onload = function () {
            resolve(true);
          };
          img.onerror = function () {
            resolve(false);
          };
          img.src = src;
        });
      })
    );
  }

  function fitVisibleText() {
    document.querySelectorAll(".story-text").forEach(function (node) {
      if (node.clientHeight < 20) return;
      node.style.fontSize = "";
      let size = parseFloat(getComputedStyle(node).fontSize);
      let guard = 0;
      while (node.scrollHeight > node.clientHeight + 1 && size > 14 && guard < 40) {
        size -= 0.4;
        node.style.fontSize = size.toFixed(2) + "px";
        guard += 1;
      }
    });
  }

  function scheduleFit() {
    fitVisibleText();
    requestAnimationFrame(fitVisibleText);
  }

  function announce(index) {
    const live = document.getElementById("live");
    if (!live || !model) return;
    if (index <= 0) {
      live.textContent = "Inhaltsverzeichnis";
      return;
    }
    for (let i = 0; i < model.taleMeta.length; i += 1) {
      const tale = model.taleMeta[i];
      if (index === tale.titleIndex) {
        live.textContent = tale.title;
        return;
      }
      for (let s = 0; s < tale.spreads.length; s += 1) {
        const spread = tale.spreads[s];
        if (index === spread.textIndex) {
          live.textContent = tale.title + ", Seite " + spread.page.page;
          return;
        }
      }
      if (index === tale.endIndex) {
        live.textContent = "Ende. " + tale.title;
        return;
      }
    }
  }

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let debugOn = /(?:\?|&)debug=1(?:&|$)/.test(location.search);
  let debugTimer = 0;
  let titleTaps = 0;
  let titleTapAt = 0;
  let titlePress = 0;
  const playLog = [];
  let playCount = 0;
  let lastTimes = {};
  let retryTimer = 0;

  function standaloneMode() {
    const media = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    return navigator.standalone === true || media === true;
  }

  function storyTag(page) {
    if (page && page.dataset.story) return page.dataset.story;
    const idx = page ? Number(page.dataset.pageIndex) : NaN;
    if (model && page) {
      for (let t = 0; t < model.taleMeta.length; t += 1) {
        const spreads = model.taleMeta[t].spreads;
        for (let s = 0; s < spreads.length; s += 1) {
          if (spreads[s].imageIndex === idx) return "t" + (t + 1) + "p" + spreads[s].page.page;
        }
      }
    }
    return "idx" + idx;
  }

  function videoLine(page, current) {
    const video = videoOf(page);
    const tag = storyTag(page);
    const file = ((video && (video.currentSrc || video.dataset.src)) || page.dataset.videoSrc || "")
      .split("/")
      .pop();
    if (!video) return (current ? "NOW " : "") + tag + " idx" + page.dataset.pageIndex + " (no element)";
    const time = video.currentTime || 0;
    const prev = lastTimes[tag];
    if (current && !video.paused && typeof prev === "number" && time > prev + 0.01) videoLine.advancing = true;
    lastTimes[tag] = time;
    return (
      (current ? "NOW " : "") +
      tag +
      " idx" +
      page.dataset.pageIndex +
      " " +
      (video.paused ? "paused" : "PLAY") +
      " t=" +
      time.toFixed(2) +
      " rs=" +
      video.readyState +
      " ns=" +
      video.networkState +
      " " +
      (file || "—") +
      (video.dataset.playError ? " err=" + video.dataset.playError : "")
    );
  }

  function updateDebug() {
    let box = document.getElementById("video-debug");
    if (!debugOn) {
      if (box) box.hidden = true;
      if (debugTimer) {
        clearInterval(debugTimer);
        debugTimer = 0;
      }
      return;
    }
    if (!box) {
      box = document.createElement("div");
      box.id = "video-debug";
      document.body.appendChild(box);
    }
    box.hidden = false;
    if (!box.dataset.bound) {
      box.dataset.bound = "1";
      box.addEventListener("click", function () {
        box.classList.toggle("is-open");
        updateDebug();
      });
    }
    if (!debugTimer) debugTimer = setInterval(updateDebug, 400);
    const pages = originalPicturePages();
    const visible = videosInVisibleSpread();
    const now = [];
    const rest = [];
    pages.forEach(function (page) {
      (visible.indexOf(page) !== -1 ? now : rest).push(page);
    });
    videoLine.advancing = false;
    const lines = [];
    lines.push(
      "build " +
        bookVersion() +
        "  page " +
        (pageFlip ? pageFlip.getCurrentPageIndex() : "—") +
        " " +
        (pageFlip && pageFlip.getOrientation ? pageFlip.getOrientation() : "—") +
        " spread " +
        (pageFlip ? currentSpreadIndex() : "—")
    );
    lines.push(
      "motion " +
        String(prefersStill()) +
        "  standalone " +
        String(standaloneMode()) +
        "  plays " +
        playCount +
        "  videos " +
        document.querySelectorAll("video.page-video").length
    );
    if (!now.length) lines.push("NOW — no clip on this spread");
    now.forEach(function (page) {
      lines.push(videoLine(page, true));
    });
    if (playLog.length) lines.push(playLog.slice(-4).join("\n"));
    if (box.classList.contains("is-open")) {
      rest.forEach(function (page) {
        lines.push(videoLine(page, false));
      });
    } else if (rest.length) lines.push("+" + rest.length + " more — tap");
    const scroll = box.scrollTop;
    box.textContent = "";
    const dot = document.createElement("span");
    dot.className = "dot" + (videoLine.advancing ? " is-on" : "");
    box.appendChild(dot);
    box.appendChild(document.createTextNode(lines.join("\n")));
    box.scrollTop = scroll;
  }

  function recordPlay(video, phase, detail) {
    playCount += 1;
    const home = video && (video._home || (video.closest && video.closest(".picture-page")));
    const tag = home ? storyTag(home) : "?";
    const name = video && video.dataset.src ? video.dataset.src.split("/").slice(-1)[0] : "?";
    const line = "#" + playCount + " " + phase + " " + tag + " " + name + " " + detail;
    playLog.push(line);
    if (playLog.length > 8) playLog.shift();
    if (video) video.dataset.playError = phase === "resolved" ? "" : detail;
    updateDebug();
  }

  function noteTitleTap(event) {
    const title = event.target.closest && event.target.closest("#cover-title, .front-title");
    if (!title) return;
    const now = Date.now();
    if (now - titleTapAt > 2500) titleTaps = 0;
    titleTapAt = now;
    titleTaps += 1;
    if (titleTaps < 5) return;
    titleTaps = 0;
    debugOn = !debugOn;
    updateDebug();
  }

  function prefersStill() {
    return motionQuery.matches;
  }

  function originalPicturePages() {
    return Array.prototype.filter.call(document.querySelectorAll(".picture-page"), function (page) {
      return page._bookOriginal && page.classList.contains("has-video");
    });
  }

  function gestureSlot() {
    let slot = document.getElementById("video-gesture-slot");
    if (slot) return slot;
    slot = document.createElement("div");
    slot.id = "video-gesture-slot";
    slot.setAttribute("aria-hidden", "true");
    document.body.appendChild(slot);
    return slot;
  }

  function videoOf(page) {
    if (!page) return null;
    const inside = page.querySelector("video.page-video");
    if (inside) return inside;
    const outside = document.querySelectorAll("#live-video video.page-video, #video-gesture-slot video.page-video");
    for (let i = 0; i < outside.length; i += 1) {
      if (outside[i]._home === page) return outside[i];
    }
    return null;
  }

  function mountedVideos() {
    return Array.prototype.slice.call(document.querySelectorAll("video.page-video"));
  }

  function createVideoElement(page) {
    const video = document.createElement("video");
    video.className = "page-video";
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.controls = false;
    video.preload = "none";
    video.autoplay = false;
    video.disablePictureInPicture = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("preload", "none");
    video.setAttribute("disablepictureinpicture", "");
    video.setAttribute("disableremoteplayback", "");
    video.setAttribute("controlslist", "nodownload nofullscreen noremoteplayback");
    video.setAttribute("aria-hidden", "true");
    video.tabIndex = -1;
    video.dataset.src = page.dataset.videoSrc || "";
    video.dataset.poster = page.dataset.posterSrc || "";
    video._home = page;
    const hit = page.querySelector(".video-hit");
    video._next = hit || null;
    if (hit) page.insertBefore(video, hit);
    else page.appendChild(video);
    return video;
  }

  function videoFor(page) {
    const existing = videoOf(page);
    if (existing) return existing;
    const mounted = mountedVideos();
    if (mounted.length >= 2) {
      const spare = mounted.filter(function (video) {
        return video._home !== page;
      })[0];
      if (spare) releaseVideo(spare);
    }
    return createVideoElement(page);
  }

  function unpark(video) {
    if (!video || !video._home || video.parentNode === video._home) return;
    video._home.insertBefore(video, video._next || null);
  }

  function suspendVideos() {
    hideLive();
    originalPicturePages().forEach(function (page) {
      page.classList.add("is-suspended");
      page.classList.remove("is-playing");
      const video = videoOf(page);
      if (!video) return;
      unpark(video);
      video.autoplay = false;
      video.removeAttribute("autoplay");
      if (!video.paused) video.pause();
    });
  }

  function primeVideo(video) {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    if (video.dataset.poster) video.poster = video.dataset.poster;
  }

  function ensureVideoSrc(video) {
    const raw = video.dataset.src;
    if (!raw) return;
    const src = withVersion(raw);
    if (video.dataset.loaded === src) return;
    primeVideo(video);
    // Assigning src starts the load. An extra load() aborts a play()
    // that WebKit has only just accepted.
    video.preload = "auto";
    video.src = src;
    video.dataset.loaded = src;
  }

  function releaseVideo(video) {
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.dataset.loaded = "";
    video._home = null;
    if (video.parentNode) video.parentNode.removeChild(video);
  }

  function setGestureTarget(page, on) {
    const hit = page.querySelector(".video-hit");
    if (!hit) return;
    hit.hidden = !on;
    page.classList.toggle("needs-gesture", on);
  }

  function spreadIndexOf(pageIndex) {
    if (!pageFlip) return null;
    return pageFlip.getPageCollection().getSpreadIndexByPage(Number(pageIndex));
  }

  function currentSpreadIndex() {
    if (!pageFlip) return null;
    return pageFlip.getPageCollection().getCurrentSpreadIndex();
  }

  function videoPageBySpread(spreadIndex) {
    return (
      originalPicturePages().find(function (page) {
        return spreadIndexOf(page.dataset.pageIndex) === spreadIndex;
      }) || null
    );
  }

  function openVideoPage() {
    const found = videosInVisibleSpread();
    return found.length ? found[0] : null;
  }

  function videosInVisibleSpread() {
    if (!pageFlip) return [];
    const idx = pageFlip.getCurrentPageIndex();
    const orient = pageFlip.getOrientation ? pageFlip.getOrientation() : "landscape";
    const ids = orient === "portrait" ? [idx] : [idx, idx + 1];
    const byIndex = originalPicturePages().filter(function (page) {
      return ids.indexOf(Number(page.dataset.pageIndex)) !== -1;
    });
    if (byIndex.length) return byIndex;
    return originalPicturePages().filter(pageIsOnScreen);
  }

  function liveLayer() {
    let layer = document.getElementById("live-video");
    if (layer) return layer;
    layer = document.createElement("div");
    layer.id = "live-video";
    layer.hidden = true;
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    return layer;
  }

  function hideLive() {
    const layer = document.getElementById("live-video");
    if (layer) layer.hidden = true;
  }

  function showLive(page) {
    const video = videoOf(page);
    if (!video) return false;
    const img = page.querySelector("img.poster");
    const rect = (img || page).getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const layer = liveLayer();
    if (video.parentNode !== layer) {
      if (!video._home) {
        video._home = page;
        video._next = video.nextSibling;
      }
      layer.appendChild(video);
    }
    layer.hidden = false;
    layer.style.left = rect.left + "px";
    layer.style.top = rect.top + "px";
    layer.style.width = rect.width + "px";
    layer.style.height = rect.height + "px";
    return true;
  }

  function incomingVideoPage() {
    if (!pageFlip || !pageFlip.getFlipController) return null;
    const flip = pageFlip.getFlipController();
    const calc = flip && flip.getCalculation && flip.getCalculation();
    if (!calc || !calc.getDirection) return null;
    const back = calc.getDirection() === 1;
    const here = currentSpreadIndex();
    if (here == null) return null;
    return videoPageBySpread(here + (back ? -1 : 1));
  }

  function pageIsOnScreen(page) {
    if (!page) return false;
    const box = page.getBoundingClientRect();
    return box.width > 2 && box.height > 2 && getComputedStyle(page).display !== "none";
  }

  function playOne(page, reason) {
    if (!page || prefersStill() || !page.dataset.videoSrc) return;
    if (pageFlip && pageFlip.getState() !== "read") return;
    if (videosInVisibleSpread().indexOf(page) === -1) return;
    const video = videoFor(page);
    if (!video) return;
    ensureVideoSrc(video);
    primeVideo(video);
    page.classList.remove("is-suspended");
    // Call play() even when readyState is still 0. Waiting for loadeddata
    // never returned on the iPad for the later clips, so play() was skipped.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute("autoplay", "");
    recordPlay(video, "call", reason);
    const token = (video._playToken = (video._playToken || 0) + 1);
    let attempt;
    try {
      attempt = video.play();
    } catch (error) {
      recordPlay(video, "rejected", reason + " " + error.name + ": " + (error.message || ""));
      return;
    }
    if (!attempt || !attempt.then) {
      recordPlay(video, "resolved", reason + " sync");
      page.classList.add("is-playing");
      return;
    }
    attempt
      .then(function () {
        if (video._playToken !== token) return;
        recordPlay(video, "resolved", reason + " t=" + video.currentTime.toFixed(2));
        const stillHere = videosInVisibleSpread().indexOf(page) !== -1 && pageFlip && pageFlip.getState() === "read";
        if (!stillHere || prefersStill()) {
          if (pageFlip && pageFlip.getState() !== "read") video.pause();
          page.classList.remove("is-playing");
          return;
        }
        page.classList.add("is-playing");
        setGestureTarget(page, false);
      })
      .catch(function (error) {
        if (video._playToken !== token) return;
        recordPlay(video, "rejected", reason + " " + (error.name || "Error") + ": " + (error.message || ""));
        page.classList.remove("is-playing");
        if (error && error.name === "NotAllowedError") setGestureTarget(page, true);
      });
  }

  function playVisible(reason) {
    if (!pageFlip || prefersStill()) return;
    if (!document.body.classList.contains("book-open")) return;
    if (pageFlip.getState() !== "read") return;
    videosInVisibleSpread().forEach(function (page) {
      playOne(page, reason);
    });
    armRetry();
    updateDebug();
  }

  function armRetry() {
    clearTimeout(retryTimer);
    if (!pageFlip) return;
    const idx = pageFlip.getCurrentPageIndex();
    retryTimer = setTimeout(function () {
      if (!pageFlip || pageFlip.getCurrentPageIndex() !== idx) return;
      if (pageFlip.getState() !== "read") return;
      videosInVisibleSpread().forEach(function (page) {
        const video = videoOf(page);
        if (!video) {
          playOne(page, "retry-500");
          return;
        }
        const stuck = !video.paused && (video.currentTime < 0.05 || video.readyState < 2);
        if (video.paused || video.readyState < 2) playOne(page, "retry-500");
        else if (stuck) {
          video.pause();
          if (showLive(page)) {
            requestAnimationFrame(function () {
              playOne(page, "retry-live");
            });
          } else playOne(page, "retry-500");
        }
      });
    }, 500);
  }

  function gesturePlayIncoming() {
    if (!pageFlip || prefersStill() || !document.body.classList.contains("book-open")) return;
    if (pageFlip.getState() === "read") {
      playVisible("gesture");
      return;
    }
    const page = incomingVideoPage();
    if (page) playOne(page, "gesture-incoming");
  }

  function settleVideos() {
    if (!pageFlip) return;
    const here = currentSpreadIndex();
    const keep = [];
    originalPicturePages().forEach(function (page) {
      const spreadIdx = spreadIndexOf(page.dataset.pageIndex);
      const ahead = here == null || spreadIdx == null ? 99 : spreadIdx - here;
      if (!prefersStill() && (ahead === 0 || ahead === 1)) keep.push(page);
      else releaseVideo(videoOf(page));
    });
    if (pageFlip.getState() !== "read") {
      hideLive();
      updateDebug();
      return;
    }
    keep.forEach(function (page) {
      ensureVideoSrc(videoFor(page));
    });
    playVisible("settle");
  }

  function playFromGesture(page) {
    if (!page) return;
    playOne(page, "tap-picture");
  }

  function goTo(index) {
    if (!pageFlip) return;
    const target = Number(index);
    if (!Number.isFinite(target)) return;
    suspendVideos();
    const collection = pageFlip.getPageCollection();
    const currentSpread = collection.getCurrentSpreadIndex();
    const nextSpread = collection.getSpreadIndexByPage(target);
    if (nextSpread == null) return;
    if (Math.abs(nextSpread - currentSpread) <= 1) pageFlip.flip(target, "bottom");
    else pageFlip.turnToPage(target);
    gesturePlayIncoming();
  }

  const cover = document.getElementById("cover");

  function setCoverAngle(angle, animate) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cover.style.transition = animate
      ? "transform " + (reduce ? "0.35s" : "0.95s") + " cubic-bezier(0.22, 0.61, 0.2, 1)"
      : "none";
    cover.style.transform = "rotateY(" + angle + "deg)";
  }

  function openCover() {
    if (!document.body.classList.contains("is-ready")) return;
    if (!cover || cover.dataset.state === "open" || cover.dataset.state === "opening") return;
    cover.dataset.state = "opening";
    document.body.classList.add("book-open");
    const current = cover.style.transform || "rotateY(0deg)";
    cover.style.transition = "none";
    cover.style.transform = current;
    void cover.offsetWidth;
    setCoverAngle(-180, true);
  }

  function closeCover() {
    if (!cover) return;
    if (cover.dataset.state !== "open" && cover.dataset.state !== "opening") return;
    suspendVideos();
    if (pageFlip && pageFlip.getCurrentPageIndex() > 0) pageFlip.turnToPage(0);
    cover.classList.remove("is-away");
    cover.dataset.state = "closing";
    cover.style.transition = "none";
    cover.style.transform = "rotateY(-180deg)";
    void cover.offsetWidth;
    setCoverAngle(0, true);
  }

  if (cover) {
    cover.addEventListener("transitionend", function (event) {
      if (event.propertyName !== "transform") return;
      if (cover.dataset.state === "opening") {
        cover.dataset.state = "open";
        cover.classList.add("is-away");
      } else if (cover.dataset.state === "closing") {
        cover.dataset.state = "closed";
        document.body.classList.remove("book-open");
      }
    });

    let drag = null;
    cover.addEventListener("pointerdown", function (event) {
      if (cover.dataset.state !== "closed") return;
      if (cover.setPointerCapture) cover.setPointerCapture(event.pointerId);
      drag = { x: event.clientX, y: event.clientY, t: Date.now(), angle: 0 };
      setCoverAngle(0, false);
    });
    cover.addEventListener("pointermove", function (event) {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const angle = Math.max(-150, Math.min(0, dx * 0.16));
      drag.angle = angle;
      setCoverAngle(angle, false);
    });
    function endDrag(event) {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = Math.abs(event.clientY - drag.y);
      const dt = Date.now() - drag.t;
      const angle = drag.angle;
      drag = null;
      const flickLeft = dx < -55 && dy < 170 && dt < 650;
      const pulled = angle < -36;
      const tap = Math.abs(dx) < 14 && dy < 14;
      if (flickLeft || pulled || tap) openCover();
      else setCoverAngle(0, true);
    }
    cover.addEventListener("pointerup", endDrag);
    cover.addEventListener("pointercancel", function () {
      drag = null;
      if (cover.dataset.state === "closed") setCoverAngle(0, true);
    });
  }

  function bindBookGestures(bookEl) {
    bookEl.addEventListener("click", function (event) {
      const hit = event.target.closest(".video-hit");
      if (hit) {
        event.preventDefault();
        event.stopPropagation();
        const picture = hit.closest(".picture-page");
        if (picture) playFromGesture(picture);
        return;
      }
      const button = event.target.closest("button[data-goto]");
      if (button) {
        event.preventDefault();
        event.stopPropagation();
        goTo(button.getAttribute("data-goto"));
        return;
      }
      if (!pageFlip || !document.body.classList.contains("book-open")) return;
      if (pageFlip.getState() !== "read") return;
      const rect = bookEl.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const edge = rect.width * 0.12;
      if (x > edge && x < rect.width - edge) return;
      const corner = event.clientY > rect.top + rect.height / 2 ? "bottom" : "top";
      if (x <= edge) {
        if (pageFlip.getCurrentPageIndex() <= 0) closeCover();
        else pageFlip.flipPrev(corner);
      } else pageFlip.flipNext(corner);
    });

    let touchStart = null;
    bookEl.addEventListener(
      "touchstart",
      function (event) {
        if (event.target.closest("button")) {
          touchStart = null;
          return;
        }
        const touch = event.changedTouches[0];
        touchStart = { x: touch.clientX, y: touch.clientY, t: Date.now() };
      },
      true
    );
    bookEl.addEventListener(
      "touchend",
      function (event) {
        if (!touchStart || event.target.closest("button")) {
          touchStart = null;
          return;
        }
        const touch = event.changedTouches[0];
        const dx = touch.clientX - touchStart.x;
        const dy = touch.clientY - touchStart.y;
        const dt = Date.now() - touchStart.t;
        const start = touchStart;
        touchStart = null;
        const tap = Math.abs(dx) < 22 && Math.abs(dy) < 22 && dt < 700;
        if (!tap || !pageFlip) return;
        const rect = bookEl.getBoundingClientRect();
        const localX = start.x - rect.left;
        const edge = rect.width * 0.12;
        const corner = start.y > rect.top + rect.height / 2 ? "bottom" : "top";
        if (localX > edge && localX < rect.width - edge) return;
        event.stopPropagation();
        if (localX <= edge) {
          if (pageFlip.getCurrentPageIndex() <= 0) closeCover();
          else pageFlip.flipPrev(corner);
        } else {
          pageFlip.flipNext(corner);
        }
        gesturePlayIncoming();
      },
      true
    );
    bookEl.addEventListener("touchend", function () {
      gesturePlayIncoming();
    });
    bookEl.addEventListener("pointerup", function () {
      gesturePlayIncoming();
    });

    let pointerStart = null;
    bookEl.addEventListener("pointerdown", function (event) {
      pointerStart = { x: event.clientX, y: event.clientY };
    });
    bookEl.addEventListener("pointerup", function (event) {
      if (!pointerStart || event.target.closest("button")) {
        pointerStart = null;
        return;
      }
      const dx = event.clientX - pointerStart.x;
      const dy = Math.abs(event.clientY - pointerStart.y);
      const rect = bookEl.getBoundingClientRect();
      const localX = pointerStart.x - rect.left;
      pointerStart = null;
      if (!pageFlip || cover.dataset.state !== "open") return;
      if (pageFlip.getCurrentPageIndex() > 0) return;
      const tapLeft = localX < rect.width * 0.5 && Math.abs(dx) < 26 && dy < 26;
      const swipeRight = dx > 60 && dy < 140;
      if (tapLeft || swipeRight) closeCover();
    });
  }

  function bindKeys() {
    document.addEventListener("keydown", function (event) {
      const key = event.key;
      const next = key === "ArrowRight" || key === "ArrowDown" || key === "PageDown";
      const prev = key === "ArrowLeft" || key === "ArrowUp" || key === "PageUp";
      const openKey = key === "Enter" || key === " ";
      if (!next && !prev && !(openKey && cover && cover.dataset.state === "closed")) return;
      if (window.innerWidth <= window.innerHeight) return;
      if (event.target && event.target.closest && event.target.closest("button") && openKey) return;
      if (!cover || cover.dataset.state !== "open") {
        if (next || openKey) {
          event.preventDefault();
          openCover();
        }
        return;
      }
      if (!pageFlip) return;
      if (next) {
        event.preventDefault();
        suspendVideos();
        pageFlip.flipNext("bottom");
        gesturePlayIncoming();
      } else if (prev) {
        event.preventDefault();
        suspendVideos();
        if (pageFlip.getCurrentPageIndex() <= 0) closeCover();
        else {
          pageFlip.flipPrev("bottom");
          gesturePlayIncoming();
        }
      }
    });
  }

  function fitVisualViewport() {
    const vv = window.visualViewport;
    if (!vv) return;
    document.body.style.top = vv.offsetTop + "px";
    document.body.style.left = vv.offsetLeft + "px";
    document.body.style.width = vv.width + "px";
    document.body.style.height = vv.height + "px";
  }

  function syncBookSize() {
    fitVisualViewport();
    if (!pageFlip) return;
    const ui = pageFlip.getUI();
    const block = ui.getDistElement();
    const width = block.offsetWidth;
    const height = block.offsetHeight;
    if (width < 80 || height < 80) return;
    const settings = pageFlip.getSettings();
    settings.width = width / 2;
    settings.height = height;
    pageFlip.getRender().update();
    scheduleFit();
    const live = openVideoPage();
    const liveVideo = live && videoOf(live);
    if (liveVideo && liveVideo.parentElement === liveLayer()) showLive(live);
  }

  function initFlip(built) {
    const bookEl = document.getElementById("book");
    const width = bookEl.clientWidth;
    const height = bookEl.clientHeight;
    if (width < 80 || height < 80) throw new Error("Das Buch hat noch keine Größe.");
    if (!window.St || !window.St.PageFlip) throw new Error("Die Blätter-Bibliothek fehlt.");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pageFlip = new window.St.PageFlip(bookEl, {
      width: width / 2,
      height: height,
      size: "stretch",
      minWidth: 220,
      maxWidth: 2200,
      minHeight: 220,
      maxHeight: 2200,
      drawShadow: true,
      flippingTime: reduce ? 360 : 1000,
      usePortrait: false,
      autoSize: false,
      maxShadowOpacity: 0.5,
      showCover: false,
      mobileScrollSupport: false,
      swipeDistance: 34,
      clickEventForward: true,
      useMouseEvents: true,
      showPageCorners: false,
      disableFlipByClick: true,
      startZIndex: 4,
      startPage: 0,
    });

    pageFlip.loadFromHTML(built.pages);
    const ui = pageFlip.getUI();
    ui.update = function () {
      syncBookSize();
    };

    pageFlip.on("flip", function (event) {
      scheduleFit();
      announce(event.data);
      updateDebug();
      // getState() is still "flipping" inside this event: the library
      // assigns the new state only after changeState listeners return,
      // and the page index updates before that assignment. Wait a frame.
      requestAnimationFrame(function () {
        if (!pageFlip || pageFlip.getState() !== "read") return;
        settleVideos();
        armRetry();
      });
    });
    pageFlip.on("changeState", function (event) {
      updateDebug();
      if (event.data === "read") {
        requestAnimationFrame(function () {
          if (!pageFlip || pageFlip.getState() !== "read") return;
          settleVideos();
          armRetry();
        });
      } else suspendVideos();
    });
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener("change", settleVideos);
    }

    bindBookGestures(bookEl);
    scheduleFit();
    setTimeout(scheduleFit, 60);
    announce(0);
    settleVideos();
    updateDebug();

    window.maerchenbuch = {
      pageFlip: pageFlip,
      tales: built.taleMeta,
      tocIndex: built.tocIndex,
      openCover: openCover,
      closeCover: closeCover,
    };
  }

  function showError(error) {
    console.error(error);
    document.body.classList.add("is-ready");
    const box = document.getElementById("error");
    if (box) box.hidden = false;
  }

  function fillCover(title, coverPath) {
    const parts = splitTitle(title);
    const heading = document.getElementById("cover-title");
    heading.textContent = "";
    heading.append(el("span", { text: parts[0] }));
    if (parts[1]) heading.append(el("span", { text: parts[1] }));
    const art = document.getElementById("cover-art");
    const src =
      "maerchen/" +
      String(coverPath)
        .split("/")
        .map(function (part) {
          return encodeURIComponent(part);
        })
        .join("/");
    art.src = src;
    document.title = title;
    if (cover) cover.setAttribute("aria-label", title + " öffnen");
    return src;
  }

  function boot() {
    return fetchJson("maerchen/index.json")
      .then(function (index) {
        const entries = index.tales || [];
        if (!entries.length) throw new Error("Keine Märchen im Inhaltsverzeichnis.");
        return Promise.all(
          entries.map(function (entry) {
            const folder = typeof entry === "string" ? entry : entry.folder;
            return fetchJson(taleFile(folder, "story.json")).then(function (story) {
              const title =
                (entry && entry.title) || story.title || folder;
              return { folder: folder, story: story, title: title };
            });
          })
        ).then(function (tales) {
          return { index: index, tales: tales };
        });
      })
      .then(function (loaded) {
        const bookTitle =
          loaded.index.title ||
          (loaded.tales[0] && loaded.tales[0].story.book) ||
          "Friedas Märchenbuch";
        const coverPath =
          loaded.index.cover || loaded.tales[0].folder + "/cover.jpg";
        const coverSrc = fillCover(bookTitle, coverPath);
        model = planBook(bookTitle, loaded.tales);
        const images = model.images.concat([coverSrc]);
        return preload(images).then(function () {
          if (document.fonts && document.fonts.ready) return document.fonts.ready;
        });
      })
      .then(function () {
        initFlip(model);
        document.body.classList.add("is-ready");
      });
  }

  bindKeys();
  document.addEventListener("pointerup", noteTitleTap);
  document.addEventListener("pointerdown", function (event) {
    const title = event.target.closest && event.target.closest("#cover-title, .front-title");
    clearTimeout(titlePress);
    if (!title) return;
    titlePress = setTimeout(function () {
      titlePress = 0;
      debugOn = !debugOn;
      updateDebug();
    }, 650);
  });
  document.addEventListener("pointerup", function () {
    clearTimeout(titlePress);
  });
  document.addEventListener("pointercancel", function () {
    clearTimeout(titlePress);
  });
  document.addEventListener(
    "touchend",
    function () {
      playVisible("touchend");
    },
    true
  );

  function start() {
    fitVisualViewport();
    if (window.innerWidth <= window.innerHeight) return;
    if (start.promise) return;
    start.promise = boot().catch(function (error) {
      start.promise = null;
      showError(error);
    });
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", function () {
      fitVisualViewport();
      if (pageFlip) syncBookSize();
    });
    window.visualViewport.addEventListener("scroll", function () {
      fitVisualViewport();
      if (pageFlip) syncBookSize();
    });
  }

  window.addEventListener("resize", function () {
    if (window.innerWidth <= window.innerHeight) return;
    if (!start.promise) start();
    else if (pageFlip) syncBookSize();
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(function () {
      if (window.innerWidth <= window.innerHeight) return;
      if (!start.promise) start();
      else if (pageFlip) syncBookSize();
    }, 80);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
