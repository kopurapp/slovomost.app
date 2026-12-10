// Pages made by tools/site/build_site.py. Everything here is optional: without it the language menu
// still opens and closes with its button, and every version stays linked in the footer.
(function () {
  "use strict";

  // Visits and clicks, counted on our own server (backend/src/site.ts) as totals per day; /privacy/ describes
  // it. No cookies, no identifier, nothing from this device's storage; a browser that asks not to be tracked
  // sends nothing. Only on the sites themselves: a copy opened elsewhere counts nothing.
  var COUNTER = { "kopur.app": 1, "slovomost.app": 1 }[location.hostname] ? "https://api." + location.hostname + "/v1/site" : "";
  function count(event, value, from) {
    // kopurLeaving: the script in <head> is already taking the visitor to their language (build_site.py).
    if (!COUNTER || window.kopurLeaving || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
    try {
      navigator.sendBeacon(COUNTER, JSON.stringify({
        event: event, value: value || "", from: from || "", page: location.pathname, lang: document.documentElement.lang
      }));
    } catch (e) { /* not counted */ }
  }
  // Where the visitor came from: the site's name only, never the full address; nothing for our own pages.
  function source() {
    try {
      if (!document.referrer) return "direct";
      var from = new URL(document.referrer);
      return from.origin === location.origin ? "" : from.hostname;
    } catch (e) {
      return "direct";
    }
  }
  count("view", "", source());

  function pressed(event) {
    if (event.type === "auxclick" && event.button !== 1) return;
    var target = event.target.closest && event.target.closest("a[href], summary, button");
    if (!target) return;
    if (target.tagName !== "A") {
      count("click", target.closest(".lang-menu") ? "language-menu" : target.closest(".lang-hint") ? "language-offer-closed"
        : target.closest(".lang-tile") ? "language-tile" : target.closest(".matrix-section") ? "similarity-table" : "button");
      return;
    }
    if (target.matches(LANGUAGE_LINKS)) {
      count("language", primary(target.getAttribute("hreflang")));
    } else if (target.protocol === "mailto:") {
      count("click", "mail");
    } else if (/\.apk$/.test(target.pathname)) {
      count("apk");
    } else if (target.hostname === "play.google.com" || target.hostname === "apps.apple.com") {
      count("store", target.hostname);
    } else {
      count("click", target.origin === location.origin ? target.pathname : target.hostname);
    }
  }
  document.addEventListener("click", pressed);
  document.addEventListener("auxclick", pressed);
  // The small quiz of the pair pages: an answer, not which one.
  document.addEventListener("change", function (event) {
    if (/^q\d+$/.test(event.target.name || "")) count("click", "quiz");
  });

  // The language menu closes on a click elsewhere and on Escape.
  function openMenus() {
    return Array.prototype.slice.call(document.querySelectorAll("details.lang-menu[open]"));
  }
  document.addEventListener("click", function (event) {
    openMenus().forEach(function (menu) {
      if (!menu.contains(event.target)) menu.removeAttribute("open");
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    openMenus().forEach(function (menu) {
      menu.removeAttribute("open");
      menu.querySelector("summary").focus();
    });
  });

  // Storage on this device only, never sent anywhere; without it everything still works, only unremembered.
  function stored(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  function store(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) { /* nothing to remember it in */ }
  }
  function primary(tag) {
    return String(tag || "").toLowerCase().split("-")[0];
  }

  // A language chosen in a language list is remembered: the pages without a language in their address
  // (/, /get/, /support/, /privacy/) then open in it, or stay in English (the script in their <head>).
  var LANG = "kopur.lang";
  var LANGUAGE_LINKS = ".lang-menu a[hreflang], .footer-langs a[hreflang], .lang-hint a[hreflang]";
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest(LANGUAGE_LINKS);
    if (link) store(LANG, primary(link.getAttribute("hreflang")));
  });

  // Those pages already open in the browser's language for a visitor who comes from elsewhere. Another
  // English page reached from elsewhere (a search result, a shared link) offers the reader's language at
  // the bottom of the screen; closing the offer is remembered for the visit only.
  var KEY = "kopur.languageHint";
  function cameFromHere() {
    try {
      return Boolean(document.referrer) && new URL(document.referrer).origin === location.origin;
    } catch (e) {
      return false;
    }
  }
  function offer() {
    if (document.documentElement.lang !== "en" || stored(LANG) === "en" || cameFromHere()) return;
    try {
      if (sessionStorage.getItem(KEY)) return;
    } catch (e) { /* storage off: offer anyway */ }
    var links = document.querySelectorAll(".footer-langs a[hreflang]");
    var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < wanted.length; i++) {
      var code = primary(wanted[i]);
      if (code === "en") return;
      for (var j = 0; j < links.length; j++) {
        if (primary(links[j].getAttribute("hreflang")) === code) {
          show(links[j]);
          return;
        }
      }
    }
  }
  function show(link) {
    var hint = document.createElement("div");
    hint.className = "lang-hint";
    var go = document.createElement("a");
    go.href = link.getAttribute("href");
    go.lang = link.lang;
    go.hreflang = link.getAttribute("hreflang");
    var globe = document.querySelector(".lang-menu .icon");
    if (globe) go.appendChild(globe.cloneNode(true));
    go.appendChild(document.createTextNode(link.querySelector("span").textContent + " →"));
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    close.addEventListener("click", function () {
      hint.remove();
      try {
        sessionStorage.setItem(KEY, "1");
      } catch (e) { /* nothing to remember it in */ }
    });
    hint.appendChild(go);
    hint.appendChild(close);
    document.body.appendChild(hint);
  }
  offer();

  // The alphabet of the pair pages (as written, or every word also in the reader's alphabet) stays as
  // last chosen on any of them.
  var SCRIPT = "kopur.script";
  var transliterate = document.getElementById("tr");
  if (transliterate) {
    if (stored(SCRIPT) === "tr") transliterate.checked = true;
    Array.prototype.forEach.call(document.querySelectorAll('.script-switch input[name="script"]'), function (input) {
      input.addEventListener("change", function () {
        store(SCRIPT, transliterate.checked ? "tr" : "");
        count("click", transliterate.checked ? "alphabet-mine" : "alphabet-as-written");
      });
    });
  }

  // The two questions on a home page: which language you know, which one you want to understand. The
  // first pair is in the HTML; a new choice reads /pairs.json (once) and shows that pair at once:
  // similarity, three words and the link to its page, and in the three cards under the picker its next
  // words, a sound rule and a phrase. Without this script the first pair still shows.
  var pairs = null;
  function load() {
    if (!pairs) {
      pairs = fetch("/pairs.json").then(function (response) {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      });
      pairs.catch(function () { pairs = null; });
    }
    return pairs;
  }
  function fill(template, values) {
    return template.replace(/%(\d)\$d/g, function (_, i) { return values[i - 1]; }).replace(/%%/g, "%");
  }
  function picker(root) {
    var known = root.querySelector('[data-role="known"]');
    var target = root.querySelector('[data-role="target"]');
    var result = root.querySelector(".picker-result");
    var arch = root.querySelector(".picker-words .arch");
    var lang = root.dataset.lang;
    var gloss = root.dataset.gloss ? Number(root.dataset.gloss) : null;
    var cards = document.querySelector(".howto");

    function selected(select) {
      return select.options[select.selectedIndex];
    }
    function element(tag, className, text, lang) {
      var made = document.createElement(tag);
      if (className) made.className = className;
      if (lang) made.lang = lang;
      made.textContent = text;
      return made;
    }
    function word(text, tag) {
      return element("span", "w", text, tag);
    }
    function put(parent, children) {
      parent.textContent = "";
      children.forEach(function (child) { if (child) parent.appendChild(child); });
    }
    function named(select) {
      var name = selected(select).dataset.name;
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
    // The cards under the picker, as howto_cards() in build_site.py makes them for the first pair.
    function fillCards(data, pair, link) {
      if (!cards) return;
      var k = known.value, t = target.value;
      var kTag = selected(known).dataset.tag, tTag = selected(target).dataset.tag;
      var meaning = gloss !== null && k !== lang && t !== lang ? gloss : null;
      function small(row) {
        return meaning !== null && row[meaning] ? element("small", "", row[meaning]) : null;
      }
      function marked(text, tag, letters, at) {
        var span = element("span", "", at < 0 ? text : text.slice(0, at), tag);
        if (at >= 0) {
          span.appendChild(element("mark", "", text.slice(at, at + letters.length)));
          span.appendChild(document.createTextNode(text.slice(at + letters.length)));
        }
        return span;
      }
      cards.style.setProperty("--accent", data.accents[t][0]);
      cards.style.setProperty("--on-accent", data.accents[t][1]);
      var names = cards.querySelectorAll(".pair-legend > span");
      names[0].textContent = named(known);
      names[1].textContent = named(target);
      put(cards.querySelector(".mini-words"), pair.e.map(function (w) {
        var item = document.createElement("li");
        put(item, [word(w[0], kTag), arch && arch.cloneNode(true), word(w[1], tTag), small(w)]);
        return item;
      }));
      // A few pairs have no regular sound rule: two cards then.
      var card = cards.querySelector('[data-card="rule"]'), rule = pair.r;
      card.hidden = !rule;
      if (rule) {
        var dash = rule[2] ? "-" : "", tiles = card.querySelectorAll(".tile");
        [[rule[0], kTag], [rule[1], tTag]].forEach(function (side, i) {
          tiles[i].textContent = side[0] + dash;
          tiles[i].lang = side[1];
        });
        put(card.querySelector(".rule-examples"), rule[4].map(function (w) {
          var item = document.createElement("li"), note = small(w);
          put(item, [marked(w[0], kTag, rule[0], w[4]), document.createTextNode(" → "), marked(w[1], tTag, rule[1], w[5]),
            note && document.createTextNode(" "), note]);
          return item;
        }));
        card.querySelector("h2 + p").textContent = fill(rule[2] ? cards.dataset.ruleInitial : cards.dataset.rule, [rule[3]]);
      }
      put(cards.querySelector(".phrases li"), [element("p", "bubble", pair.s[0], kTag), element("p", "bubble other", pair.s[1], tTag),
        meaning !== null ? element("p", "gloss", pair.s[meaning]) : null]);
      var more = cards.querySelector(".more a");
      more.href = link.href;
      more.textContent = link.text + " →";
      if (link.lang) more.lang = link.lang;
      else more.removeAttribute("lang");
    }
    function show(data) {
      var k = known.value;
      if (target.value === k) {
        var closest = data.order[k] && data.order[k][0];
        if (closest) target.value = closest;
      }
      var t = target.value;
      var pair = data.pairs[k + "-" + t];
      if (!pair) return;
      var kTag = selected(known).dataset.tag;
      var tTag = selected(target).dataset.tag;
      result.querySelector(".picker-stat").textContent =
        pair.p ? fill(root.dataset.similarity, pair.p) : root.dataset.unknown;
      var bars = result.querySelectorAll(".meter > span");
      bars[0].style.width = (pair.p ? pair.p[0] : 0) + "%";
      bars[1].style.width = (pair.p ? pair.p[1] - pair.p[0] : 0) + "%";
      var list = result.querySelector(".picker-words");
      list.textContent = "";
      pair.w.forEach(function (w) {
        var item = document.createElement("li");
        item.appendChild(word(w[0], kTag));
        if (arch) item.appendChild(arch.cloneNode(true));
        item.appendChild(word(w[1], tTag));
        if (gloss !== null && w[gloss]) {
          var meaning = document.createElement("small");
          meaning.textContent = w[gloss];
          item.appendChild(meaning);
        }
        list.appendChild(item);
      });
      result.querySelector(".picker-note").hidden = selected(target).dataset.index !== "-1";
      // The two buttons, as picker_result() in build_site.py makes them: the page that teaches, in the known
      // language, and for readers of an overview language the one that compares, in theirs.
      var learn = result.querySelector('[data-link="learn"]'), compare = result.querySelector('[data-link="compare"]');
      var learnTitle = learn.querySelector(".picker-link-title"), learnPage = learn.querySelector(".picker-link-page");
      var overview = root.dataset.overview, direction = k !== lang && root.dataset.direction;
      var real = selected(target).dataset.index !== "-1";
      learn.href = "/" + k + "/" + t + "/";
      learn.hreflang = kTag;
      learnPage.hidden = k === lang;
      learnPage.lastElementChild.textContent = selected(known).dataset.self;
      learnPage.lastElementChild.lang = kTag;
      learnTitle.textContent = (direction ? direction.replace("{Target}", named(target)).replace("{target}", selected(target).dataset.name)
        .replace("{Known}", named(known)).replace("{known}", selected(known).dataset.name)
        .replace("{known_adv}", selected(known).dataset.adv) : pair.t) + " →";
      if (direction) learnTitle.removeAttribute("lang");
      else learnTitle.lang = kTag;
      compare.hidden = !(overview && real && k !== lang && t !== lang);
      // The cards end with the pair's page in the language of this one, if there is such a page.
      var page = { href: "/" + k + "/" + t + "/", text: pair.t, lang: k === lang ? "" : kTag };
      if (t === lang && data.pairs[t + "-" + k]) page = { href: "/" + t + "/" + k + "/", text: data.pairs[t + "-" + k].t };
      if (!compare.hidden) {
        var first = selected(known), second = selected(target);
        if (Number(first.dataset.index) > Number(second.dataset.index)) {
          var swap = first; first = second; second = swap;
        }
        var a = first.dataset.name, b = second.dataset.name;
        var title = overview.replace("{A}", a.charAt(0).toUpperCase() + a.slice(1)).replace("{a}", a)
          .replace("{B}", b.charAt(0).toUpperCase() + b.slice(1)).replace("{b}", b);
        page = { href: "/" + lang + "/" + [k, t].sort().join("-") + "/", text: title };
        compare.href = page.href;
        compare.querySelector(".picker-link-title").textContent = title + " →";
      }
      fillCards(data, pair, page);
    }
    function refresh() {
      result.setAttribute("aria-busy", "true");
      return load().then(show).then(function () { return true; })
        .catch(function () { /* offline: the links below the picker still work */ })
        .then(function (shown) {
          result.removeAttribute("aria-busy");
          return shown;
        });
    }
    function change() {
      refresh().then(function (shown) { if (shown) count("pair", known.value + "-" + target.value); });
    }
    // A browser that comes back to the page keeps the choice in the two fields, but not what it showed.
    window.addEventListener("pageshow", function () {
      if (!selected(known).defaultSelected || !selected(target).defaultSelected) refresh();
    });
    known.addEventListener("change", change);
    target.addEventListener("change", change);
    function early() {
      load().catch(function () { /* tried again on the next change */ });
    }
    known.addEventListener("focus", early, { once: true });
    target.addEventListener("focus", early, { once: true });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".picker"), picker);
})();
