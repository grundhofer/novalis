// D145 / DEMO-CHECK 1.14: semantic view checks, separate from paint counts.
function sbViewTypeCount(view) {
  var key = view.getAttribute('data-sb-view-type');
  var keys = 'entry overview list detail form flow tool result read history search settings about state-empty state-loading state-error state-permission outside account import help'.split(' ');
  var spur = ['overview', 'detail', 'result', 'flow', 'tool'];   // where a view may say „x of y“ (Blueprint, view types)
  var none = ['detail', 'read', 'history', 'search', 'settings', 'about'];
  function visible(e) { return e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; }
  function owned(selector) { return (view.matches(selector) ? [view] : []).concat(Array.from(view.querySelectorAll(selector))).filter(function (e) { return e.closest('[data-sb-view]') === view && visible(e); }); }
  var errors = [];
  if (key !== null && visible(view)) {
    if (keys.indexOf(key) < 0) errors.push('unknown');
    if (spur.indexOf(key) < 0 && owned('.sb-spur').length) errors.push('spur');
    if (none.indexOf(key) >= 0 && owned('.sb-primary-action').length) errors.push('primary');
    // A list requires a semantic ul/ol.sb-list or .sb-listbox with role=listbox.
    // Cards, app tiles or collection grids in that view fail even beside a valid list.
    if (key === 'list' && (!owned('ul.sb-list, ol.sb-list, .sb-listbox[role="listbox"]').length ||
        owned('.sb-card, .sb-app-tile, [data-sb-collection="grid"]').length)) errors.push('list');
  }
  var framePrimary = view.matches('.sb-app-frame') ? Array.from(view.querySelectorAll('.sb-primary-action')).filter(visible).length : null;
  return { viewType: key, viewTypeErrors: errors, framePrimary: framePrimary };
}

// D143 (7), D144 (6): task boundaries, not arbitrary layout wrappers.
function sbControlLevels(view) {
  var boundary = '[data-sb-action-area], [data-sb-view], [data-sb-web-app-head], header, section, .sb-site-header, .sb-section, .sb-card, .sb-list-row, .sb-top-bar, .sb-toolbar, .sb-dialog__actions, .sb-window__part, .sb-window__head, .sb-window__bar, .sb-board__column, .sb-find-bar';
  var counts = new Map(), themeButtons = 0, areas = Array.from(view.querySelectorAll(boundary));
  function visible(e) { return e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; }
  view.querySelectorAll('.sb-secondary-action, .sb-theme-button, [data-sb-theme-button]').forEach(function (e) {
    if (e.closest('[data-sb-view]') !== view || !visible(e)) return;
    if (e.matches('.sb-theme-button, [data-sb-theme-button]') && e.closest('[data-sb-web-app-head]')) themeButtons++;
    if (!e.matches('.sb-secondary-action, .sb-theme-button, [data-sb-theme-button]')) return;
    var area = e.parentElement.closest(boundary) || view;
    var count = counts.get(area) || { area: area.getAttribute('data-sb-action-area') || area.id || area.getAttribute('data-sb-view') || (area.className || area.tagName) + ' [' + areas.indexOf(area) + ']', outlined: 0, cancels: 0 };
    // Only one explicitly marked cancel in dialog actions is exempt. Never infer a role from translated words.
    if (e.hasAttribute('data-sb-dialog-cancel') && area.matches('.sb-dialog__actions') && !count.cancels) count.cancels++;
    else count.outlined++;
    counts.set(area, count);
  });
  return { outlinedAreas: Array.from(counts.values()), headerThemeButtons: themeButtons };
}

// sb-colour-count.js: the colour count per view, a port of sketch A's live check
// (concepts/runde-2/colour-is-function/skizze.js checkFrame). A review aid for demos and app stand-ins, and since
// 2026-10-22 the gate group `colour` of tools/check_demo.py (COL1-COL6), which calls sbColourCount on every view.
// Every view root carries data-sb-view="<name>" (and data-sb-primary-expected="0" where the view has no primary
// action). The line is written into the element [data-sb-colour-count="<name>"], e.g.
// „Farbprüfung: Hauptaktion 1 · Ort 4 · Status 3 · App-Zeichen 1 · Farben ohne Rolle 0 · Text auf Farbfläche 0 · bestanden“.
// The ink of an icon tile (.sb-icon-tile) is a letter or a glyph of the entry, never a place, and is not counted.
// Sign tiles (.sb-sign-tile) count as „App-Zeichen“, not as colours. Colours with a local job count only inside their
// part (LOCAL below; anywhere else they are colours without a role): the category tones in .sb-category (D91 C1b), the mark in mark / .sb-mark
// (C2a), the categorical, sequential and diverging chart colours in charts (D91 G6a) and
// the code colours in code (D67). The person tones count only as a line of an .sb-avatar or .sb-person with
// data-sb-person (FAR-16: a ring, never a fill or text), the subtle fills and their ink only as the kind circles of
// feedback (.sb-feedback__kind-icon, FAR-02). The line names only the core jobs.
// Known gaps (as in the sketch): pseudo-element paints (checkbox marks, chip frames, slider handles) and focus outlines
// are not read.
function sbColourCount(view) {
  var ROLES = {
    neutral: ["bg", "surface", "surface-raised", "surface-sunken", "text", "text-muted", "text-subtle", "border",
      "border-strong", "scrim", "on-accent", "on-primary-action", "on-place-fill", "hover-fill", "pressed-fill",
      "control-fill", "symbol-fill", "choice-fill", "bar-fill", "track"],
    // before place: the action blue is also the accent and the link; only as a fill is it a main action
    primary: ["primary-action", "primary-action-hover", "primary-action-pressed"],
    place: ["place-fill", "accent", "link", "link-visited", "focus", "selection"],
    status: ["success", "warning", "danger", "info"],
    unused: ["accent-hover", "accent-pressed", "accent-subtle", "text-on-accent-subtle", "on-success", "on-warning",
      "on-danger", "on-info", "warning-subtle", "info-subtle",
      "text-on-success-subtle", "text-on-warning-subtle", "text-on-danger-subtle", "text-on-info-subtle"]
  };
  function series(prefix, n) { var a = []; for (var i = 1; i <= n; i++) a.push(prefix + i); return a; }
  var LOCAL = [                                              // [custom properties, the part they belong to]
    [series("--sb-category-", 8), ".sb-category"],
    [["--sb-mark", "--sb-mark-edge"], "mark, .sb-mark"],
    [series("--sb-dataviz-categorical-", 8).concat(series("--sb-dataviz-sequential-", 11),
      series("--sb-dataviz-diverging-", 11)), ".sb-chart"],
    [["--sb-syntax-keyword", "--sb-syntax-string", "--sb-syntax-constant", "--sb-syntax-comment",
      "--sb-syntax-number", "--sb-syntax-function"], "pre, code, .sb-code"]
  ];
  var PERSONS = series("--sb-person-", 12);
  // the kind circles of feedback (FAR-02's second exception): a subtle fill and its ink behind an icon, never text
  var KIND = ["danger", "success", "accent"].reduce(function (a, s) { return a.concat(["--sb-color-" + s + "-subtle", "--sb-color-text-on-" + s + "-subtle"]); }, []);
  // the ground a key mixes for its state (sebaro.css), each as written there: a role only as the fill of that key in that
  // state, never at rest, on another part, as a line or as text
  var KEY_HOVER = "color-mix(in oklab, var(--sb-color-control-fill), var(--sb-color-link) 10%)";
  var KEY_PRESSED = "color-mix(in oklab, var(--sb-color-control-fill), var(--sb-color-link) 18%)";
  var STATES = [                                             // [the mixed ground, the key in its state]
    [KEY_HOVER, ".sb-theme-button:hover, .sb-theme-button.is-hover, .sb-secondary-action:hover, .sb-secondary-action.is-hover"],
    [KEY_HOVER, ".sb-code__copy:hover, .sb-code__copy.is-hover, .sb-feedback__kind:hover, .sb-feedback__kind.is-hover"],
    // its menu or popup is open; a pane toggle keeps no ground
    [KEY_HOVER, '.sb-secondary-action--compact[aria-expanded="true"]:is([aria-haspopup]:not([aria-haspopup="false"]), [popovertarget], [aria-controls]:not([data-sb-window-toggle]))'],
    [KEY_PRESSED, ".sb-theme-button:active, .sb-theme-button.is-pressed, .sb-secondary-action:active, .sb-secondary-action.is-pressed"],
    ["color-mix(in oklab, var(--sb-color-choice-fill), var(--sb-color-danger) 5%)", ".sb-danger-action:hover, .sb-danger-action.is-hover"],
    ["color-mix(in oklab, var(--sb-color-choice-fill), var(--sb-color-danger) 10%)", ".sb-danger-action:active, .sb-danger-action.is-pressed"],
    ["color-mix(in oklab, var(--sb-color-place-fill), var(--sb-color-on-place-fill) 20%)", '.sb-doc-tabs__tab[aria-selected="true"] + .sb-doc-tabs__close:is(:hover, :active)']
  ];
  var map = {}, local = {}, person = {}, probe = document.createElement("span");
  view.appendChild(probe);                                   // resolves every role in the view's own mode
  Object.keys(ROLES).forEach(function (group) {
    ROLES[group].forEach(function (role) {
      probe.style.color = "var(--sb-color-" + role + ")";
      var c = getComputedStyle(probe).color;
      if (!(c in map)) map[c] = group;                       // equal values: the first group wins (neutral first)
    });
  });
  var defined = getComputedStyle(view);
  LOCAL.forEach(function (job) {
    job[0].forEach(function (prop) {
      if (!defined.getPropertyValue(prop).trim()) return;    // a role this palette does not have
      probe.style.color = "var(" + prop + ")";
      var c = getComputedStyle(probe).color;
      if (!(c in map)) (local[c] = local[c] || []).push(job[1]);
    });
  });
  var kind = {};
  KIND.forEach(function (prop) {
    probe.style.color = "var(" + prop + ")";
    kind[getComputedStyle(probe).color] = true;
  });
  PERSONS.forEach(function (prop) {
    if (!defined.getPropertyValue(prop).trim()) return;
    probe.style.color = "var(" + prop + ")";
    var c = getComputedStyle(probe).color;
    if (!(c in map)) person[c] = true;
  });
  var states = {};
  STATES.forEach(function (job) {
    probe.style.color = job[0];
    var c = getComputedStyle(probe).color;
    if (!(c in map)) (states[c] = states[c] || []).push(job[1]);
  });
  function stateFill(e, c) { return !!states[c] && states[c].some(function (sel) { return e.matches(sel); }); }
  probe.style.color = "var(--sb-color-place-fill)";
  var placeFill = getComputedStyle(probe).color;
  view.removeChild(probe);
  function clear(c) { return !c || c === "none" || c === "transparent" || /, 0\)$/.test(c); }
  function ownText(e) {
    return Array.prototype.some.call(e.childNodes, function (t) { return t.nodeType === 3 && /\S/.test(t.nodeValue); });
  }
  var SHAPES = /^(path|circle|rect|polygon|polyline|ellipse|line)$/i;
  // the Spur: at most one per view, no control, its share given as a number from 0 to 1 (Blueprint, part spur)
  var spurs = Array.from(view.querySelectorAll(".sb-spur")).filter(function (e) {
    return e.closest("[data-sb-view]") === view && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
  });
  var spurErrors = [];
  if (spurs.length > 1) spurErrors.push("more than one Spur");
  spurs.forEach(function (e) {
    var share = getComputedStyle(e).getPropertyValue("--sb-value").trim();
    if (!/^(0|1|0?\.\d+|1\.0+|0\.0+)$/.test(share)) spurErrors.push("no share from 0 to 1");
    if (e.querySelector('a, button, input, select, textarea, [tabindex], [role="slider"]') || e.closest('a, button, [role="button"], [role="link"]')) spurErrors.push("control in the Spur");
  });
  var levels = sbControlLevels(view), types = sbViewTypeCount(view);
  var n = { viewType: types.viewType, viewTypeErrors: types.viewTypeErrors, framePrimary: types.framePrimary, outlinedAreas: levels.outlinedAreas, headerThemeButtons: levels.headerThemeButtons, spurs: spurs.length, spurErrors: spurErrors, primary: 0, place: 0, status: 0, signs: view.querySelectorAll(".sb-sign-tile").length, unknown: {}, textOnColour: 0 };
  view.querySelectorAll("*").forEach(function (e) {
    if (e.closest(".sb-sign-tile, .sb-keymark") || e.closest("[data-sb-view]") !== view || !e.getClientRects().length) return;
    var cs = getComputedStyle(e);
    if (cs.visibility === "hidden") return;
    var paints = [];
    if (!clear(cs.backgroundColor)) paints.push(["fill", cs.backgroundColor]);
    ["Top", "Right", "Bottom", "Left"].forEach(function (side) {
      if (parseFloat(cs["border" + side + "Width"]) > 0 && cs["border" + side + "Style"] !== "none") paints.push(["line", cs["border" + side + "Color"]]);
    });
    if (ownText(e)) paints.push(["text", cs.color]);
    // a waiting main action is pale by rule: it still is the view's one action
    if (e.matches(".sb-primary-action[data-sb-waiting], .sb-primary-action:disabled, .sb-primary-action[aria-disabled='true']")) n.primary++;
    if (SHAPES.test(e.tagName)) {
      if (!clear(cs.fill)) paints.push(["shape", cs.fill]);
      if (!clear(cs.stroke) && parseFloat(cs.strokeWidth) > 0) paints.push(["shape", cs.stroke]);
    }
    if (/^use$/i.test(e.tagName)) paints.push(["shape", cs.color]);   // sprite icons paint in currentColor inside <use>
    paints.forEach(function (p) {
      if (clear(p[1])) return;
      var group = map[p[1]];
      if (!group && local[p[1]] && local[p[1]].some(function (sel) { return e.closest(sel); })) return;
      if (kind[p[1]] && p[0] !== "text" && e.closest(".sb-feedback__kind-icon")) return;
      if (!group && person[p[1]] && p[0] === "line" && e.closest(".sb-avatar[data-sb-person], .sb-person[data-sb-person]")) return;
      if (!group && p[0] === "fill" && stateFill(e, p[1])) return;
      if (p[0] !== "fill" && (group === "place" || group === "primary") && e.closest(".sb-icon-tile")) return;   // its ink is link, which marks no place there
      if (!group || group === "unused") { n.unknown[p[1]] = 1; return; }
      if (group === "primary" && p[0] === "fill") n.primary++;
      else if (group === "place" || group === "primary") n.place++;
      else if (group === "status") n.status++;
    });
    if (ownText(e)) {                                         // the nearest painted ground behind this text
      var a = e;
      while (a && a !== view.parentElement && clear(getComputedStyle(a).backgroundColor)) a = a.parentElement;
      var bgc = a && a !== view.parentElement ? getComputedStyle(a).backgroundColor : null;
      var g = bgc ? map[bgc] || (stateFill(a, bgc) ? "neutral" : undefined) : "neutral";
      var own = !g && local[bgc] && local[bgc].some(function (sel) { return a.closest(sel); });   // a category, a mark
      if (g !== "neutral" && g !== "primary" && !own && bgc !== placeFill) n.textOnColour++;   // the current place carries its word
    }
  });
  var expected = view.hasAttribute("data-sb-primary-expected") ? +view.getAttribute("data-sb-primary-expected") : 1;
  if (!view.getClientRects().length) expected = 0;
  var frame = view.closest('.sb-app-frame');
  if (frame && view.matches('.sb-app-frame__pane--start')) {
    var end = frame.querySelector('.sb-app-frame__pane--end');
    if (end && Array.from(end.querySelectorAll('.sb-primary-action')).some(function (e) { return e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; })) expected = 0;
  }
  n.expected = expected;
  var unknown = Object.keys(n.unknown);
  n.pass = types.viewTypeErrors.length === 0 && (types.framePrimary === null || types.framePrimary <= 1) && n.primary === expected && unknown.length === 0 && n.textOnColour === 0 && spurErrors.length === 0 && !levels.headerThemeButtons && !levels.outlinedAreas.some(function (a) { return a.outlined > 1; });
  n.line = "Farbprüfung: Hauptaktion " + n.primary + " · Ort " + n.place + " · Status " + n.status + " · App-Zeichen " +
    n.signs + " · Spur " + spurs.length + (spurErrors.length ? " · Spur-Fehler " + spurErrors.length : "") + " · Farben ohne Rolle " + unknown.length + " · Text auf Farbfläche " + n.textOnColour + " · " +
    (n.pass ? "bestanden" : "nicht bestanden");
  n.unknown = unknown;
  return n;
}

(function () {
  function run() {
    document.querySelectorAll("[data-sb-view]").forEach(function (view) {
      var out = document.querySelector('[data-sb-colour-count="' + view.getAttribute("data-sb-view") + '"]');
      if (out) out.textContent = sbColourCount(view).line;
    });
  }
  // After a mode change the colour transitions (--sb-motion-duration-short) are still running: count once they end,
  // otherwise a half-way colour reads as a colour without a role.
  function runSettled() {
    requestAnimationFrame(function () {
      var running = document.getAnimations ? document.getAnimations().map(function (a) { return a.finished.catch(function () {}); }) : [];
      Promise.race([Promise.all(running), new Promise(function (r) { setTimeout(r, 1000); })]).then(run);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  document.addEventListener("sb-theme-change", runSettled);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", runSettled);
})();
