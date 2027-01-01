// sb-fit.js: large text on the web (D99 (1), D100 (1), (3), (5), D101 (1), (2), (8), (9), (11)).
// Classic script (pages open from file://), CSP-safe: no inline handlers, no eval, styles only through classes, data
// attributes and the CSSOM. It writes no words of its own (D87): the select takes the words of the segments, the step
// line the word of the current step. Without it the words still wrap and no demo page scrolls sideways at 200 % text
// (sebaro.css: segment faces wrap, a series chart narrower than 20em takes the values form by itself, an overlong word
// breaks without a hyphen),
// but the parts keep their wide forms (no select, no short steps, no legend for two series).
// What it does, each measured again whenever its part changes size (ResizeObserver; a larger text makes it taller),
// on a theme change, once the fonts are loaded, on window.sbFit.refresh() and, since v4.3.0 (D177 (3)), when
// the page changes (MutationObserver): a part that a script or a framework adds later (a React view after a change
// of route) is measured once it is there, a part whose words change (another language) again, and the words that
// came in get step 5; what the script changes itself is not counted. A change of the window's width,
// the text size or the theme decides every form afresh, as a fresh load would; the hysteresis below only
// holds while a part changes size at the same text size (a scroll bar coming and going, a neighbour growing):
//   1. Segmented control (D100 (3)): once one option does not fit its column the way Compose measures it
//      (its widest word at the title weight wider than the column less the 4 px sides, the 16 px check and its gap,
//      counted for every option, or the words on more than two lines), the fieldset gets data-sb-fit="select" and
//      shows a select with the same options, the legend as its label, the disabled options disabled. The radios stay
//      the form's value (hidden, still sent): a choice in the select activates its radio with click(), firing native click, input and change
//      (also updating controlled framework state); a radio changed with a change event or a form reset are read back, and the select reads
//      the radios again on every pass and when it gets focus, a press or a key. A script that sets checked without an event
//      calls sbFit.refresh(fieldset) to show it at once. Focus moves with the swap. While the select shows, the
//      fieldset is role="none", so the legend names only the select and is not read twice.
//      Back to the segments only when the words fit 4 px narrower (hysteresis).
//      The column is measured at the width the control takes when it fills its place (a control as wide as its words
//      grows with its choice). Without the script the words wrap and an overlong word breaks.
//   2. Steps (D100 (1), D101 (1), (2), D176 (3)): once a step's words do not fit its column whole on two lines,
//      counted with a done step's check as the step draws it (beside the words on one line, else on a line of its own
//      above them; at the title weight for every step, so the form does not change with the current step), the list
//      gets data-sb-fit="short": every bar stays, done steps keep their check, the words are visually hidden (screen
//      readers still read each step with its state) and the current step's word stands once, aria-hidden, in
//      p.sb-progress__now on its own line under the bars, start-aligned. 2 to 4 steps, as Compose. Words are
//      span.sb-progress__word (the script wraps a bare word in one).
//   3. (was the facts line; removed with it in v5.0.0)
//   4. Several series (D101 (7), (8)): while every line end „Name 90 %“ stays on one line in half the
//      plot's width and still covers the height where its line ends after ends that would touch are moved apart, the
//      names stand at the line ends; else data-sb-fit="values": the legend names the series (a two-series chart writes
//      its legend with hidden and data-sb-fit-legend; the script shows it), every end keeps only its last value. Ends
//      that would touch are moved apart in both forms (--sb-chart-shift). Slot labels under any chart that would run
//      into each other are left out from the front, so the latest stay (as Compose, D99 (2)). The head of a deviation
//      chart („weniger · 0 = 7 Std. · mehr“) whose words would touch gets data-sb-fit="stack": one word per line (OR-2).
//   5. Hyphens only for a word that alone does not fit its line (D101 (9)): every word is first allowed to
//      break only without a hyphen (overflow-wrap: break-word, sebaro.css); a word the browser had to break inside
//      is wrapped, and only that word, in span.sb-hyphenate[data-sb-fit-word] (hyphens: auto, by the page's lang),
//      like Compose's SbWrapText; every other word of the paragraph, heading or button keeps hyphens: manual. The span
//      adds no character; it is taken away again before each measure. Never in code, pre, kbd, samp, .sb-id (D80),
//      .sb-file-name (D101 (6)), a name marked translate="no" (a product name breaks at the line end without a hyphen,
//      D101 (10)), [data-sb-truncate] or a word with soft hyphens (the author's own break points,
//      SCH-06). A word that runs across inline elements („<b>Woch</b>enrückblick“, a palette's marked hit) is one
//      word: measured and wrapped whole, its elements inside the span (review of the desktop lane, DSK-R4). A word
//      after „/“ that the browser broke only because it gives no break after the slash („kompakt/komfortabel“) first
//      gets a <wbr data-sb-fit-wbr> after the slash and goes whole onto its own line; hyphens only if it still does
//      not fit there (the guide's OVF6 request).
//      A token (D177 (3), as SbListRow and sbFileName on Android): a run without a space that holds „.“, „_“, „@“ or
//      „+“ between two characters, or „:“ between two characters that are not both digits (v4.4.0) (a web address, a
//      mail address, a file name, a dice formula „1W20+2W6“, a Maven coordinate
//      „androidx.customview:poolingcontainer“). One that the browser broke gets a <wbr data-sb-fit-wbr> after each
//      - . _ / @ + : where a file name may break (not after its last character, not inside a run of these, not after
//      those it begins with, not after the dot of an extension of one to four letters or digits, not at a colon between
//      two digits: „07:30“, „16:9“), so it breaks there, and it never gets a hyphen: a piece wider than its line alone
//      breaks inside itself without one. A token across inline elements gets no hyphen either.
//      Inside an element marked data-sb-fit-framework (a framework such as React renders into it and keeps its
//      nodes: the web app starter's body) a text node is only split or wrapped where it is the only child of its
//      element and that element is no flex or grid box (the framework then replaces the element's whole text); a
//      word in mixed content there breaks without a hyphen, and no node of the framework is moved. Should a framework
//      or a script still write into a text node the script split, or take it away, the pieces after it go.
//   6. Top bar (D102 lane narrow): once a word of the title or subtitle would break
//      beside the back button and the actions, data-sb-fit="stack" puts the heading on its own line under them (a
//      large title).
//   7. Actions (D102 lane narrow): a primary, secondary or danger action whose word would
//      break beside its icon but fits the action gets data-sb-fit="stack": the icon stands above the words; so does one
//      whose words wrap in a line narrower than 2em beside the icon (D102 lane patterns).
//   8. Menu items with keys (guide 2.11.0 request): a menu item whose word would
//      break beside its shortcut (.sb-keys) but fits the item without it gets data-sb-fit="stack": the keys go on the
//      line under the words (sebaro.css). A closed menu has no size; it is measured when it opens (its items change
//      size, ResizeObserver).
//   9. Dialog actions (NV-L): once the actions of an sb-dialog no longer fit one line
//      and wrap, data-sb-fit="stack" on .sb-dialog__actions gives each its own row at the full width, in their order
//      (the verb last); measured in the one-line form whenever the row changes size (a dialog that opens gets its
//      size, ResizeObserver). Without the script they wrap end-aligned.
//  10. Switch row with a leading icon: once a word of the label would
//      break beside the icon and the switch, data-sb-fit="stack" gives the label the line beside the icon and puts
//      the switch on a line of its own, at the end (sebaro.css). Measured in the one-line form, by the width the words
//      take, not by a count of characters. Without the script the switch wraps below 6em of the label.
//  11. (was the heatmap's week heads; removed with it in v5.0.0)
//  12. Bottom navigation (D176 (3), as SbNavigationBar, D175 (1)): while every word fits whole into an equal share
//      of the bar (measured at the current item's weight, so the bar does not change when another item is chosen),
//      nothing changes. Else the bar gets data-sb-fit="words" and each item --sb-nav-need: the room of its widest
//      word, 4 px at each side and at least the 48 px target; sebaro.css shares the rest equally (flex). When even
//      that does not hold them (large text), --sb-nav-size draws all words of the bar a step (0.5 px) smaller at a
//      time, never below their size at 100 % text (the browser's 16 px), and there the room at each side may drop to
//      2 px; the items then keep their proportions and only a word that does not fit either is hyphenated (5). Not in
//      the rail of an app frame (a column). Without the script the items share the width equally and an overlong
//      word breaks without a hyphen.
(function () {
  "use strict";
  var HYST = 4;   // px: a part goes back to its wide form only when it fits this much narrower
  var NO_HYPHENS = ".sb-opening__title, code, pre, kbd, samp, var, textarea, input, select, option, script, style, svg, math, .sb-id, " +
    ".sb-file-name, .sb-visually-hidden, [data-sb-truncate], [translate=\"no\"], .sb-fit-probe";
  var SVGNS = "http://www.w3.org/2000/svg";
  var counter = 0;
  var fresh = true;   // this pass decides afresh (a new width, text size or theme): no hysteresis
  function hyst(now) { return now && !fresh ? HYST : 0; }

  function px(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function titleWeight() {
    return getComputedStyle(document.documentElement).getPropertyValue("--sb-type-title-weight").trim() || "700";
  }

  // The text laid out in `width` px inside `host` (so it inherits lang): its lines and whether a word ran past the side.
  function measure(host, text, width, from, weight, hyphens) {
    var cs = getComputedStyle(from), p = document.createElement("span");
    p.className = "sb-fit-probe";
    p.style.inlineSize = Math.max(1, width) + "px";
    p.style.fontFamily = cs.fontFamily;
    p.style.fontSize = cs.fontSize;
    p.style.lineHeight = cs.lineHeight;
    p.style.fontStyle = cs.fontStyle;
    p.style.fontWeight = weight || cs.fontWeight;
    p.style.letterSpacing = cs.letterSpacing;
    p.style.fontVariantNumeric = cs.fontVariantNumeric;
    p.style.hyphens = hyphens;
    p.style.webkitHyphens = hyphens;
    p.textContent = text;
    host.appendChild(p);
    var lh = px(getComputedStyle(p).lineHeight) || px(cs.fontSize) * 1.4;
    var r = { lines: Math.round(p.getBoundingClientRect().height / lh), over: p.scrollWidth > p.clientWidth + 0.5, width: 0 };
    // the widest line the text takes (the steps count a done step's check beside it)
    var range = document.createRange();
    range.selectNodeContents(p);
    Array.prototype.forEach.call(range.getClientRects(), function (b) { r.width = Math.max(r.width, b.width); });
    host.removeChild(p);
    return r;
  }
  function words(el) { return (el.textContent || "").replace(/[\s]+/g, function (s) { return s.indexOf(" ") >= 0 ? " " : " "; }).trim(); }

  // ------------------------------------------------------------------ 1 segmented control
  function segParts(fs) {
    var opts = fs.querySelector(".sb-segmented__options");
    if (!opts) return null;
    var radios = Array.prototype.slice.call(opts.querySelectorAll('input[type="radio"]'));
    return radios.length ? { opts: opts, radios: radios } : null;
  }
  function segNeedsSelect(fs, parts, narrower) {
    // the width the control gets when it fills its place: a control drawn as wide as its words (in a cell that does
    // not stretch it) grows with its choice and never needs the select while its place has room
    var was = fs.style.inlineSize, form = fs.getAttribute("data-sb-fit");
    fs.style.inlineSize = "100%";
    // a place only as wide as its content (a cell of a flex row) gives the control the room its words ask for: every
    // option as the chosen one while it is measured (sebaro.css), or a longer choice would look too wide for its place
    fs.setAttribute("data-sb-fit", "measure");
    var n = parts.radios.length, w = fs.clientWidth;
    if (form === null) fs.removeAttribute("data-sb-fit"); else fs.setAttribute("data-sb-fit", form);
    fs.style.inlineSize = was;
    var faces = parts.radios.map(function (r) { return r.parentElement.querySelector(".sb-segmented__face"); });
    if (!w || !faces[0]) return null;
    var csO = getComputedStyle(parts.opts), csF = getComputedStyle(faces[0]);
    var sep = n > 1 ? px(getComputedStyle(parts.radios[1].closest(".sb-segmented__option")).borderInlineStartWidth) : 0;
    var col = (w - px(csO.borderInlineStartWidth) - px(csO.borderInlineEndWidth) - sep * (n - 1)) / n;
    var icon = faces[0].querySelector(".sb-icon");
    var room = col - px(csF.paddingInlineStart) - px(csF.paddingInlineEnd)
      - (icon ? px(getComputedStyle(icon).width) + px(csF.columnGap) : 0) - hyst(narrower);
    var weight = titleWeight();
    return faces.some(function (face) {
      if (!face) return false;
      var r = measure(fs, words(face), room, face, weight, "manual");
      return r.over || r.lines > 2;
    });
  }
  function segSelect(fs, parts) {
    var wrap = fs.querySelector(":scope > .sb-segmented__select");
    if (!wrap) {
      var legend = fs.querySelector(":scope > legend");
      if (legend && !legend.id) legend.id = "sb-fit-legend-" + (++counter);
      wrap = document.createElement("div");
      wrap.className = "sb-field__control sb-select sb-segmented__select";
      var sel = document.createElement("select");
      if (legend) sel.setAttribute("aria-labelledby", legend.id);
      // a radio may have been set by a script without an event: read the radios before the list opens
      sel.addEventListener("focus", function () { segSync(fs); });
      sel.addEventListener("pointerdown", function () { segSync(fs); });
      sel.addEventListener("keydown", function () { segSync(fs); }, true);
      sel.addEventListener("change", function () {
        var radio = segParts(fs).radios[+sel.value];
        if (!radio || radio.checked) return;
        // Native activation also reaches React's controlled-radio click tracking.
        radio.click();
      });
      var icon = document.createElementNS(SVGNS, "svg");
      icon.setAttribute("class", "sb-icon");
      icon.setAttribute("aria-hidden", "true");
      icon.setAttribute("focusable", "false");
      var use = document.createElementNS(SVGNS, "use");
      use.setAttribute("href", "#chevron-down");
      icon.appendChild(use);
      wrap.appendChild(sel);
      wrap.appendChild(icon);
      parts.opts.insertAdjacentElement("afterend", wrap);
    }
    return wrap.querySelector("select");
  }
  function segSync(fs) {
    var parts = segParts(fs), sel = fs.querySelector(":scope > .sb-segmented__select > select");
    if (!parts || !sel) return;
    var chosen = -1;
    parts.radios.forEach(function (r, i) {
      var o = sel.options[i];
      if (!o) { o = document.createElement("option"); sel.appendChild(o); }
      o.value = String(i);
      o.textContent = words(r.parentElement.querySelector(".sb-segmented__face") || r.parentElement);
      o.disabled = r.disabled;
      if (r.checked) chosen = i;
    });
    while (sel.options.length > parts.radios.length) sel.remove(sel.options.length - 1);
    sel.selectedIndex = chosen;
  }
  function fitSegmented(fs) {
    var parts = segParts(fs);
    if (!parts) return;
    var now = fs.getAttribute("data-sb-fit") === "select";
    var need = segNeedsSelect(fs, parts, now);
    if (need === null || need === now) { if (now) segSync(fs); return; }
    if (need) {
      var focused = parts.opts.contains(document.activeElement);
      var sel = segSelect(fs, parts);
      segSync(fs);
      fs.setAttribute("data-sb-fit", "select");
      // the legend names the select; without a group around it the name is read once
      if (!fs.hasAttribute("data-sb-fit-role")) fs.setAttribute("data-sb-fit-role", fs.getAttribute("role") || "");
      fs.setAttribute("role", "none");
      if (focused) sel.focus();
    } else {
      var had = document.activeElement && document.activeElement === fs.querySelector(":scope > .sb-segmented__select > select");
      fs.removeAttribute("data-sb-fit");
      var role = fs.getAttribute("data-sb-fit-role");
      if (role) fs.setAttribute("role", role); else fs.removeAttribute("role");
      fs.removeAttribute("data-sb-fit-role");
      if (had) {
        var back = parts.radios.filter(function (r) { return r.checked; })[0] ||
          parts.radios.filter(function (r) { return !r.disabled; })[0];
        if (back) back.focus();
      }
    }
  }

  // ------------------------------------------------------------------ 2 steps
  var measured = new WeakSet();   // the steps whose form this script chose
  function stepWord(li) {
    var w = li.querySelector(":scope > .sb-progress__word");
    if (w) return w;
    var texts = Array.prototype.filter.call(li.childNodes, function (n) { return n.nodeType === 3 && n.data.trim(); });
    if (!texts.length) return null;
    w = document.createElement("span");
    w.className = "sb-progress__word";
    li.insertBefore(w, texts[0]);
    texts.forEach(function (t) { w.appendChild(t); });
    return w;
  }
  function fitSteps(ol) {
    var steps = Array.prototype.filter.call(ol.children, function (li) { return li.classList.contains("sb-progress__step"); });
    if (steps.length < 2 || steps.length > 9 || !ol.clientWidth) return;
    var spans = steps.map(stepWord);
    if (steps.length >= 5) ol.setAttribute("data-sb-long", ""); else ol.removeAttribute("data-sb-long");
    var now = ol.getAttribute("data-sb-fit") === "short";
    var held = now && measured.has(ol);   // „short“ written by a framework before the first measure is no form to hold on to
    measured.add(ol);
    var cs0 = getComputedStyle(steps[0]);
    var col = steps[0].clientWidth - px(cs0.paddingInlineStart) - px(cs0.paddingInlineEnd) - hyst(held);
    var weight = titleWeight();
    // D176 (3), as SbSteps (D175 (1)): every word whole, never hyphenated, and a done step's check counted as the
    // step draws it: beside the words while they fit beside it on one line, else on a line of its own above them (the
    // step wraps its word under the check); for every step, since any may be done, so the form does not change
    var checkRoom = px(getComputedStyle(document.documentElement).getPropertyValue("--sb-size-icon-sm")) || 16;
    checkRoom += px(cs0.columnGap);
    // five to eight steps keep their words only while each stands on one line; else numbers
    var most = steps.length >= 5 ? 1 : 2;
    var need = spans.some(function (s, i) {
      if (!s) return false;
      var r = measure(steps[i], words(s), col, steps[i], weight, "manual");
      return r.over || r.lines + (r.lines > 1 || checkRoom + r.width > col + 0.5 ? 1 : 0) > most;
    });
    var line = ol.nextElementSibling && ol.nextElementSibling.classList.contains("sb-progress__now") ? ol.nextElementSibling : null;
    if (need) {
      var cur = steps.filter(function (li) { return li.getAttribute("aria-current") === "step"; })[0];
      var shown = cur || steps.filter(function (li) { return li.matches('[data-sb-state="done"], [data-state="done"]'); }).pop();
      if (ol.hasAttribute("data-sb-own-now")) {
        ol.setAttribute("data-sb-fit", "short");
        return;
      }
      if (!line) {
        line = document.createElement("p");
        line.className = "sb-progress__now";
        line.setAttribute("aria-hidden", "true");
        ol.insertAdjacentElement("afterend", line);
      }
      var text = shown && shown.querySelector(".sb-progress__word") ? words(shown.querySelector(".sb-progress__word")) : "";
      // the head of these steps may say „Schritt 3 von 7“ already
      var own = ol.previousElementSibling;
      if (steps.length >= 5 && shown && !(own && own.classList.contains("sb-progress__head"))) {
        var lang = (ol.closest("[lang]") || document.documentElement).lang || "de";
        var stepOf = ol.getAttribute("data-sb-step-of") || (/^en\b/.test(lang) ? "Step {current} of {total}" : "Schritt {current} von {total}");
        text = stepOf.replace("{current}", new Intl.NumberFormat(lang).format(steps.indexOf(shown) + 1))
          .replace("{total}", new Intl.NumberFormat(lang).format(steps.length)) + " · " + text;
      }
      if (line.textContent !== text) line.textContent = text;
      if (cur) line.removeAttribute("data-sb-state"); else line.setAttribute("data-sb-state", "done");
      if (!now) ol.setAttribute("data-sb-fit", "short");
    } else if (now) {
      ol.removeAttribute("data-sb-fit");
    }
  }

  // ------------------------------------------------------------------ 12 bottom navigation
  // a length token as px at 100 % text („0.25rem“ is 4 px), as Compose's dp do not grow with the font scale
  function tokenPx(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(), n = parseFloat(v);
    if (!isFinite(n)) return fallback;
    return /rem$/.test(v) ? n * 16 : n;
  }
  // the words of a label: a no-break space joins, a hyphenated compound counts as its parts („E-Mail-“ / „Konto“)
  function navWords(label) {
    return words(label).replace(/\u00ad/g, "").replace(/-(?=\S)/g, "-\n").split(/[ \t\n\r\f]+/).filter(Boolean);
  }
  function fitNav(nav) {
    var items = Array.prototype.filter.call(nav.children, function (a) { return a.classList.contains("sb-bottom-nav__item"); });
    var labels = items.map(function (a) { return a.querySelector(".sb-bottom-nav__label"); });
    var was = nav.getAttribute("data-sb-fit") === "words";
    // measured in the plain form: equal shares, the words at their own size
    nav.removeAttribute("data-sb-fit");
    nav.style.removeProperty("--sb-nav-size");
    items.forEach(function (a) { a.style.removeProperty("--sb-nav-need"); });
    var cs = getComputedStyle(nav), width = nav.clientWidth - px(cs.paddingInlineStart) - px(cs.paddingInlineEnd);
    if (items.length < 2 || !labels.every(Boolean) || cs.display !== "grid" || width <= 0) return;   // the rail: a column
    var n = items.length, lcs = getComputedStyle(labels[0]);
    width -= (n - 1) * px(cs.columnGap);   // the gaps between the places are no room for words
    var drawn = px(lcs.fontSize), spacing = px(lcs.letterSpacing);
    var scale = px(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
    var floor = Math.min(drawn, drawn / scale);   // the size at 100 % text
    var list = labels.map(navWords);
    var probe = document.createElement("span");
    probe.className = "sb-fit-probe";
    probe.style.inlineSize = "max-content";
    probe.style.whiteSpace = "nowrap";
    probe.style.fontFamily = lcs.fontFamily;
    probe.style.fontStyle = lcs.fontStyle;
    probe.style.fontVariantNumeric = lcs.fontVariantNumeric;
    probe.style.fontWeight = getComputedStyle(document.documentElement).getPropertyValue("--sb-type-mobile-title-weight").trim() || titleWeight();
    labels[0].appendChild(probe);
    function widest(size) {
      probe.style.fontSize = size + "px";
      probe.style.letterSpacing = (spacing * size / drawn) + "px";
      return list.map(function (ws) {
        return ws.reduce(function (most, w) { probe.textContent = w; return Math.max(most, probe.getBoundingClientRect().width); }, 0);
      });
    }
    var base = widest(drawn);
    if (Math.max.apply(null, base) <= width / n - hyst(was)) { labels[0].removeChild(probe); return; }
    var gap = tokenPx("--sb-space-1", 4), narrow = tokenPx("--sb-space-0-5", 2), target = tokenPx("--sb-size-target-touch", 48);
    var size = drawn, need, total;
    function needs(ws, side) {
      need = ws.map(function (w) { return Math.max(Math.ceil(w) + 2 * side, target); });
      total = need.reduce(function (a, b) { return a + b; }, 0);
    }
    for (;;) {
      var ws = size === drawn ? base : widest(size);
      needs(ws, gap);
      if (total > width && size <= floor) needs(ws, narrow);
      if (total <= width || size <= floor) break;
      size = Math.max(floor, size - 0.5);
    }
    labels[0].removeChild(probe);
    nav.setAttribute("data-sb-fit", "words");
    items.forEach(function (a, i) { a.style.setProperty("--sb-nav-need", need[i] + "px"); });
    if (size < drawn) nav.style.setProperty("--sb-nav-size", size + "px");
  }

  // ------------------------------------------------------------------ 4 several series
  function fitSeries(fig) {
    var plot = fig.querySelector(".sb-chart__plot"), area = plot && plot.querySelector(".sb-chart__area");
    var ends = plot && Array.prototype.slice.call(plot.querySelectorAll(".sb-chart__ends > .sb-chart__end--series"));
    if (!area || !ends || ends.length < 2 || !plot.clientWidth) return;
    var legend = fig.querySelector(":scope > .sb-chart__legend");
    var now = fig.getAttribute("data-sb-fit") === "values";
    // measure the ends with their names, each on one line (sebaro.css: data-sb-fit="measure")
    fig.setAttribute("data-sb-fit", "measure");
    var half = plot.clientWidth / 2 - hyst(now), h = area.clientHeight;
    var one = ends.every(function (li) { return li.getBoundingClientRect().width <= half + 0.5 && li.getClientRects().length === 1; });
    // move ends that would touch apart: top to bottom at least one label height, then back inside the area
    function place(apply) {
      var spots = ends.map(function (li) {
        return { li: li, y: (1 - px(li.getAttribute("data-sb-y")) / 100) * h, size: li.getBoundingClientRect().height };
      }).sort(function (a, b) { return a.y - b.y; });
      var at = [];
      spots.forEach(function (s, i) { at[i] = i ? Math.max(s.y, at[i - 1] + (spots[i - 1].size + s.size) / 2) : s.y; });
      for (var i = at.length - 1; i >= 0; i--) {   // no lower than the base line, then up from there
        at[i] = Math.min(at[i], i === at.length - 1 ? h : at[i + 1] - (spots[i].size + spots[i + 1].size) / 2);
      }
      if (apply) spots.forEach(function (s, i) {
        var d = Math.round((at[i] - s.y) * 10) / 10;
        if (d) s.li.style.setProperty("--sb-chart-shift", d + "px"); else s.li.style.removeProperty("--sb-chart-shift");
      });
      return spots.every(function (s, i) { return Math.abs(at[i] - s.y) <= s.size / 2; });
    }
    var values = !(one && place(false));
    if (values) fig.setAttribute("data-sb-fit", "values"); else fig.removeAttribute("data-sb-fit");
    place(true);   // the shifts for the form now shown, with its own label heights
    if (legend && legend.hasAttribute("data-sb-fit-legend")) legend.hidden = !values;
  }

  // ------------------------------------------------------------------ 4b slot labels that would touch
  // As Compose (D99 (2)): x labels under a chart that would run into each other are left out instead of
  // overlapping, read from the back, so the latest stay („Mo Mi Fr So“). The slots are aria-hidden (the values table and
  // the bars carry the words), so only the picture changes. data-sb-fit="hidden" on the label.
  function fitSlots(ol) {
    var items = Array.prototype.filter.call(ol.children, function (li) { return li.textContent.trim(); });
    if (items.length < 2 || !ol.clientWidth) return;
    items.forEach(function (li) { li.removeAttribute("data-sb-fit"); });
    var rtl = getComputedStyle(ol).direction === "rtl", keep = null;
    function box(li) {   // the text's own box, not the slot's
      var r = document.createRange(); r.selectNodeContents(li);
      var b = r.getBoundingClientRect();
      return b.width ? b : li.getBoundingClientRect();
    }
    for (var i = items.length - 1; i >= 0; i--) {
      var b = box(items[i]);
      if (keep && (rtl ? b.left < keep.right + 4 : b.right > keep.left - 4)) { items[i].setAttribute("data-sb-fit", "hidden"); continue; }
      keep = b;
    }
  }

  // ------------------------------------------------------------------ 4c the deviation head (OR-2)
  // „weniger · 0 = 7 Std. · mehr“ over the bars: while the three words stand beside each other with 8 px between them
  // (the grid's gap) in one line, nothing changes; else data-sb-fit="stack" puts each on its own line, towards its
  // side, the midpoint centred on the zero line (sebaro.css; as Compose). Measured in the one-line form.
  function fitHead(p) {
    var kids = Array.prototype.slice.call(p.children);
    if (kids.length !== 3 || !p.clientWidth) return;
    p.removeAttribute("data-sb-fit");
    var gap = px(getComputedStyle(p).columnGap);
    var boxes = kids.map(function (k) { var r = document.createRange(); r.selectNodeContents(k); return r.getBoundingClientRect(); });
    var rtl = getComputedStyle(p).direction === "rtl";
    if (rtl) boxes.reverse();
    var touch = boxes.some(function (b, i) { return i > 0 && b.left < boxes[i - 1].right + gap - 0.5; }) ||
      kids.some(function (k) { return k.getClientRects().length > 1 || k.scrollWidth > k.clientWidth + 0.5; });
    if (touch) p.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 4d the top bar (D102 lane narrow)
  // A bar with a back button or actions: while every word of its title and subtitle fits the heading's line beside
  // them, nothing changes; once a word would have to break there, data-sb-fit="stack" puts the heading on its own line
  // under the back button and the actions (sebaro.css), where it has the whole bar. Measured in the one-line form,
  // with the hyphen spans of the last pass taken away; without the script the heading wraps under them below 9rem.
  function fitTopBar(bar) {
    var heading = bar.querySelector(":scope > .sb-top-bar__heading");
    if (!heading || !bar.clientWidth) return;
    if (!bar.querySelector(":scope > .sb-icon-button:first-child, :scope > .sb-top-bar__actions")) { bar.removeAttribute("data-sb-fit"); return; }
    unwrapWords(heading);
    bar.removeAttribute("data-sb-fit");
    var range = document.createRange(), need = false;
    Array.prototype.forEach.call(heading.querySelectorAll(".sb-top-bar__title, .sb-top-bar__subtitle"), function (el) {
      var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (var n = tw.nextNode(); n && !need; n = tw.nextNode()) {
        var m;
        BREAK_AFTER.lastIndex = 0;
        while ((m = BREAK_AFTER.exec(n.data)) && !need) {
          range.setStart(n, m.index);
          range.setEnd(n, m.index + m[0].length);
          var tops = [];
          Array.prototype.forEach.call(range.getClientRects(), function (r) {
            if (r.width > 0 && !tops.some(function (t) { return Math.abs(t - r.top) < 2; })) tops.push(r.top);
          });
          if (tops.length > 1) need = true;
        }
      }
    });
    if (need) bar.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 4e an action with an icon (D102 lane narrow)
  // A primary, secondary or danger action with its icon beside its words: once a word would have to break beside the
  // icon but fits the action's own width, data-sb-fit="stack" puts the icon above the words (sebaro.css), so „GIF
  // suchen“ wraps between words; measured in the one-line form. The bottom bar's full-width action too (until the
  // review of the D102 lane narrow it did this in CSS whenever its words took two lines, which changed 100 %).
  function brokenWords(el, room) {
    var range = document.createRange(), tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), found = false;
    for (var n = tw.nextNode(); n && !found; n = tw.nextNode()) {
      if (n.parentElement && n.parentElement.closest(".sb-visually-hidden")) continue;
      var m;
      BREAK_AFTER.lastIndex = 0;
      while ((m = BREAK_AFTER.exec(n.data)) && !found) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        var tops = [], w = 0;
        Array.prototype.forEach.call(range.getClientRects(), function (r) {
          if (r.width <= 0) return;
          w += r.width;
          if (!tops.some(function (t) { return Math.abs(t - r.top) < 2; })) tops.push(r.top);
        });
        if (tops.length > 1 && w <= room + 0.5) found = true;
      }
    }
    return found;
  }
  // the words take more than one line (their text boxes stand at more than one height)
  function wraps(el) {
    var range = document.createRange(), tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), tops = [];
    for (var n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.data.trim() || (n.parentElement && n.parentElement.closest(".sb-visually-hidden"))) continue;
      range.selectNodeContents(n);
      Array.prototype.forEach.call(range.getClientRects(), function (r) {
        if (r.width > 0 && !tops.some(function (t) { return Math.abs(t - r.top) < 2; })) tops.push(r.top);
      });
    }
    return tops.length > 1;
  }
  function fitAction(btn) {
    var icon = btn.clientWidth && btn.querySelector(":scope > .sb-icon");
    if (!icon) return;
    unwrapWords(btn);
    btn.removeAttribute("data-sb-fit");
    var cs = getComputedStyle(btn), room = btn.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
    // D102 lane patterns: also when the words wrap and the line beside the icon is narrower than
    // two of the action's letters (2em; a busy action's spinner in a narrow dialog at 200 %): above the words the
    // icon gives them the action's whole width, even where a long word still has to break there
    var beside = room - icon.getBoundingClientRect().width - px(cs.columnGap);
    if (brokenWords(btn, room) || (beside < 2 * px(cs.fontSize) && wraps(btn))) btn.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 4f a menu item with keys (guide 2.11.0 request)
  // An item with a shortcut at its end: while every word fits the room beside the keys, nothing changes; once a word
  // would have to break there but fits the item's own width beside its check slot or icon, data-sb-fit="stack" puts
  // the keys under the words („Bearbeiten“ beside ⌘E at 200 % on 320 px). Measured in the one-line form.
  function fitMenuKeys(item) {
    if (!item.clientWidth || !item.querySelector(":scope > .sb-keys")) { if (item.hasAttribute("data-sb-fit")) item.removeAttribute("data-sb-fit"); return; }
    unwrapWords(item);
    item.removeAttribute("data-sb-fit");
    var cs = getComputedStyle(item), room = item.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
    var lead = item.querySelector(":scope > .sb-menu__check:first-child, :scope > .sb-icon:first-child");
    if (lead) room -= lead.getBoundingClientRect().width + px(cs.columnGap);
    if (brokenWords(item, room)) item.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 4g dialog actions that wrap
  function fitDialogActions(row) {
    var kids = Array.prototype.filter.call(row.children, function (k) { return k.getClientRects().length > 0; });
    if (!row.clientWidth || kids.length < 2) { if (row.hasAttribute("data-sb-fit")) row.removeAttribute("data-sb-fit"); return; }
    row.removeAttribute("data-sb-fit");
    var top = kids[0].getBoundingClientRect().top;
    if (kids.some(function (k) { return Math.abs(k.getBoundingClientRect().top - top) > 1; })) row.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 4h a switch row with a leading icon
  // While every word of the label fits beside the icon and the switch, nothing changes; once one would have to break
  // there, data-sb-fit="stack": the label keeps the line beside the icon, the switch goes to the line under it, at
  // the end, so „Einstellungen“ at 200 % on 320 px stays whole. A word too long even for that line still breaks (step
  // 5 hyphenates it), with the most room it can get. Measured in the one-line form.
  function fitSwitchRow(row) {
    var lead = row.clientWidth && row.querySelector(":scope > .sb-switch-row__lead");
    var label = lead && lead.nextElementSibling, sw = row.querySelector(":scope > .sb-switch");
    if (!label || !sw || label === sw) { if (row.hasAttribute("data-sb-fit")) row.removeAttribute("data-sb-fit"); return; }
    unwrapWords(row);
    row.removeAttribute("data-sb-fit");
    if (brokenWords(label, Infinity)) row.setAttribute("data-sb-fit", "stack");
  }

  // ------------------------------------------------------------------ 5 hyphens only for an overlong word
  var BREAK_AFTER = /[^ \t\n\r\f​\-‐–—\/]+[\-‐–—\/]?/g;
  function blockWidth(el, cache) {
    if (cache.has(el)) return cache.get(el);
    var b = el;
    // only a plain inline box (or display: contents) takes its line from a parent; inline-flex, inline-grid and
    // inline-block lay out their own lines (a button's words)
    while (b && b !== document.body && /^(inline|contents)$/.test(getComputedStyle(b).display)) b = b.parentElement;
    var w = b ? b.clientWidth : 0;
    cache.set(el, w);
    return w;
  }
  // take the spans of the last pass away again, so every word is measured without hyphens: first the word spans,
  // then the carrier span a text run of a flex or grid container got (so the run stays one item, not three)
  function unwrapOne(span) {
    var parent = span.parentNode;
    if (!parent) return;
    if (span.children.length) {   // a word across inline elements (a palette's marked hit): its elements stay
      var first = span.firstChild, last = span.lastChild, before = span.previousSibling, after = span.nextSibling;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      parent.removeChild(span);
      if (last && last.nodeType === 3 && after && after.nodeType === 3) { last.data += after.data; parent.removeChild(after); }
      if (first && first.nodeType === 3 && before && before.nodeType === 3) { before.data += first.data; parent.removeChild(first); }
      return;
    }
    var t = document.createTextNode(span.textContent), prev = span.previousSibling, next = span.nextSibling;
    parent.replaceChild(t, span);
    if (next && next.nodeType === 3) { t.data += next.data; parent.removeChild(next); }
    if (prev && prev.nodeType === 3) { prev.data += t.data; parent.removeChild(t); }
  }
  // the break opportunity after „/“ of the last pass (below) goes too, and its two text pieces join again
  function unwrapBreak(w) {
    var parent = w.parentNode, before = w.previousSibling, after = w.nextSibling;
    if (!parent) return;
    parent.removeChild(w);
    if (before && after && before.nodeType === 3 && after.nodeType === 3) { before.data += after.data; parent.removeChild(after); }
  }
  function unwrapWords(root) {
    Array.prototype.forEach.call(root.querySelectorAll("span[data-sb-fit-word]"), unwrapOne);
    Array.prototype.forEach.call(root.querySelectorAll("wbr[data-sb-fit-wbr]"), unwrapBreak);
    Array.prototype.forEach.call(root.querySelectorAll("span[data-sb-fit-text]"), unwrapOne);
  }
  // A word may run across inline elements („<b>Woch</b>enrückblick“, a palette's marked hit, D102 (6)): its pieces
  // in neighbouring text nodes of the same line box with no break between them are one word (as OVF6 counts them).
  // Such a word is measured whole and wrapped whole, so the browser hyphenates „Wochen-rückblick“, not the piece
  // „enrück-blick“; when the word starts or ends inside an element that holds more than the word, it gets no
  // hyphens and keeps the break without one (review of the desktop lane, DSK-R4)
  var NOT_IN_WORD = "[role=\"doc-noteref\"], [role=\"doc-backlink\"], sup, sub";
  var LEAD = /^[^ \t\n\r\f​\-‐–—\/]+[\-‐–—\/]?/, TAIL = /[^ \t\n\r\f​\-‐–—\/]+$/;
  function lineBoxOf(el) {
    var b = el;
    while (b && b !== document.body && /^(inline|contents)$/.test(getComputedStyle(b).display)) b = b.parentElement;
    return b;
  }
  // the range's ends lifted out of the inline elements the word fills from their start / to their end, so the range
  // holds whole elements of one parent; false when an end sits inside an element that holds more than the word
  function liftEnds(range) {
    var host = range.commonAncestorContainer, n = range.startContainer;
    if (n.parentNode !== host) {
      if (range.startOffset !== 0) return false;
      while (n.parentNode !== host) { if (n.previousSibling) return false; n = n.parentNode; }
      range.setStartBefore(n);
    }
    n = range.endContainer;
    if (n.parentNode !== host) {
      if (range.endOffset !== n.data.length) return false;
      while (n.parentNode !== host) { if (n.nextSibling) return false; n = n.parentNode; }
      range.setEndAfter(n);
    }
    return host.nodeType === 1 && !/(flex|grid)$/.test(getComputedStyle(host).display);
  }
  function hyphenPass(root) {
    root = root || document.body;
    if (!root.isConnected) return;
    while (root.matches && root.matches("span[data-sb-fit-word], span[data-sb-fit-text]")) root = root.parentElement;
    unwrapWords(root);
    var at = { sole: soleTexts(root) };
    var range = document.createRange(), found = measureWords(root, range, at);
    // a broken token first gets its breaks after - . _ / @ + (D177 (3)), then the words are measured again
    var tokens = found.filter(function (f) { return f.token && f.token.node; });
    if (tokens.length) {
      var done = [];
      for (var t = tokens.length - 1; t >= 0; t--) {
        var tk = tokens[t].token;
        if (done.some(function (d) { return d.node === tk.node && d.from === tk.from; })) continue;
        done.push(tk);
        breakToken(tk);
      }
      found = measureWords(root, range, at);
    }
    // Chromium gives no break after „/“ between letters, so in „kompakt/komfortabel“ break-word cuts the second word
    // although it would fit its own line after the slash (the guide's OVF6 request, review of the D105 lane narrow-
    // tools-docs, NTD-R2): such a piece first gets a <wbr> after the slash and the words are measured again; only a
    // piece that still does not fit its line then gets hyphens. Inside a framework only within one text node
    var slashed = found.filter(function (f) { return f.afterSlash && !f.token && (f.start > 0 || !framework(f.node.parentElement)); });
    if (slashed.length) {
      for (var j = slashed.length - 1; j >= 0; j--) breakAfterSlash(slashed[j]);
      found = measureWords(root, range, at);
    }
    wrapWords(found.filter(function (f) { return !f.token; }), range);
  }
  // A framework (React) keeps its text nodes and moves them itself: inside [data-sb-fit-framework] a text node is
  // split or wrapped only where it is its element's only child (the framework then sets the element's whole text, so
  // it never meets the pieces) and its element is no flex or grid box (whose text would need a carrier span around
  // the framework's node): the node stays where the framework put it, and no node it made is moved or taken away.
  // Should the framework still write into such a node or take it away, the pieces after it go (note below)
  function framework(el) { return !!el && !!el.closest("[data-sb-fit-framework]"); }
  function soleTexts(root) {
    var sole = new WeakSet();
    if (!document.querySelector("[data-sb-fit-framework]")) return sole;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (var t = tw.nextNode(); t; t = tw.nextNode()) if (t.parentNode && t.parentNode.childNodes.length === 1) sole.add(t.parentNode);
    return sole;
  }
  function mayTouch(el, at) {
    return !framework(el) || at.sole.has(el) && !/(flex|grid)$/.test(getComputedStyle(el).display);
  }
  // a token (D177 (3)): a run without a space that holds . _ @ or + between two characters, or (v4.4.0) a colon
  // between two characters that are not both digits („androidx.customview:poolingcontainer“, never „07:30“)
  var SEP = "-._/@+:";
  function isToken(run) { return /[^\s\-._\/@+:][._@+](?=\S)|[^\s\-._\/@+:\d]:(?=\S)|[^\s\-._\/@+:]:(?=[^\s\d])/.test(run); }
  function digitColon(run, i) { return run.charAt(i) === ":" && /\d/.test(run.charAt(i - 1)) && /\d/.test(run.charAt(i + 1)); }
  // where a token may break, as sbFileName on Android: after - . _ / @ + :, not after its last character, not inside a
  // run of them, not after those it begins with, not after the dot of an extension of one to four letters or digits,
  // not at a colon between two digits
  function tokenBreaks(run) {
    var dot = run.lastIndexOf("."), out = [];
    if (!(dot > 0 && /^[\p{L}\p{N}]{1,4}$/u.test(run.slice(dot + 1)))) dot = -1;
    for (var i = 0; i < run.length - 1; i++) {
      if (SEP.indexOf(run.charAt(i)) < 0 || i === dot || SEP.indexOf(run.charAt(i + 1)) >= 0 || digitColon(run, i)) continue;
      if (/^[\-._\/@+:]*$/.test(run.slice(0, i))) continue;
      out.push(i + 1);
    }
    return out;
  }
  var pieces = new WeakSet();   // the text nodes the script split off (the rest after a word span or a <wbr>)
  function breakToken(tk) {
    var n = tk.node, cuts = tokenBreaks(tk.run);
    if (!cuts.length || !n.parentNode) return;
    carry(n);
    for (var i = cuts.length - 1; i >= 0; i--) {
      var rest = n.splitText(tk.from + cuts[i]), wbr = document.createElement("wbr");
      pieces.add(rest);
      wbr.setAttribute("data-sb-fit-wbr", "");
      n.parentNode.insertBefore(wbr, rest);
    }
  }
  function carry(node) {   // a text run of a flex or grid container stays one item: a carrier span around it
    var host = node.parentNode;
    if (host && host.nodeType === 1 && !host.hasAttribute("data-sb-fit-text") &&
        /(flex|grid)$/.test(getComputedStyle(host).display)) {
      var carrier = document.createElement("span");
      carrier.setAttribute("data-sb-fit-text", "");
      host.replaceChild(carrier, node);
      carrier.appendChild(node);
    }
  }
  // a break after „/“ only where the text before it ends in a slash that follows a word: never after the separators a
  // name begins with („/Users“, „../a“), and a run of separators stays together („a//b“ may break after „//“, the
  // piece after it is then measured whole) — the rule of the file names
  function slashBreak(before) {
    if (!/\/$/.test(before)) return false;
    var j = before.length - 1;
    while (j >= 0 && "-._/".indexOf(before.charAt(j)) >= 0) j--;
    return j >= 0 && !/\s/.test(before.charAt(j));
  }
  function breakAfterSlash(f) {
    var wbr = document.createElement("wbr"), n = f.node;
    wbr.setAttribute("data-sb-fit-wbr", "");
    if (f.start > 0) {
      carry(n);
      var rest = n.splitText(f.start);
      pieces.add(rest);
      n.parentNode.insertBefore(wbr, rest);
      return;
    }
    // the piece starts an inline element („kompakt/<b>komfort</b>abel“): the break goes before that element
    var t = n;
    while (!t.previousSibling && t.parentNode && t.parentNode !== f.box && /^(inline|contents)$/.test(getComputedStyle(t.parentNode).display)) t = t.parentNode;
    if (t.parentNode) t.parentNode.insertBefore(wbr, t);
  }
  function measureWords(root, range, at) {
    var found = [], skip = new WeakMap(), widths = new WeakMap(), boxes = new WeakMap();
    var nodes = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (var t0 = tw.nextNode(); t0; t0 = tw.nextNode()) nodes.push(t0);
    var skipped = function (el) { if (!skip.has(el)) skip.set(el, !!el.closest(NO_HYPHENS)); return skip.get(el); };
    var box = function (el) { if (!boxes.has(el)) boxes.set(el, lineBoxOf(el)); return boxes.get(el); };
    // the neighbour text node that carries the same word on: same line box, not skipped, no break at the seam; a
    // note digit („Cookies¹“, sb-note-ref) or a raised / lowered index is no part of the word
    var joins = function (o, lb) {
      return !!o && !!o.parentElement && o.data.length > 0 && !skipped(o.parentElement) && box(o.parentElement) === lb &&
        !o.parentElement.closest(NOT_IN_WORD);
    };
    for (var i0 = 0; i0 < nodes.length; i0++) {
      var n = nodes[i0], el = n.parentElement;
      if (!el || !/\S/.test(n.data) || skipped(el) || !mayTouch(el, at)) continue;
      var lb = box(el), prev = nodes[i0 - 1], next = nodes[i0 + 1];
      var fs = px(getComputedStyle(el).fontSize), bw = blockWidth(el, widths), m;
      BREAK_AFTER.lastIndex = 0;
      while ((m = BREAK_AFTER.exec(n.data))) {
        var word = m[0], start = m.index, end = m.index + word.length, endNode = n, endAt = end, whole = word;
        // a piece that carries on the word of the text before is handled with that word
        if (start === 0 && joins(prev, lb) && TAIL.test(prev.data)) continue;
        // a word that carries on into the next text nodes: take their leading pieces
        for (var k = i0 + 1; endAt === endNode.data.length && !/[\-‐–—\/]$/.test(whole) && joins(nodes[k], lb); k++) {
          var lead = LEAD.exec(nodes[k].data);
          if (!lead) break;
          whole += lead[0]; endNode = nodes[k]; endAt = lead[0].length;
        }
        if (whole.length < 4 || whole.indexOf("\u00ad") >= 0 || whole.length * fs * 0.85 < bw) continue;
        range.setStart(n, start);
        range.setEnd(endNode, endAt);
        var tops = [];
        Array.prototype.forEach.call(range.getClientRects(), function (r) {
          if (r.width > 0 && !tops.some(function (t) { return Math.abs(t - r.top) < 2; })) tops.push(r.top);
        });
        // break-word breaks inside a word only when it alone does not fit its line: that word, and no other
        if (tops.length < 2 || endNode !== n && framework(el)) continue;
        found.push({ node: n, start: start, endNode: endNode, end: endAt, box: lb,
          afterSlash: start > 0 ? slashBreak(n.data.slice(0, start)) : !!prev && joins(prev, lb) && slashBreak(prev.data),
          token: tokenOf(n, start, endNode, endAt, whole, prev, next, joins, lb) });
      }
    }
    return found;
  }
  // the token a broken word belongs to (D177 (3)): null for a word; { node, from, run } for one inside its text node,
  // which gets its breaks; {} for one that runs on into a neighbour (a piece after a <wbr>, an inline element), which
  // only keeps its hyphen away
  function tokenOf(n, start, endNode, endAt, whole, prev, next, joins, lb) {
    if (endNode !== n) return isToken(whole) ? {} : null;
    var from = start - /\S*$/.exec(n.data.slice(0, start))[0].length;
    var to = endAt + /^\S*/.exec(n.data.slice(endAt))[0].length;
    var run = n.data.slice(from, to), all = run, inside = true;
    if (from === 0 && joins(prev, lb) && /\S$/.test(prev.data)) { all = /\S*$/.exec(prev.data)[0] + all; inside = false; }
    if (to === n.data.length && joins(next, lb) && /^\S/.test(next.data)) { all += /^\S*/.exec(next.data)[0]; inside = false; }
    if (!isToken(all)) return null;
    return inside ? { node: n, from: from, run: run } : {};
  }
  function wrapWords(found, range) {
    // wrap from the back, so the offsets of earlier words in the same text stay right
    for (var i = found.length - 1; i >= 0; i--) {
      var f = found[i], span = document.createElement("span");
      if (f.endNode !== f.node) {   // a word across inline elements
        range.setStart(f.node, f.start);
        range.setEnd(f.endNode, f.end);
        if (!liftEnds(range)) continue;
        span.className = "sb-hyphenate";
        span.setAttribute("data-sb-fit-word", "");
        range.surroundContents(span);
        continue;
      }
      carry(f.node);
      span.className = "sb-hyphenate";
      span.setAttribute("data-sb-fit-word", "");
      range.setStart(f.node, f.start);
      range.setEnd(f.node, f.end);
      range.surroundContents(span);
      if (span.nextSibling && span.nextSibling.nodeType === 3) pieces.add(span.nextSibling);   // the rest of f.node
    }
  }

  // Opening titles keep whole words, including at 200 % text on a narrow page (D143 (6)).
  // Reset first so a growing viewport or shorter replacement title can recover its fluid role.
  function fitOpening(el) {
    el.style.removeProperty("font-size");
    if (!el.getClientRects().length) return;
    var cs = getComputedStyle(el), size = px(cs.fontSize), room = el.clientWidth;
    var probe = document.createElement("span");
    probe.className = "sb-fit-probe";
    probe.style.font = cs.font;
    probe.style.letterSpacing = cs.letterSpacing;
    probe.style.inlineSize = "max-content";
    probe.style.whiteSpace = "nowrap";
    el.appendChild(probe);
    var widest = 0;
    words(el).split(/\s+/).forEach(function (word) {
      probe.textContent = word;
      widest = Math.max(widest, probe.getBoundingClientRect().width);
    });
    el.removeChild(probe);
    if (widest > room && room > 0) el.style.fontSize = (size * room / widest * 0.99) + "px";
  }

  // ------------------------------------------------------------------ scheduling
  var PARTS = [
    [".sb-opening__title", fitOpening], [".sb-segmented", fitSegmented], [".sb-progress__steps", fitSteps],
    [".sb-chart", function (fig) {
      if (fig.querySelector(".sb-chart__end--series")) fitSeries(fig);
    }],
    [".sb-chart__slots", fitSlots], [".sb-chart__diverging-head", fitHead], [".sb-top-bar", fitTopBar],
    [":is(.sb-primary-action, .sb-secondary-action, .sb-danger-action)", fitAction], [".sb-menu__item", fitMenuKeys],
    [".sb-dialog__actions", fitDialogActions], [".sb-switch-row", fitSwitchRow], [".sb-bottom-nav", fitNav]
  ];
  var queue = new Set(), whole = false, frame = 0, lastKey = "";
  var ro = typeof ResizeObserver === "function" ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { if (e.target === document.body) { if (key() !== lastKey) whole = true; } else queue.add(e.target); });
    later();
  }) : null;
  function key() {
    var r = document.documentElement;
    return [window.innerWidth, getComputedStyle(r).fontSize, r.getAttribute("data-theme"),
      matchMedia("(prefers-color-scheme: dark)").matches, document.fonts ? document.fonts.status : ""].join("|");
  }
  function later() { if (!frame) frame = requestAnimationFrame(run); }
  function run() {
    frame = 0;
    var all = whole;
    whole = false;
    fresh = all && key() !== lastKey;
    var todo = all ? null : Array.from(queue);
    queue.clear();
    PARTS.forEach(function (p) {
      Array.prototype.forEach.call(document.querySelectorAll(p[0]), function (el) {
        if (all || todo.indexOf(el) >= 0) p[1](el);
      });
    });
    if (all) { lastKey = key(); hyphenPass(document.body); }
    else todo.forEach(function (el) { if (el.isConnected) hyphenPass(el); });
    if (mo) mo.takeRecords();   // the changes of this pass are the script's own
  }
  // the page changed (D177 (3)): a framework rendered a view, a script wrote a message. The parts around a change and
  // in what came in are measured (and watched for their size), and the words that came in get step 5
  var OWN = "span[data-sb-fit-word], span[data-sb-fit-text], wbr[data-sb-fit-wbr], .sb-fit-probe";
  // what the script put after a text node it split: its word span, its <wbr>, the rest it split off
  function ours(x) { return !!x && (x.nodeType === 3 ? pieces.has(x) : x.nodeType === 1 && x.matches(OWN)); }
  function dropAfter(x) { while (ours(x)) { var nx = x.nextSibling; x.parentNode.removeChild(x); x = nx; } }
  function note(r) {
    // another hand wrote the whole text into a node the script had split, or took that node away: its pieces go
    // (a framework that holds the node, or a script; the next pass measures the new text)
    var gone = r.removedNodes.length ? r.removedNodes[r.removedNodes.length - 1] : null;
    if (r.type === "characterData" && !pieces.has(r.target)) dropAfter(r.target.nextSibling);
    else if (gone && gone.nodeType === 3 && !pieces.has(gone)) dropAfter(r.nextSibling);
    var t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
    if (!t || !t.isConnected || t.closest(OWN)) return;
    var add = function (x) { if (ro) ro.observe(x); queue.add(x); };
    PARTS.forEach(function (p) {
      var around = t.closest(p[0]);
      if (around) add(around);
      Array.prototype.forEach.call(r.addedNodes, function (a) {
        if (a.nodeType !== 1 || a.matches(OWN)) return;
        if (a.matches(p[0])) add(a);
        Array.prototype.forEach.call(a.querySelectorAll(p[0]), add);
      });
    });
    // step 5 only where words came in: a changed text, a text or an element added (not the whole element that got
    // a child, so a helper a script hangs into the body does not measure the page)
    if (r.type === "characterData") { queue.add(t); return; }
    Array.prototype.forEach.call(r.addedNodes, function (a) {
      if (a.nodeType === 3) queue.add(t);
      else if (a.nodeType === 1 && !a.matches(OWN)) queue.add(a);
    });
  }
  var mo = typeof MutationObserver === "function" ? new MutationObserver(function (records) {
    records.forEach(note);
    later();
  }) : null;
  function refresh(el) {
    PARTS.forEach(function (p) {
      Array.prototype.forEach.call((el || document).querySelectorAll(p[0]), function (x) { if (ro) ro.observe(x); queue.add(x); });
    });
    if (!el) whole = true; else queue.add(el);
    later();
  }
  // radios changed elsewhere: a script, the user, a form reset
  function syncAll() { Array.prototype.forEach.call(document.querySelectorAll('.sb-segmented[data-sb-fit="select"]'), segSync); }
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('.sb-segmented input[type="radio"]')) segSync(t.closest(".sb-segmented"));
  });
  document.addEventListener("reset", function () { setTimeout(syncAll, 0); });

  function init() {
    // the CSS fallbacks for a page without this script step aside (sebaro.css: the series chart's values form)
    document.documentElement.setAttribute("data-sb-fit-ready", "");
    if (ro) ro.observe(document.body);
    if (mo) mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    refresh();
    window.addEventListener("resize", function () { whole = true; later(); });
    new MutationObserver(function () { whole = true; later(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    var mq = matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", function () { whole = true; later(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { whole = true; later(); });
  }
  window.sbFit = { refresh: function (el) { refresh(el || null); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

// What follows the bottom block inside its view (the site footer, which stays last): its height as --sb-after-action on
// the view, so the light of the main action stands behind the action and not behind the footer.
(function () {
  if (!("ResizeObserver" in window)) return;
  // the elements after the block, and after each box around it, up to its view („main“ around content and block)
  function following(block, view) {
    var found = [];
    for (var box = block; box && box !== view; box = box.parentElement) {
      for (var e = box.nextElementSibling; e; e = e.nextElementSibling) {
        if (box === block || !/^(absolute|fixed)$/.test(getComputedStyle(e).position) &&
          e.getBoundingClientRect().top >= box.getBoundingClientRect().bottom - 1) found.push(e);
      }
    }
    return found;
  }
  function viewOf(block) {
    var view = block.closest(".sb-view, .sb-app-frame__pane");
    return view && view.classList.contains("sb-view") ? view : null;
  }
  function measure(block) {
    var after = 0, view = viewOf(block);
    if (!view) return;
    following(block, view).forEach(function (e) { after += e.getBoundingClientRect().height; });
    if (after > 0) view.style.setProperty("--sb-after-action", after + "px");
    else view.style.removeProperty("--sb-after-action");
  }
  var sizes = new ResizeObserver(all);
  var watched = [];
  function all() { document.querySelectorAll(".sb-view .sb-bottom-block").forEach(measure); }
  function find() {
    var found = [];
    document.querySelectorAll(".sb-view .sb-bottom-block").forEach(function (block) {
      var view = viewOf(block);
      if (view) found = found.concat(following(block, view));
    });
    watched.forEach(function (e) { if (found.indexOf(e) < 0) sizes.unobserve(e); });
    found.forEach(function (e) { if (watched.indexOf(e) < 0) sizes.observe(e); });
    watched = found;
    all();
  }
  function init() {
    find();
    new MutationObserver(find).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
