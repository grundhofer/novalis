// theme-init.js: apply a stored "Hell oder Dunkel" choice before first paint (TOKEN-CONTRACT §9).
// Load it in <head> before the stylesheets, as a classic script: a file keeps pages working under a CSP without
// 'unsafe-inline'. Nothing stored = the page follows prefers-color-scheme.
// It also applies the app setting „Bewegung immer reduzieren“ (D46): sb-motion = "reduce" sets
// html[data-sb-motion="reduce"], which sebaro.css and sb-start.js treat like prefers-reduced-motion: reduce.
// And the two choices about the main action: sb-light = "off" sets html[data-sb-light="off"] (no light behind it),
// sb-left-hand = "true" sets html[data-sb-hand="left"] (it stands on the left). Nothing stored = light on, right side.
try { var t = localStorage.getItem("sb-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
try { if (localStorage.getItem("sb-motion") === "reduce") document.documentElement.dataset.sbMotion = "reduce"; } catch (e) {}
try { if (localStorage.getItem("sb-light") === "off") document.documentElement.dataset.sbLight = "off"; } catch (e) {}
try { if (localStorage.getItem("sb-left-hand") === "true") document.documentElement.dataset.sbHand = "left"; } catch (e) {}
// And the language of a page without a language URL (D102 (50)): only on <html
// data-sb-language="stored">, sb-lang (a language code such as "de" or "en", stored by the choice in sb-controls.js)
// becomes <html lang>. A page with a URL per language never has the attribute, so its lang stays the server's.
try {
  if (document.documentElement.getAttribute("data-sb-language") === "stored") {
    var l = localStorage.getItem("sb-lang");
    if (l && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(l)) document.documentElement.lang = l;
  }
} catch (e) {}
// The browser and title-bar colour (BRAND-ASSETS 1.7, 1.9): the head snippet of brand_assets.py names the two grounds
// as <meta name="theme-color" media="(prefers-color-scheme: …)">; with a stored choice the chosen one applies to both
// schemes, and every "sb-theme-change" (theme-button.js, sb-window.js) moves them along, as does a change of data-theme
// by any script (a framework). Pages without the tags: no-op; without
// JavaScript the media queries of the snippet still apply.
(function () {
  var root = document.documentElement;
  function sync() {
    var t = root.dataset.theme;
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"][media]'), function (m) {
      var own = m.getAttribute("data-sb-media") || m.getAttribute("media");
      m.setAttribute("data-sb-media", own);
      m.setAttribute("media", !t ? own : ((t === "dark") === /dark/.test(own) ? "all" : "not all"));
    });
  }
  sync();
  document.addEventListener("DOMContentLoaded", sync);
  document.addEventListener("sb-theme-change", sync);
  if (window.MutationObserver) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
})();
