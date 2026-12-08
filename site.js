// Pages made by tools/site/build_site.py. Everything here is optional: without it the language menu
// still opens and closes with its button, and every version stays linked in the footer.
(function () {
  "use strict";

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

  // English is where visitors land by default (the root, links without a language). When the
  // browser asks for a language the page also exists in, offer it at the bottom of the screen.
  // Closing the offer is remembered for the visit only (sessionStorage, never sent anywhere).
  var KEY = "kopur.languageHint";
  function offer() {
    if (document.documentElement.lang !== "en") return;
    try {
      if (sessionStorage.getItem(KEY)) return;
    } catch (e) { /* storage off: offer anyway */ }
    var links = document.querySelectorAll(".footer-langs a[hreflang]");
    var wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < wanted.length; i++) {
      var code = String(wanted[i]).toLowerCase().split("-")[0];
      if (code === "en") return;
      for (var j = 0; j < links.length; j++) {
        if (links[j].getAttribute("hreflang").toLowerCase().split("-")[0] === code) {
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
    go.appendChild(document.createTextNode(link.textContent + " →"));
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
})();
