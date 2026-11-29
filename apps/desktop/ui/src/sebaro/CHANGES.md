# Changes for products (sebaro)

What changed for a product with each release of the sebaro design system, and what to do after an update. Written by
hand for someone who builds a product; the newest release stands first. Every profile copy carries this file, a
release publishes it beside the copies, and `checks/update-copy.mjs` prints the sections between the release a copy
had and the one it fetched. The headings are the release tags.

## v3.4.0

A minor release with new functions (`sbWidgetSmall(…, options)`, `sbWidgetMedium(…, options)`), fixes found by a
device test after v3.3.0 was published, a fine polish of the look (tags, menus, hover grounds) and a thinner foot
under the app sign; none of it is in v3.3.0. No renamed or removed token, class or signature; every product runs its
kit once, as after every update, and takes the new icons where a store or a desktop build keeps them; the Android
blocks name what an app takes from the starter.

**Every product**

- The lime foot of the app sign is thinner: its band is 13.5 of the tile's 72 units instead of 18.5 (9 px
  instead of 12 at 48 px), the ink line above it is 2 px at 48 px and 1 px at 16 px, both on the pixel grid; the
  symbol keeps its size and moves down with the line. Every output of the kit with the tile changes: `sign/tile.svg`
  and `tile-small.svg`, `web/icon.svg` and the favicons, Android's launcher layers (`ic_launcher_*`) and in-app tiles
  (`sb_sign_<id>`, `sb_sign_<id>_small`), the raster files and the Play feature graphic (band 120 px and line 18 px
  instead of 150 and 15 px; the row of sign and name moves down and has 27 px less room for the name).
  `product/tiles.json` stays the same. The kit is 1.5.0; it refuses a tile radius above 13/72 (about 0.18) now,
  where the line would stand out of the bottom corners (sebaro's radius is 1/6).
- Tags and the marker „Beispieldaten“ stand in the 1 px hairline (`border`) instead of the control edge
  (`border-strong`): a tag is never clickable, so it no longer looks like a button. Web `sb-tag`, `sb-demo-marker`;
  Android `SbTag`, `SbDemoMarker`.
- Menus: the rows stand 4 px inside the frame and their hover and pressed grounds are rounded, 8 px inside the 12 px
  frame; in Compose the focus ring of a row is rounded with them. Words, icons and group heads keep their 16 px from
  the frame (12 px in the 32 px rows of a window); a separator stops 4 px short of the frame. Web `sb-menu` (React
  `Menu.tsx` with it), Android `SbMenu`. `sbFocusRingInset(interactionSource, cornerRadius = 0.dp)` takes an optional
  radius; without it the ring stays square.

**Every web product, web app and desktop app**

- Every hover and pressed ground fades in over 120 ms (`motion.duration.short`, Blueprint BEW-03), as actions, icon
  buttons and window rows already did: segments, chips (their frame), list rows, cards with a link, the side
  navigation, menu rows, sortable table heads, the copy key of a code block, calendar days, timeline items, the play
  key of a video, the overlaid table of contents and the close cross of a document tab. Reduced motion, from the
  system or the app, collapses it to 1 ms through the tokens. Compose keeps its immediate press grounds.

**Every Android app with the widget pack** (found by a device test, Pixel 5, Android 14, 2026-11-28, like the two blocks below)

- `sbWidgetSmall` and `sbWidgetMedium` shrink a number that does not fit its cell even without its unit, down to
  14 dp (the caption size, the smallest text of a widget, MOB-11). Before, the number stayed at 32 dp and the
  launcher cut it: „−860,47“ showed as „−860,4“ in a 2 × 1 cell about 130 dp wide. The fit counts a figure, the minus,
  a separator or a currency sign as 0.61 em and any other character as 1.01 em, never less than drawn (dark styles
  included), so the unit may go a little earlier than before.
- After the update: nothing has to change. An app that shortened its number only to fit (whole units) may show it in
  full again. A number wider than its widget at 14 dp is still cut: in the smallest 2 × 1 cell (110 dp) that is more
  than 11 characters, so an app with longer numbers shortens them itself (whole units, „1,2“ with „Mio. €“ as the
  unit). Its widget test should draw the longest number the app shows, at 2 × 1.
- New: `sbWidgetSmall(…, options)` and `sbWidgetMedium(…, options)` take `AppWidgetManager.getAppWidgetOptions(id)`
  whole and make one view per size. From Android 12 the launcher lists its cell's sizes (`OPTION_APPWIDGET_SIZES`)
  and draws the view made for the one it shows (`RemoteViews(Map<SizeF, RemoteViews>)`); before, the view upright is
  made for `MIN_WIDTH` × `MAX_HEIGHT` and the one sideways for `MAX_WIDTH` × `MIN_HEIGHT`. Found by a device test
  (Pixel 5, Android 14, 2026-11-28): `SbWidget.kt` said to pass `OPTION_APPWIDGET_MIN_WIDTH` and
  `OPTION_APPWIDGET_MIN_HEIGHT`, but the lower height is the one sideways, so a 4 × 2 widget dropped its rows also
  upright, where the cell (about 276 × 218 dp) has room for them. Large text still drops the rows in every size.
- After the update: in the provider, pass `options = manager.getAppWidgetOptions(id)` instead of `widthDp` and
  `heightDp`, and redraw in `onAppWidgetOptionsChanged`. The variant with `widthDp` and `heightDp` stays for one
  known size (a preview, a test). A widget test draws the views upright and sideways.

**Every Android app with the starter's automatic backup (`:core:backup`)**

- The periodic run waits one interval before its first run (`periodicRequest`, `setInitialDelay`). Turning the
  backup on starts the run on demand at once, and the periodic work without a delay ran beside it in the same second:
  the folder got `backup-….bin` and `backup-… (1).bin`, and the keeping of the newest seven never counted the second.
- `BackupRunner` asks the folder only for a name it does not hold yet (`BackupNames.free`: the next free second), so
  two runs in one second no longer make the provider write „… (1)“. The three unique works (periodic, after a
  change, on demand) may still start together; the runner's lock runs them one after another.
- After the update, in an app that took `:core:backup` from v3.2.0: take `WorkAutoBackup.kt`, `BackupRunner.kt` and
  `BackupNames.kt` from the starter, and its tests `PeriodicRequestTest` and
  `twoRunsInOneSecondWriteTwoNamesTheKeepingCounts` (in `BackupRunnerTest`, whose `FakeFolder` now adds „ (1)“ to a
  name it holds, as providers do). A „backup-… (1).bin“ already in a person's folder stays: the keeping deletes only
  exact names.

**Every Android app with fields in a scrolling screen**

- Nothing new in the copy: the device test found the fault of v3.2.0's note on `sbFormScroll` again in two apps that
  had not applied it yet, in their forms and also on screens the starter does not have (an export screen, a frame
  shared by several forms). Look at every screen with a text or password field again: `.verticalScroll(…)` before `.padding(padding)` hides a
  focused field low in the screen behind the action bar and the keyboard.
- New in the starter: `assertFocusedFieldAboveAction(action) { pane }` in `:core:testing` (`FormFocus.kt`), used by
  `FormFocusTest` (the entry form) and `RestoreFocusTest` (restore). A short window stands in for the keyboard; the
  last field gets the focus and must end above the primary action. After the update: one such test per screen with
  fields.

**What to do**

- Run the kit once: `python3 <copy>/product/product_kit.py build sebaro.product.json --copy <copy> --out <folder>
  --render` (without `--render` where the product keeps no raster file), then `check`, and commit the folder. Until
  then `check` names the folder stale.
- An Android app uploads the new `android/play-store-512.png` and `android/play-feature-1024x500.png` to Google Play
  with its next release.
- A desktop app writes its icons anew: `cargo tauri icon <folder>/desktop/icon-1024.png -o
  apps/desktop/src-tauri/icons`, and commits the five files `tauri.conf.json` names.
- A website or web app with share images renders them anew (`node <copy>/product/render.mjs share …`); the tile in
  them has the new foot.
- Look once, in light and dark, at a screen with tags and an open menu. A screenshot test of a menu, a tag or a
  tile gets new pixels.

## v3.3.0

**Every Android app**

- **New failure of a release:** `sebaroReleasePruefung` checks that the app shows the legal part of „Über“ (Blueprint
  TEC-09). Some source of the app reads the licence list `licenses/index.tsv`, and one package (the one of „Über“) uses
  strings whose German text is a title with „Datenschutz“, „Impressum“ and „Lizenzen“. A build with
  `-Psebaro.release=true` fails and names what is missing; every other release build, so also `ci`, only warns. An app
  without the licence view or without the two texts adds them before its next release (the starter's
  `feature/settings/…/about` and `…/licenses`). An app that keeps its own licence list by decision names its file in
  `gradle.properties`, `sebaro.eigeneLizenzliste=<path from the root folder>`; the file must exist and the titles still
  hold. The check reads the sources: it does not see whether a person can reach „Über“.
- Fixed: `ktlintCheck` stopped now and then with a `NoSuchFileException` below `build/`. For its patterns ktlint walked
  the whole module folder, `build/` too, while other tasks deleted files there; it now gets the module's files one by
  one. Findings and baselines stay as they were; an app does nothing.
- The licence view of the starter gives a licence the POM does not name a title: „Eigene Lizenz“ where the app ships
  its text (SQLCipher), else „Lizenz nicht angegeben“ as before; its text had an empty title. `index.tsv` still has an
  empty field there. An app with such a library takes `LicenseGroup.name()` of `LicensesScreen.kt` and the string
  `licenses_own` (both languages).
- The licence list gives Protocol Buffers inside DataStore („Preferences External Protobuf“) its licence text with the
  copyright line of Google instead of the standard BSD text, which names „the authors of the software listed“. The
  text is the one in the artifact, the line the one in the sources of `protobuf-javalite`, whose classes it repackages.
  An app does nothing; its own `licenses/androidx.datastore.datastore-preferences-external-protobuf.txt` still wins.
  Every other library under MIT, BSD or ISC still gets the standard text, and the build names it.

**Every website made from the starter `website-astro`**

- `src/layouts/Base.astro` gives every stylesheet's address a hash of its content (`/css/site.css?v=…`, the
  function `v()`). Hosts let browsers keep CSS for hours (Cloudflare Pages: 4 hours); without the hash a visitor
  got a new page with the old stylesheet, and a page with new classes showed broken. `scripts/check-build.mjs`
  measures the file without its `?v=` and fails on a stylesheet without one.
- After the update: the copy does not carry the starter, so a site made from an earlier starter takes these lines by
  hand: `v()` from the starter's `Base.astro` with the `href` of each `<link rel="stylesheet">` wrapped in it, and
  the stylesheet branch of the starter's `scripts/check-build.mjs`.

**Every browser extension made from the starter `browser-extension`**

- The starter's tests run axe in legacy mode (`new AxeBuilder({ page })….setLegacyMode(true)` in
  `tests/sebaro-checks.ts` and `tests/rules.spec.ts`). Axe's default opens one more blank page to join its results;
  in the persistent profile with the extension that page hung now and then on a busy CI runner, and every test after
  it timed out. An extension made from an earlier starter adds `.setLegacyMode(true)` in the same two places.

## v3.2.0

A minor release: new parts (`SbSlider`, `Range.tsx`, the filter „Verbessert“, the backup of the Android starter),
no renamed or removed token, class or signature. One thing can stop a build all the same: an exhaustive `when` over
`SbPhotoFilter` needs a branch for `Enhanced` (under *Every Android app with the camera pack*).

**Every Android app with the camera pack** (D167)

- The filter choice has a fourth filter, „Verbessert“ / „Enhanced“ (`SbPhotoFilter.Enhanced`, word
  `sbMessages().filterEnhanced`), shown only where the app passes it: `SbFilterChoice(…, filters =
  SbPhotoFilter.WithEnhanced)` (Original, Verbessert, Graustufen, Schwarzweiß). The default of `filters` is now
  `SbPhotoFilter.Basic`, the three filters as before, so an app that passes none sees no change. The computation stays
  the app's: white paper, shadows and fall-off evened out, the colours of stamps and highlighter kept.
- `SbPhotoFilter.entries` holds four values now: an app that passes `entries` gets the fourth chip, and an exhaustive
  `when` over `SbPhotoFilter` needs a branch for `Enhanced` (the compiler names it). Pass `SbPhotoFilter.Basic` to
  keep three.

**Every product with a slider** (D167)

- Android: `SbSlider(label, value, onValueChange, valueText, valueRange = …, step = …)`, Blueprint parts/range.
  Label and value as text above Material's slider, a 4 dp rail with square ends, 48 dp high, the focus ring on the
  thumb; one TalkBack node with the name and `valueText` as its state, a swipe or an arrow key moves one step. Use it
  instead of a bare `Slider` with `SbControlColors.slider()`, which stays for two thumbs (`RangeSlider`).
- React (profiles `webapp`, `desktop`): `Range.tsx`, the same for `sb-range`.
- Web: `sb-range` has a disabled state (rail, fill and thumb in `border`) and forced colours (rail `CanvasText`,
  chosen part `Highlight`). With the pack `controls`, `data-sb-value="{}&nbsp;Gläser"` on a handle keeps its
  `aria-valuetext` and, with one handle, the `.sb-range__value` in step.

**Every product**

- `checks/update-copy.mjs` is 2.1.0: `--check` also exits 1 when the copy names the newest release but its archive's
  sha256 is not the release's, which happens to a copy written from a candidate before the release. An update
  without `--force` then rewrites it from the release.

**Every Android app that stores the person's content**

- New in the Android starter: the automatic backup (Blueprint TEC-15, parts/backup). The module `:core:backup`
  writes the app's backup file, encrypted, into a folder the person chose with the system's folder choice (no
  storage permission, no INTERNET): daily or weekly with WorkManager, a few minutes after a change, and on „Jetzt
  sichern“. The key comes once from the person's backup password (PBKDF2-HMAC-SHA256, 600,000 iterations, a salt
  per series) and is kept sealed by the Android Keystore in `noBackupFilesDir`, never the password; a file opens on
  a new phone with the password alone. Neutral names, the newest seven files kept, a calm hint when the folder is
  lost, the key is gone or no run succeeded for twice the interval. The app implements `BackupSource` (its own
  format sealed with the `BackupKey`, or `BackupEnvelope`), calls `BackupTrigger.dataChanged()` after writes and
  offers „Aus Sicherung wiederherstellen“ beside the primary action of its empty core view. Settings: the row
  „Automatische Sicherung“ and its screen. How to add it to an existing app: `templates/android-compose/BACKUP.md`.
- With it WorkManager joins the starter's base: `release-permissions.txt` lists its four permissions
  (`WAKE_LOCK`, `ACCESS_NETWORK_STATE`, `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE`), the application gives
  WorkManager Hilt's worker factory, the manifest removes WorkManager's own start.
- Only an app with the person's content keeps it (Blueprint TEC-15, decided): what the person creates or records
  over time and could not recreate in a few minutes after a loss. A tool that keeps only settings or presets (a dice
  set, a mix, an interval plan) removes `:core:backup`, WorkManager, Hilt's worker factory, the four permissions,
  the settings row and the restore action: `templates/android-compose/BACKUP.md`, section *Leaving it out*. Its
  `release-permissions.txt` then lists no permission, and `sh gradle/verification-metadata.sh` has to run.

**Every Android app with fields in a scrolling screen**

- New in the copy: `Modifier.sbFormScroll(padding, state)` beside `SbScreen`. It scrolls a screen's content with
  SbScreen's padding, but lets the scroll area end above the bottom block, which stands over the open keyboard. With
  the padding inside the scroll (`.verticalScroll(state).padding(padding)`, as the starter had it) the area reached
  under the block and the keyboard, and a field low in a form stayed hidden behind them while one typed (found on a
  Pixel 5). The starter's form, backup and restore screens use it.
- After the update: in every screen with a text or password field, replace `.verticalScroll(rememberScrollState())`
  followed by `.padding(padding)` with `.sbFormScroll(padding, rememberScrollState())`. Screens without fields may
  stay as they are. An app that built its own helper for this drops it.

## v3.1.5

**Every product with feedback**

- Every error page offers „Rückmeldung geben“ with the error filled in (Blueprint NAV-12): a link or button with
  `data-sb-feedback-open` and `data-sb-feedback-text="<sentence>"`. The starters do it in their error views (web app
  and desktop) and on the website's not-found page. Where the shell failed and its panel is missing, a web link leads
  to the service's form; the desktop starter keeps its panel in the root fallback.

**A new browser extension**

- New starter `browser-extension` (Chrome and Firefox, Manifest V3; Blueprint `design/platforms/extension.md`, rules
  ERW-01 to ERW-03): `sebaro-template-browser-extension.tar.gz`. It carries the web app copy (profile `webapp`, packs
  `window`, `menu`, `feedback`) in `src/sebaro/`, and its error view offers „Rückmeldung geben“ as above.
- `tools/template.py prepare <kind> --out DIR` writes a starter with its copy from this repository, without a release.

## v3.1.4

**Every product with feedback on the web**

- `sb-feedback.js` works under a strict Content-Security-Policy (`style-src 'self'`): it builds its picture in a
  document of its own, sets styles only through the CSSOM and leaves the page's CSP meta out of the picture, which
  had blocked its styles there. The page's CSP needs `img-src 'self' data:` (the picture) and the service in
  `connect-src`. It also finds the picture template where a framework renders a `<template>`'s markup as its
  children (React).
- The panel (from 40em) lies on the layer `--sb-layer-overlay`, above the bottom action zone and menus: before, a
  bottom action zone covered the panel's lower part and took the clicks on „Senden“.
- The web app starter has „Rückmeldung geben“ in its „Mehr“ menu, and what a person wrote carries `data-sb-private`.
- The desktop starter has „Rückmeldung geben …“ as the first block of its menu „Hilfe“ (pack `feedback`). Its CSP
  allows the picture (`img-src data:`) and the service in `connect-src`. On macOS the window is WebKit, which may refuse
  to read the drawn picture: then there is no picture, and „Bild hinzufügen“ stays.
- The website starter has „Rückmeldung geben“ in its footer (`src/components/Feedback.astro`, pack `feedback`): with
  the script the panel opens; without it the link leads to the service's own form. `CSP` in `src/site.ts` allows the
  picture and the service, and `scripts/check-build.mjs` knows `sb-feedback.js`.

**A web app or a desktop app in React that takes feedback**

- New in the pack `feedback`: `react/Feedback.tsx`, the markup of the panel or sheet and of the picture editor with
  the app's words (`FeedbackWords`), and `openFeedback(id, opener)` for the menu item „Rückmeldung geben“. The
  behaviour stays `sb-feedback.js`: load it once at the end of the body.

**An Android app that takes feedback**

- The Android starter has „Rückmeldung geben“ in its settings, before „Über“ (it has no „Mehr“ menu). It has no
  INTERNET, so the row opens the service's form in the browser, with what goes along and without a picture.
- New pack `feedback` (Blueprint parts/feedback, NAV-12, EIN-07, TEC-14): `SbFeedback`, a sheet in two steps (the
  kind with its icon in its circle, optional; then the text, required). Take the picture with
  `rememberSbFeedbackCapture()` (or `sbCaptureWindow(view)`) before the sheet opens; every `Modifier.sbPrivate()` is
  black in it, and a FLAG_SECURE window gives none. A picture goes along only after a look in the editor, as a new
  PNG. `SbFeedback` hands the report to `onSend`: an app with INTERNET sends it with `SbFeedbackClient(endpoint,
  product).send(report)`; an app without INTERNET opens the service's form in the browser instead
  (`sbOpenFeedbackForm(context, sbFeedbackFormUri(endpoint, product, rememberSbFeedbackContext(view, version)))`),
  without a picture and without the sheet. `SbShakeToFeedback(enabled, onShake)` only behind the person's own switch,
  off by default.
- Mark everything private with `Modifier.sbPrivate()` before you offer a picture: names, what a person wrote,
  anything from TEC-12. An app with sensitive data passes no picture.
- `checks/lint-android.sh` (A5) allows the subtle fills of the kind circles in `SbFeedback.kt` only (FAR-02).

## v3.1.3

**A web app, a desktop app or a website that takes feedback**

- New pack `feedback` (Blueprint parts/feedback, NAV-12, EIN-07): `dialog.sb-feedback` with `sb-feedback.js`. From
  640 px a panel at the bottom end, below a sheet in two steps; the kinds „Fehler“, „Wunsch“, „Frage“ with the new
  icons `bug` and `lightbulb` (and `help`) in their circles; only the text is required. The script takes a picture of
  the view as it was when the form opened; every element with `data-sb-private` is black in it. A picture goes along
  only after the person has looked at it in the editor (`dialog.sb-feedback-editor`), always as a new PNG without
  metadata. Sending goes to the feedback service: `data-sb-feedback-product`, `data-sb-feedback-endpoint`, optional
  `data-sb-feedback-version` and `-commit`; `data-sb-feedback-pictures="off"` for a product with sensitive data. The
  markup to copy is the specimen „Rückmeldung“ on the components page.
- Mark everything private before you offer feedback: names, contents a person wrote, anything from TEC-12. The
  picture shows only what the view shows, and what is not marked is public once it is sent.
- The entry „Rückmeldung geben“ (`[data-sb-feedback-open="<id>"]`) stands in the „Mehr“ menu of every view, in the
  second last block before „Hilfe“; on a website in the footer. The service accepts a product only once it knows the
  product's origin and repository.
- The kind circles are FAR-02's second exception: `checks/lint-web.sh` (L2) and `checks/sb-colour-count.js` allow the
  subtle fills behind `.sb-feedback__kind-icon`, never behind text.

**An Android app**

- `gradle/verification-metadata.sh` no longer sets longer waits between tries or two workers. The v3.1.2 notes said
  it waits longer after an HTTP 429; on a real 429 it failed after under two minutes all the same, so the waits did
  not take effect. What helped stays: a failed run is completed from the dependency cache, and the head comment says
  what to check then. An app that took the script of v3.1.2 takes this one; the checksums do not change.
- Blueprint TEC-14: as few permissions as possible, INTERNET only where the app's purpose gains from it. Such an app
  names INTERNET in `release-permissions.txt` (the checks of `ci.yml` and `release.yml` are unchanged) and states
  in its facts where it connects to. The starter's plan says so instead of „The network is the owner's decision“.
- The starter's Gradle wrapper names the SHA-256 of its distribution (`distributionSha256Sum` in
  `gradle/wrapper/gradle-wrapper.properties`, the value of services.gradle.org for gradle-9.9.2-bin.zip): the wrapper
  refuses a downloaded distribution with another checksum. An app on Gradle 9.9.2 adds the same line; on another
  version it takes the value from `https://services.gradle.org/distributions/gradle-<version>-bin.zip.sha256`.

## v3.1.2

**Every product**

- The dark theme has a lighter ground (feedback that it read too dark). Cool: `bg` `#13161C` → `#1B1E24`, `surface`
  `#1B1E24` → `#1E2126`, `surface-sunken` `#090C11` → `#101419`, `border` `#32353C` → `#3B3E45`, `border-strong`
  `#707379` → `#76797F` (it keeps its 3.81:1 to `bg`). Warm: `bg` `#1B140F` → `#241C16`, `surface` → `#261F19`,
  `surface-sunken` → `#18130E`, `border` → `#443C36`, `border-strong` → `#80776F`. `surface-raised`, `hover-fill`,
  `pressed-fill` and every foreground colour stay. A product that names the dark ground anywhere besides the tokens
  (a `theme-color` meta tag, a manifest's `background_color`, a splash screen, a window colour before the first
  paint) takes the new value.
- The placeholder tile Graphit is `#594B46` instead of `#514946`, so it stays visible on the lighter ground. Only a
  product that still shows the starter's tile is affected; its product files are written anew.

**A product with a board**

- The cards of a board column stand 12 px apart instead of 8 px (`.sb-board__cards` on the web, `SbBoard` in
  Compose): 8 px stood too close for cards with votes. The drop line and the padding of `.sb-board__cards--scroll`
  follow the new gap. A product that set its own gap on `.sb-board__cards` removes it: with a gap of its own the drop
  line no longer sits in the middle between two cards.
- New: a stack takes one vote as a whole (Blueprint, parts/collaboration). On a board it is
  `li.sb-board__stack` in `.sb-board__cards`: a frame without fill with `.sb-board__stack-name` (name and
  `.sb-board__count`), its cards in a `ul.sb-board__cards` of its own, and its one `.sb-vote` as the last child. On
  the free canvas the `.sb-vote` is the last child of `.sb-canvas__group`. The cards of a stack carry no `.sb-vote`;
  `sb-board.js` then counts the stack's vote once against the budget. A product that drew its own stack frame (with
  its vote under the cards) takes these classes.

**A product in which several people work together**

- New: person tones (Blueprint FAR-16). Twelve tones, one value for light, dark, cool and warm, each at least 3:1 on
  every ground: `--sb-person-1` to `-12` (Tailwind `person-1`…, Compose `SebaroTheme.persons`, `tokens.json`
  `persons[]`). The app gives each person one fixed tone, in this order, and starts again after the last.
- The avatar takes it as a 2 px ring: `.sb-avatar[data-sb-person="3"]`, `SbAvatar(tone = 3)`. Where no avatar fits,
  `.sb-person[data-sb-person="3"]` around the name puts a small ring before it (a card's grey line, a vote, a
  `.sb-pointer__name`), in Compose `SbPerson(name, tone = 3)`. Without a tone nothing changes: the avatar keeps its
  1 px ring, and an anonymous card has none.
- A person tone is never a fill, a text colour or the only cue; the name always stands there. Under normal vision the
  tones are told apart from each other and from cobalt, lime and the status colours; with a colour vision deficiency
  some pairs look alike (the first six do not), and some tones come near a category.
- `sb-colour-count.js` knows the tones: a line in an `.sb-avatar` or `.sb-person` with `data-sb-person` has a role, the
  same colour as a fill or as text still counts as a colour without a role.
- A product with a person palette of its own stores the number (1 to 12) instead of a colour, maps its old values to a
  number and drops its palette and its inline ring styles.

**An Android app**

- `release.yml` no longer fetches every dependency from Maven Central on each run (repeated releases ran into its
  rate limit, HTTP 429). It starts from a clone of the runner's dependency cache (`caches/modules-2` of
  `~/.gradle`, which `ci.yml` fills), but only when the app has `gradle/verification-metadata.xml`, and builds with
  `--dependency-verification=strict`: Gradle checks every jar, aar, pom and module file against its SHA-256 there,
  so a file that a `ci.yml` run (same user, foreign code such as Dependabot pull requests) slipped into the cache
  fails the release. The rest of `~/.gradle` (transforms, compiled scripts, init scripts, Gradle distributions)
  stays out as before. The reasons stand in the head comment of the starter's `release.yml`.
- New in the starter: `gradle/verification-metadata.xml` and `gradle/verification-metadata.sh`, which writes it anew
  with the tasks of `ci.yml` and `release.yml`. An app takes the changed `release.yml` and the script, runs
  `sh gradle/verification-metadata.sh` on its own machine (never on the runner), reads the diff and commits both.
  From then on `ci.yml` refuses a dependency without its checksum: after a Dependabot pull request or a copy update
  (which can raise the plugin versions of `sebaro/build-logic`), run the script on that branch and push the file;
  Dependabot does not write it. When Maven Central answers with HTTP 429 (too many requests), the script waits
  longer between tries and, if a run still fails, completes the file from the dependency cache; its head comment
  says what to check then.
- The copy asks for Compose BOM 2026.11.01 or newer (material3 1.5, `compileSdk` 37.1); with an older BOM it no longer
  compiles. The app's versions are those of the v3.1.1 notes; take them before the copy.
- Four deprecated Compose interfaces are gone from the parts: the sheets use `rememberBottomSheetState`, the text
  fields the state-based `BasicTextField` and `BasicSecureTextField`, the checkbox colours the constructor with
  `disabledCheckmarkColor`. No public signature changed: `SbTextField`, `SbPasswordField` and `SbSearchField` keep
  `value` and `onValueChange`; an edit is reported at once, as before, and a caller that filters or refuses it still
  decides. A field without an IME action of its own runs `onDone` for any action the keyboard sends.
  A password field hides every character at once, as before, and is now marked as a password for autofill.
- An app's own `rememberModalBottomSheetState(skipPartiallyExpanded = true)` still works and warns; its successor is
  `rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded))`.

## v3.1.1

**Every product**

- TEC-13, screenshots: a product must offer a switch in its settings that allows screenshots wherever it blocks
  them in a sensitive view (Android FLAG_SECURE, the desktop window's content protection on Windows and macOS). The
  product sets the default and writes down why. With screenshots allowed, no view stays locked, not even the one with
  the recovery code: a screenshot can be the person's way to keep it. A web page cannot block screenshots and Linux
  has no content protection, so a web app and a desktop app on Linux have no switch. A product with the protection
  fixed in code adds the switch.

**An Android app**

- A screen that shows sensitive content offers FLAG_SECURE at least as a setting, and the switch in the settings
  clears it in every view (`window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)`).
- The starter compiles against API 37.1 (`compileSdk` 37 with `compileSdkMinor = "1"` in the version catalog, set
  in each module with `compileSdk { version = release(…) { minorApiLevel = … } }`): Compose from BOM 2026.11 on asks
  for it. The target stays API 36. A build machine needs the platform `platforms;android-37.1`. An app follows when
  it takes such a Compose version.
- The starter's versions: AGP 9.5.2, Kotlin 2.4.21, KSP 2.3.14, Compose BOM 2026.11.01, Robolectric 4.18.1,
  Roborazzi 1.79.0, Gradle 9.9.2; the build setup takes Gradle Play Publisher 4.1.2. Robolectric and its framework
  jar (`robolectricAndroidAll`, now `16-robolectric-13921718-2-i7` for Android 16) are a pair: each Robolectric
  version expects one exact jar per SDK level, so the two change together by hand. An app's own
  `.github/dependabot.yml` ignores `org.robolectric:android-all-instrumented` in its `gradle` entry, as the
  starter's does now.

**A desktop app**

- Content protection of the window (`setContentProtected` of `@tauri-apps/api/window`) only with the switch in the
  settings, as on Android.

## v3.1.0

**Every product**

- The Blueprint's new rules TEC-12 and TEC-13: give every stored field a class (sensitive, normal, technical).
  Sensitive data (health with cycle, pregnancy and symptoms, sex life, religion, biometrics; credentials, tokens and
  pairing keys; precise location histories; anything they can be derived from, even one mode switch or a
  notification text) lies only encrypted with a hardware-backed key, in one encrypted data store, never in
  plaintext elsewhere (settings, files, logs, crash texts, notifications, widgets, file names), without cloud
  backup. Only the access lock's secrets (PIN hash, recovery code hash) may lie apart, hashed slowly with a salt and
  sealed by a key of their own, so the lock works while the database cannot be read. A backup is encrypted; a
  readable export only when the person chooses it, with a note on what it holds. A missing key or a broken file is
  an error state, never a silent deletion; a test proves that no plaintext is stored. A product that stores nothing
  sensitive says so in one sentence. Check what the product stores today and move a sensitive item that lies
  elsewhere into the encrypted store, with a migration that keeps the data.
- Each starter's plan has a section *Data and encryption*.
- Every starter brings `AGENTS.md` (with the section of the Blueprint's skill, its paths filled in), `CLAUDE.md` and
  `docs/ansichten.md`, the list of the views with type and primary action. A product that has none may copy them.

**An Android app**

- New in the copy: `PARTS.md` lists the parts of `designsystem/`, each public composable with its file and the opening
  of its comment; a pack's parts are in `PARTS.<pack>.md`. Generated from the code. Read it before a screen is built.
- `SbScreen` and `SbAppPane` have `actionField`: the field of the primary action („Artikel“ over „Artikel
  hinzufügen“). The frame draws it directly above the action, with the gutter around it; the content ends above it
  and a toast of `snackbarHost` stands above it instead of over it. An app that keeps such a field at the end of
  its content moves it there.
- `SbCheckRow` has the parameter `hairline`: the line above the row, as `SbListRow` draws it. It is for a list one
  checks off (the first row keeps none); the Blueprint's view type `list` now names that form: a row opens the
  detail or checks its item off. An app that drew the line itself may drop its own code.
- The lint rule A8 says what holds: a screen's root is `SbScreen` or a pane of `SbAppFrame` (`SbAppPane`). The
  script is unchanged.
- The starter's `ci.yml` and `release.yml` allow the permission INTERNET when `release-permissions.txt` names it as
  a line of its own; without the file or the line it stays forbidden. The workflows are the app's own: an app that
  needs the network, by the owner's decision, takes over the two steps.
- An empty list stands in the middle of its area's height, as the Blueprint's empty state asks; the starter's
  `ListScreen.kt` shows how (a scrolling column with `Arrangement.Center` instead of an item of the lazy list).
  Look at the app's own empty lists.
- The starter's plan: one list of local checks, without the release build (`ci` builds it); an app with fewer than
  three places shows no navigation and opens its second place from the top bar. `tools/rename.py` makes the README
  the product's and runs Gradle without a daemon.
- With a database: Room over SQLCipher (`net.zetetic:sqlcipher-android`), its passphrase sealed by an Android
  Keystore key; sensitive settings become rows of that database and leave DataStore and SharedPreferences. Without
  one: DataStore with a serializer that encrypts with AES-GCM under a Keystore key (Tink is not needed). Remove
  `androidx.security:security-crypto` (EncryptedSharedPreferences, EncryptedFile): all its APIs are deprecated since
  1.1.0-alpha07. A screen that shows sensitive content offers FLAG_SECURE at least as a setting.
- Device transfer (TEC-12, TEC-13): normal and technical data move to a new phone, sensitive data does not, and
  nothing goes to the cloud backup. Set `android:allowBackup="true"` (`false` does not reliably stop device transfer
  on Android 12+, so the rules decide). In `data_extraction_rules.xml`, `<cloud-backup>` excludes every domain with
  `path="."`; `<device-transfer>` excludes no normal data, only the encrypted store (the database with `-wal`, `-shm`,
  `-journal`), the sealed passphrase and the lock's files, each by name (a file in `no_backup/` is never transferred),
  so a new phone never starts with an unreadable store. With minSdk below 31,
  `android:fullBackupContent="@xml/backup_rules"` excludes every domain: on Android 11 and lower nothing leaves the
  device. The starter's `app/src/main/res/xml/` shows both files. An app whose rules exclude device transfer for
  everything opens it; its facts (`backup.android`) then say `allowBackup: true` and `deviceTransfer: possible`.

**A web app or a desktop app**

- `react/Menu.tsx` and `react/Tree.tsx` pass a type check with `exactOptionalPropertyTypes`; the parts are checked
  with it from now on. A product that kept `react/` out of its type check for that may take it back in. The public
  optional props are as they were: pass no key instead of an explicit `undefined`.

**A web app**

- Sensitive data leaves `localStorage` for IndexedDB, encrypted with a non-extractable WebCrypto key. That protects
  less than on a phone (TEC-13, note); more needs a secret outside the browser and the owner's decision.

**A desktop app**

- The core encrypts sensitive data with a key from the system's keychain. Do not start with Stronghold: a Tauri
  maintainer announced its removal in Tauri v3.

**A website**

- Stores no sensitive data.

## v3.0.2

**Every product that shows people**

- An avatar with the moderation shield keeps the room at its end only in a group of avatars (`.sb-avatars`,
  `SbAvatars`), where the next avatar starts after the shield. Alone, as at the start of a list row, it keeps none:
  the names of a list of people share one edge again (since v2.0.5 the moderated row stood 5 px further in). A
  picture test of such a list changes.

**An Android app**

- Fixed: the licence list read only one version of a parent POM. A library whose licence stands in an older version
  of a parent another library also uses (Guava's `failureaccess` and `listenablefuture` beside `guava`, as Media3
  brings them) failed the build with „nennt keine Lizenz“. An app that added `licenses/com.google.guava.*.txt` for
  that may delete the two files.

**Every product**

- The notes of v3.0.0 below: fetch the updater and the copy of the newest release, not of v3.0.0 (the commands name
  `<tag>`); the product's `AGENTS.md` takes the Blueprint's new section now; what the menu script closes on, which
  token the CI needs and what else changed in the record are said more exactly.

**A web app or a desktop app**

- `react/Dialog.tsx` and `react/Listbox.tsx` pass a type check with `noUncheckedIndexedAccess`. A product that kept
  `react/` out of its type check for that may take it back in.

## v3.0.1

Texts alone; no part, token or script changed.

**Every product**

- Nothing to do. The notes of v3.0.0 below say more exactly what a product does when it moves: the fetch command
  with its tag, the product kit, the workflows and Dependabot of an Android app, the licence view. They are what the
  first product that moved had to find out.
- The copy's README, *Product facts*, says where the contract and the checker are (it said „not in this copy yet“
  beside the pack that holds them).

**A new Android app**

- The starter's `.github/dependabot.yml` leaves the copy out (`exclude-paths: ["sebaro/**"]`).

## v3.0.0

Releases now come from the private repository `grundhofer/sebaro-foundry` and are read with a token. The release
number no longer follows the token contract, which stays 2.0: no token changed. Two Compose signatures did
(under *An Android app*).

**Every product**

- Do first: fetch the new updater. The one in a copy older than v3.0.0 reads the old public releases and never sees
  a release from v3.0.0 on (it may still offer v2.0.6; skip that).

  ```sh
  gh release download <tag> -R grundhofer/sebaro-foundry -p update-copy.mjs   # <tag>: the newest release
  node update-copy.mjs --out <your copy> --release <tag>
  ```

  Then delete the downloaded file: the copy holds it as `checks/update-copy.mjs` (updater 2.0.0).
- The updater needs a token that can read that repository: the first of `SEBARO_FOUNDRY_TOKEN`, `GH_TOKEN`,
  `GITHUB_TOKEN` and the output of `gh auth token`. On your machine `gh auth login` is enough. In CI, add the secret
  `SEBARO_FOUNDRY_TOKEN` (the family's read-only token for that repository; the owner has it) to the product's
  repository and pass it to the step that runs `checks/update-copy.mjs
  --check`: `env:` with `SEBARO_FOUNDRY_TOKEN: ${{ secrets.SEBARO_FOUNDRY_TOKEN }}`. Without a token the updater says
  what is missing and ends with exit 6.
- `--from` takes a folder with a release's files, no URL; the variable `SEBARO_COPIES` is gone.
- The product kit's files changed in their comments and texts alone: `product/product_kit.py check` says whether the
  product's folder is still current; run `build` only when it says so.
- Comments, the README and the contracts of the copy no longer cite the workshop's specification. No rule changed.
- The product's own `AGENTS.md`: replace the pasted sebaro section by the Blueprint's
  `skills/sebaro/AGENTS-snippet.md`. The old section points to `templates/` in the Blueprint, which is gone.
- The record `sebaro-export.json`: `gates` has five entries (no `compose`), and `release.from` names the new source.
  A tool that reads the record must not expect six gates. The entries of the lint script and the editor files carry
  no `transform` any more; the icon files carry a new source hash, no icon changed.
- A release also has each starter as one file, `sebaro-template-<kind>.tar.gz` (`android-compose`, `webapp-vite`,
  `website-astro`, `desktop-tauri`): the starter with its copy of this release. A new product starts from it:
  `gh release download -R grundhofer/sebaro-foundry -p 'sebaro-template-<kind>.tar.gz'`, unpack, then the kit's
  `build` for the product's files.

**A web app or a desktop app**

- The copy holds `react/`: the React form of the parts as TypeScript source (24 parts and 5 helpers with every pack), each file in
  the core or in the pack whose rules it needs; the README's section *React parts* lists them. They import `react`,
  `react-dom` and each other, and every word comes in as a prop. Where your `tsconfig.json` includes the copy, the
  type check reads them; keep the copy out of lint and formatter as before. Nothing to change unless you want to
  replace your own wrappers with them.

- `js/sb-menu.js` closes an open menu when anything in the window scrolls, except the menu itself: also a list
  beside it, and a board that still glides after a swipe.
- The first line of `fonts/fonts.css` changed (it names the hash of the font configuration, which no longer builds
  desktop TTFs); the rules are the same. The desktop copy's README no longer mentions static TTFs.
- `checks/sb-colour-count.js` fails a view of type `entry` that holds a product area.

**An Android app**

- The copy holds `build-logic/`: the build setup (the convention plugins `sebaro.android.*`, the licence list, the
  detekt rules in `build-logic/config/detekt/detekt.yml`; the README's section *The build setup*). A fix of the build
  setup now comes with the updater. Do once, after the update:
  1. In `settings.gradle.kts`, write `includeBuild("sebaro/build-logic")` where `includeBuild("build-logic")` stands.
  2. Delete the app's own `build-logic/` and `config/detekt/` (and `sebaro-build-export.json`, the record of the
     former build export, where the app has it). In `.github/dependabot.yml`, drop the directory `/build-logic`.
  3. Keep `.editorconfig` and the workflows under `.github/workflows/`: they are the app's own files now. Delete
     their first line „Aus sebaro-android-build exportiert … nie von Hand ändern“. In `sebaro-update.yml`, give the
     step that runs `update-copy.mjs --check` the token (`env:` as under *Every product*). Comments and the app's
     README that name `build-logic/README.md`, `export_build.py` or `sebaro-android-build` now mean
     `sebaro/build-logic/README.md` and the updater. For the rest, compare the files by hand with the starter of this
     release (`sebaro-template-android-compose.tar.gz`) once now, and later when a release's notes name them.
  4. In `.github/dependabot.yml`, add `exclude-paths: ["sebaro/**"]` to the `gradle` entry: the versions of the build
     setup come with the copy, and a pull request that edits the copy fails `verify-export.mjs --strict`.
  5. The licence list is written into the app's assets; an app shows it from „Über“ (the starter's view
     `feature/settings/…/licenses` is the example).

  Then build once (`./gradlew assembleDebug testDebugUnitTest lintDebug detekt ktlintCheck`). Gradle writes its own
  files of the build setup into `sebaro/build-logic/.gradle/` and `.kotlin/`, dot folders the copy's checks do not
  count: the app's `.gitignore` needs `.gradle/` and `.kotlin/`. Rules an app added to its own
  `config/detekt/detekt.yml` are no longer read: a finding it accepts goes into the module's `detekt-baseline.xml`.
  The plugins are the starter's. An app whose own `build-logic/` is older gets what they do since: `sebaro.android.app`
  writes the licence list of the app into its assets (`licenses/index.tsv` and the licence texts, from the
  dependencies' POMs), and `sebaro.android.library`, `.product` and `.rendertests` exist for an app with modules
  (`build-logic/README.md`).
- The Kotlin files carry no generated head any more (three or four comment lines fewer per file), and their
  comments no longer cite the specification. No signature changed besides the two below; four `require(…)` messages
  read differently.
- In the record, the rows of the 96 wrapper files stand in the order of their names.
- With the build setup of the copy, a release (`-Psebaro.release=true`) is refused while a string resource still
  holds the starter's sample address `example@example.org`, and every build writes a licence text for each
  dependency: Apache 2.0, MIT, BSD and ISC come with the plugins; for any other licence the build names the
  dependency until the app adds `licenses/<group>.<artifact>.txt`. The plugins' own tests are in the copy
  (`./gradlew :build-logic:test`).
- **Breaking:** `SbFlashSwitch` is gone. Use `SbFlashMenu(mode, onModeChange)`; for a camera with two ways,
  `SbFlashMenu(if (on) SbFlashMode.On else SbFlashMode.Off, { onChange(it == SbFlashMode.On) }, modifier, modes =
  listOf(SbFlashMode.On, SbFlashMode.Off))`.
- **Breaking:** `SbIntroStep` requires `spot`: each step of an introduction passes its own picture.
- Templates: `SbEntryTemplate` draws no product area and needs `SbViewTemplateData.spot`; the sample string
  `sb_tpl_entry_headline` is gone. `SbDetailTemplate` shows `words.danger` as a danger action at the end of the
  content.

## v2.0.6

The product kit's own arc code (D153 (4)). Nothing to change in a product.

**Every product**

- `product/sign_geometry.py` draws the arcs (`A` in path data) of your sign with sebaro's own code after the SVG 2
  arc notes instead of a port of fontTools' arc, whose source is under the LGPL. The points stay within 0.00005 of
  before; a sign built by `product_kit.py` may differ in the third decimal of a few path numbers, invisible at any
  size. LICENSE.md names only fontTools' path parser (MIT) as third-party code in that file now.

## v2.0.5

Open items of the workshop worked off: cleaner Kotlin, two Android parts and one web part with more
room, and the colour count reads a tile group. Nothing to change in a product unless it measures the parts below.

**An Android app**

- The generated Kotlin carries no unused imports any more (177 lines in 82 files; no code changed), so your linter
  warns less about the copy.
- `SbAvatar(moderation = true)` keeps the room its shield stands past the corner at its end, so in `SbAvatars` the
  4 dp gap starts after the shield; such an avatar is a third of 16 dp × text scale wider.
- `SbDangerAction` keeps 12 dp above and below its label inside the outline, as `SbSecondaryAction` does: at font
  scale 1 it stays 48 dp, a two-line label at large text grows by 24 dp.

**A web app, a website or a desktop app**

- A moderated avatar (`.sb-avatar` with `svg.sb-avatar__role`) keeps the same room at its end
  (`margin-inline-end`), so the shield no longer stands in the 4 px gap to the next avatar.
- `checks/sb-colour-count.js` counts a product area that names its tile group with `data-sb-tile="<group>"` like one
  with `data-sb-product="<id>"`; until now such an area was reported as `unknown product`.

**Every product**

- `sebaro-export.json`: the `$comment` of `cssSizes` says that the workshop's `--verify` compares the byte counts
  (`bytes`, `minifiedBytes`), not the gzip figures. Your own checks are unchanged.

## v2.0.4

A flatter action zone in a window (D152). Nothing else changed for a product.

**A desktop app**

- Changed: from 480 px of window width the counter line (`__counts`) and below it the state sentence or the message
  stand in one column beside the primary action, instead of the counter line taking a row over the whole width; the
  zone has 8 px above and below instead of 12. With a counter line it is 72 px high at 100 % (was 108), without one
  72 (was 80). The action stays 56 px. Nothing to change in the markup; if your app measures the zone or reserves
  its height, take the new height.

## v2.0.3

The web twin of the icon toggle. Nothing else changed for a product.

**A web app, a website or a desktop app**

- New: an icon button with an on/off state shows the filled form of its icon while it is on, as `SbIconToggle` does
  in Compose (D150 (2)). Put both icons into the button, `<svg class="sb-icon sb-icon-button__off">` with the outline
  (`#flash`) and `<svg class="sb-icon sb-icon-button__on">` with the filled form (`#flash--filled`); the stylesheet
  shows the one of the state from `aria-pressed`, so your script only flips `aria-pressed`. A toggle with one icon
  stays as it was (its colour alone).

## v2.0.2

A fix for the Android lint of v2.0.1. Nothing else changed.

**An Android app**

- Fixed: `checks/lint-android.sh` A2 reported every `import …AppProduct`, so every Android app failed it with the
  v2.0.1 copy, the guide's starter too. A2 now also lets pass an `import` line, the named argument
  `product = AppProduct` (the product handed on: a Hilt provider, a call of the sign tile, product area or start over
  several lines, an about state) and test sources (`src/test/`, `src/androidTest/`). Any other use of `AppProduct`
  outside those calls still fails. Nothing to change in the app: take the copy and run the lint again.

## v2.0.1

The open items of the workshop are worked off: the owner's answers of D149, a stricter Android lint,
a password field and a sign tile by id in Compose, larger targets and fixes in the web parts, the facts contract in
the `facts` pack, and a rule that keeps a copy on its major version. Then six points from two Android products (D150):
a placeholder tile group, new icons, one part for the appearance settings and an icon toggle in
Compose; core rules 7 and 14 of the guide say when a code stays dark on light and that Android 13 confirms a copy
itself. The token contract stays 2.0. In short:

**Every product**

- Do first, if your scheduled job runs the update right after `checks/update-copy.mjs --check`: the updater (1.3.0)
  keeps a copy on its major version. Without `--release` it no longer writes a release of a newer major than the
  copy's (exit 5, nothing changed, the command named); `--check` still exits 1 and says so. To take a new major, read
  its section here, then `node sebaro/checks/update-copy.mjs --release <tag>`.
- The README's *Keep in sync* says what the updater trusts: the index over HTTPS from the guide's releases, sizes and
  sha256 from the index, no signature. Keep the copy in git and read each update as a diff.
- `LICENSE.md` names the scripts a copy ships (the product kit's `product_kit.py`, `sign_geometry.py` and `render.mjs`,
  `brand/og/render.mjs`, the scripts in `checks/`) as MIT and where `sign_geometry.py`'s third-party code comes from.
- `product/product_kit.py` 1.3.1: `--help` shows `build` and `check` only; `tiles` is the maintainers' command and ends
  with exit 2 in a copy. Outputs unchanged: no product folder turns stale.
- `product/PRODUCT-CONTRACT.md`: a new product's sign passes the maintainers' 16-px distance check once before its
  first release (section 3, D149 (7)); section 5 names the three Android lint warnings of the kit's folder and a
  `lint.xml` that scopes them.
- The copy's files name the maintainers' repository sebaro-foundry where they said sebaroDesign
  (`checks/verify-export.mjs`, `checks/update-copy.mjs`, `product/`, `brand/og/render.mjs`); nothing drawn changes.
- The label „provisional (agent)“ is gone from comments and texts (D149: the owner confirmed those choices); no rule
  changed with it.
- **A ninth tile group, `placeholder` (Graphit `#514946`, D150).** The tile of the guide's starters until a product
  picks its own group: a neutral that no purpose group and no role uses, so a new product's tile and product area
  no longer look like the cobalt of the selected place, links and focus. The copy has it everywhere a group is:
  `--sb-tile-placeholder` / `--sb-tile-placeholder-glyph` and `[data-sb-tile="placeholder"]` in `tokens.css`,
  `--color-tile-placeholder` in the Tailwind bridge, `SebaroSignTile.Placeholder` in Compose, `signTiles.placeholder`
  in `tokens.json` and `groups.placeholder` in `product/tiles.json`. White sign 8.78 : 1, so small text is allowed in
  its product area. Nothing to do for a product that already names one of the eight purpose groups.
- **`product/product_kit.py` 1.4.0** (PRODUCT-CONTRACT 1.4) takes `"tile": "placeholder"` and draws it like any
  group; `build` and `check` then print `warning: tile "placeholder" is the starters' placeholder, not a purpose
  group: set "tile" in sebaro.product.json to the product's own group (…) before its first release, then run build
  again`. The warning does not change the exit code. A product started from a starter sets `tile` to its own
  group before its first release.
- **Every product runs the kit's `build` once after taking this copy** (with `--render` where it keeps raster files):
  `product/tiles.json` has a ninth group, so `check` reports the folder as stale (`product/tiles.json of the copy
  changed since the build`) although no output of an existing group changes.
- `checks/sb-colour-count.js` counts the placeholder's tile colours as the product area's own, like the other
  groups'.
- New icon `wifi` (WLAN, „WLAN verbinden“): three signal arcs over a base dot, the arcs of the `offline` spot at 24 px.
  Outline only, always beside its word; it names the network or joining it, never a signal strength. Sprite id `wifi`,
  Compose `SebaroIcons.Outline.Wifi` (also `Outline16`, `Outline20`, `Outline32`), Android `ic_sb_wifi_24.xml`.
- New filled forms for a selected bottom-navigation place: `scan--filled`, `qr-code--filled`, `microphone--filled`
  (Compose `SebaroIcons.Filled.Scan`, `.QrCode`, `.Microphone`, also in `Filled16`; Android
  `ic_sb_scan_filled_24.xml`, `ic_sb_qr_code_filled_24.xml`, `ic_sb_microphone_filled_24.xml`). Each keeps its
  outline's box, so switching does not move the icon. A product that drew its own filled form or showed the outline
  when selected switches to these: `if (selected) SebaroIcons.Filled.Scan else SebaroIcons.Outline.Scan`.

**A website, a web app, a desktop app**

- The pack `facts` now also brings `facts/`: the facts contract, its schema and the checker
  (`facts/tools/check_facts.py` 1.3.1 with `check_palette.py` and `color.py`). Check `facts.json` in CI with
  `python3 sebaro/facts/tools/check_facts.py facts.json --ci …`. Nothing to do for a copy without the pack.
- `.sb-chip__remove` is a 48 × 48 px target (was 40 × 48), also under touch in a window; under a fine pointer in a
  window it stays 32 × 32.
- `.sb-code__copy` draws its focus ring inside the key (the block's `overflow: hidden` cut it).
- `.sb-progress-ring__value` at 100 % (`stroke-dasharray="100 100"` or `"100"`) has no hairline seam at twelve o'clock.
- After a `.sb-list-header--sticky` and a window's sticky `.sb-doc-tabs` row, focus stops below the head instead of
  behind it (`scroll-margin-block-start`); the bottom block's scroll room works without `:has` too.
- `.sb-dialog__body` shows D142's scroll sign while it holds more than it shows (`sb-controls.js`); the body reaches
  12 px into the dialog's end padding, its words keep their width.
- `sb-menu.js` places an open menu again when its size changes and keeps a menu taller than the room inside the window.
- `theme-button.js` and `sb-tone.js` announce a key a further language lacks in German, as the other scripts do.
- `.sb-stale-notice`'s warning glyph is centred on its first line at every text size.
- The web READMEs' table „Which pack has a class“ lists every class a pack's rules name and, in a new column, the
  classes its scripts use, so a pack of scripts alone has a row.
- Right to left is not supported until a product needs it (D149 (11)); D148's large-text floor is one check per
  view at 200 % page zoom at desktop width, „…“ allowed. `data-sb-tile="<group>"` names the tile group where a
  page has no `product.css` for its id.

**An Android app**

- Do first: `checks/lint-android.sh` is stricter. A2 catches `SebaroProduct(` and `AppProduct` outside the sign tile,
  product area, start, frame and template (a `val … = SebaroProduct(` declaration and the kit's `SebaroProductInfo.kt`
  pass); A4 also refuses the stock M3 `TextField`, `OutlinedTextField`, the `TabRow` family, the `SegmentedButton`
  family and `ExposedDropdownMenuBox` outside `/designsystem/`. A screen of the product's own that uses one fails the
  lint until it takes `SbTextField`, `SbTabs`, `SbSegmented` or `SbSelectField`.
- New: `SbPasswordField(value, onValueChange, label, …)` masks a password (one dot per character, password keyboard
  without suggestions). The account template's reference filling passes it.
- New: `SbSignTile(product, contentDescription, size = …)` without a painter reads the app's own `sb_sign_<id>`
  (32 dp and above) or `sb_sign_<id>_small` by the product's id and fails with the resource's name when one is
  missing; `res/raw/sebaro_symbols_keep.xml` keeps `@drawable/sb_sign_*` under strict resource shrinking.
- `SbStart` shows the start once per start of the activity: it keeps that it ended (`rememberSaveable`), so a rotation
  does not show it again. The README's `savedInstanceState == null` recipe is gone; an app that kept it may leave it.
- `SbNotesJson.parse` and `SbActionHints.parse` take `words: SbFactsWords` (default `SbFactsWords.forLang(lang)`), so
  an app in a further language passes its own words; calls without it behave as before.
- The warning glyph of `SbStaleNotice` and of `SbFactsLine`'s stale notice is centred on the first line at every text
  size.
- The profile `android` has a new pack `facts` with the same `facts/` as the web packs (`--packs <yours>,facts`).
- `templates/android/res/values-en/sb_view_templates.xml`: the read sample says „Saturday, 9:00“ (24 h). Only matters
  if the app copied the sample strings.
- Comments only: every Kotlin file's head names `extract_compose.py` 1.6.0; `res/values*` name export 1.35.0;
  `SbWrapText`'s KDoc no longer says „never clipped“.
- New `SbAppearance(mode, tone, reduceMotion)`: the three appearance settings as one value, defaults System, Cool and
  off (the system's „Remove animations“ still counts, `sbReduceMotion()`). Store `modeId` („system“, „light“, „dark“)
  under `SbAppearance.KEY_MODE` (`"sb-theme"`), `toneId` („cool“, „warm“) under `KEY_TONE` (`"sb-tone"`) and
  `reduceMotion` under `KEY_REDUCE_MOTION` (`"sb-reduce-motion"`, a boolean) in your own DataStore or
  SharedPreferences; read them back with `SbAppearance.fromStored(mode, tone, reduceMotion)`. A missing or unknown
  value gives the default, and case is ignored, so the enum names you stored before („Dark“, „Warm“) still read. You
  can drop your own enums and their mapping to `SbThemeMode` and `SebaroTone`; keep your store (a
  few lines with DataStore). Nothing to do if you keep your own code: the three parts are unchanged.
- New `SbAppearanceSettings(appearance, onChange)`: „Hell oder Dunkel“, „Farbton“ and „Bewegung immer reduzieren“ as one
  section, words from the table in German and English; put your own `SbListHeader` („Darstellung“) above it.
  `SebaroAppTheme(appearance) { … }` takes the value whole.
- New `SbIconToggle(checked, onCheckedChange, label, icon, checkedIcon)`: an icon button with an on/off state (a
  scanner's light). Same 48 dp, fills and focus ring as `SbIconButton`; on shows the filled icon in the link colour;
  TalkBack hears the switch role and on/off. If you swap icon and description of an `SbIconButton` by hand, replace it
  and name the thing („Licht“), not the act („Licht einschalten“); your two strings for on and off can go. The camera
  view's photo flash stays `SbFlashMenu`.
- `templates/android/`: `SbViewTemplateData` takes `appearance` and `onAppearance` instead of `theme`, `onTheme`,
  `tone`, `onTone`, `reduceMotion` and `onReduceMotion`, and `SbSettingsTemplate` shows `SbAppearanceSettings`. Only
  matters when you copy the templates again: fill the two new fields from your store.
- `SbMetaList(items, labels = true)` puts every label above its value also once the widest word of a label or a value
  (a file name's widest part) does not fit its column, as the plain list does (D99 (1), D150 (7)): „Stadtbibliothek“
  or an e-mail address at font scale 1.3 on 360 dp no longer break inside the word. Still one arrangement per list. If
  you measured this yourself and passed `stacked = true`, you can drop that code.
- Core rule 14 (D150): on Android 13 and later the system confirms a copy to the clipboard itself; show your toast
  „In die Zwischenablage kopiert“ only below (`Build.VERSION.SDK_INT < 33`). Core rule 7 (D150): a QR code or bar
  code stays dark on light in dark mode too, inside `SebaroAppTheme(SbThemeMode.Light)` with a light margin.

## v2.0.0

The design system lists no product any more: no product's id, tile group or sign is part of it, in any copy. A
product that declares itself, as every copy since `v1.14.0` asks, has little to do. The release is a new major
version because the token contract is 2.0 now, and because three things an Android app could still call are gone.
In short:

**Every product**

- The kit is 1.3.0 and its `product/tiles.json` 1.2 (it brings the font of the Play feature graphic's name, below),
  so the kit's check (`product/product_kit.py check`) names the product's folder stale after the update: run `build`
  once, render the raster files the product keeps, commit the folder, and check again, as after every update.
- `checks/update-copy.mjs --check` belongs to a scheduled job once a week, no longer to every build (README, *In
  the product's CI*): move it there, so a release does not turn the product's next build red.
- Keep this folder and the product's folder out of the product's formatter, linter and commit hooks: a reformatted
  file fails the checks (README, the same section).
- The token contract is 2.0: the first lines of `tokens.css` and `tokens.tailwind.css`, `meta.contract` of
  `tokens.json` and `SebaroBuildInfo.CONTRACT` of `SebaroTheme.kt` say "2.0"; a check of the product's own that
  expects "1.14" there moves along. The rules are the ones they had, and nothing changes in `sebaro.product.json` or
  in the markup: the product's own `product.css`, loaded after `tokens.css`, still gives its id its tile colours; so
  does `data-sb-tile="<group>"` on the element that carries the id.
- The guide is now `grundhofer/sebaro-blueprint` (renamed from `sebaro-guide`): `checks/update-copy.mjs` 1.2.0 reads
  its releases there. GitHub forwards the old address, so a copy of `v1.14.0` still finds this release.
  `LICENSE.md` names the guide by its visible name, sebaro Blueprint.
- The workshop is now the private `grundhofer/sebaro-foundry` (until 2026-11-14 `grundhofer/sebaroDesign`): `LICENSE.md`
  names it sebaro Foundry, and the README says the copy is made there. Nothing else in the copy changes.

**A website, a web app, a desktop app**

- `css/runtime-names*.json` (format 1.1) no longer list the static state classes (`is-hover`, `is-focus`,
  `is-pressed`, `is-visited`, `is-active`, `is-target`). The README's cut therefore keeps a rule with one only where a
  page names that class: a site that shows no specimen keeps about 1 KB less (the guide's website starter: 1,111
  bytes of its cut, 1,061 minified). A page that sets one by its own script names it as a word there, or the cut
  drops the rule.
- A website or web app: the share-image generator (`brand/og/render.mjs` 1.3.0, pack `share-images`) takes any
  language: `site.lang` is a language tag, and a language other than `de` and `en` gives the words its pages need in
  `site.words` (page list 1.1). Its message for a missing tile now says that the tile comes from the product's folder
  through `product/render.mjs share`.
- The scripts' words for a further language: the README (section *Scripts*) says how a product gives them in
  `window.sbMessages`, without touching the copy.
- Below 640 px the four words of the site header have 5 px beside each word instead of 6 px, so four short English
  words and „DE / EN“ stay on one row at 390 px in dark mode too, whose type is wider. Nothing to do; the header
  from 640 px on is unchanged.
- The heatmap's column of week heads is as wide as its widest head where that is wider than 4.5rem
  (`js/sb-fit.js` measures it into `--sb-heatmap-heads`), so an English head („from 28 Sep“) no longer runs into the
  first day; German heads keep 4.5rem, and without `js/sb-fit.js` the column stays 4.5rem. Nothing to do; a page
  that changes the heads after load without a change of size calls `sbFit.refresh()`.

**A desktop app**

- The window opens in the product's colour (the owner's decision), and the app's own Rust code does it: no file of
  the copy can. `src-tauri/build.rs` reads the tile colour of the product's group (`signTiles.<group>.tile` of
  `tokens.json`, the group from `sebaro.product.json`) where it reads the four grounds, the window is created with it
  as its ground, and when the start is over (`sb-start-done`) the window takes the stored light or dark ground. The
  README (section *Moving a product here*, item 1) says where the colour comes from; the guide's desktop starter
  (`templates/desktop-tauri`) has the code (its command `start_ended`). Until now the window stood briefly in the
  neutral ground before the start.
- `tokens.json` has no `products` key and no `products` list under `signTiles.<group>` (both were empty in a copy).
  Code that read them finds nothing; the product's own values are in its declaration.

**An Android app**

- `SebaroProduct` is a class with its constructor (`name`, equality and `toString()` stay) and no companion:
  `SebaroProduct.Studio`, `SebaroProduct.entries` and `SebaroProduct.fromId(…)` no longer compile. Pass the kit's
  `AppProduct` (`android/kotlin/SebaroProductInfo.kt` of the product's folder) wherever a product is asked for.
- `SbStart(ready, tile, content)`, the call without a product, is gone. Write
  `SbStart(ready, AppProduct, tile, content)`; the start then has the product's colour, not the umbrella's.
- `SebaroSignTile.forProduct(key)` and `SebaroSignTile.products` are gone. The product's group is `AppProduct.tile`;
  `SebaroSignTile.fromId("<group>")` still finds a group by its id.
- The kit draws the Play feature graphic: `android/play-feature-1024x500.png` (1024 × 500, a 24-bit PNG without
  alpha) beside the Play icon, in the look the owner accepted for the hand-made ones: the tile colour of the group,
  the line and the band of the Play icon at the bottom, the sign and the app's `name` in sebaro Sans 600 at 92 px, no
  other text. Draw it with the renderer, as the Play icon (README, *Product files*), again whenever the sign or the
  name changes (`check` names it stale), upload it as the listing's feature graphic and stop making it by hand. A
  name too long for the row is set smaller, down to 64 px; still too long, or with a character sebaro Sans does not
  draw, the renderer refuses the file and says why.
- The README's CI step that searched the app's Kotlin for `SebaroProduct.fromId(` is gone: the compiler finds that
  call now. A product that copied the step can drop it.
- A missing start symbol now names the file in its message: `sb_symbol_<id>`, which the kit writes.
- The head comment of `res/values*/sebaro_colors.xml` and `sebaro_theme.xml` names the updater instead of a file of
  the workshop; the README's *Not exported* no longer lists the launcher, sign and start files, which the kit writes.
- `SbHeatmap`: the column of the week heads is as wide as the widest head as it is drawn, at the current font
  scale, and never narrower than before (72 dp × the text scale), so an English head („from 14 Sep“) stays on one
  line; German heads keep the width they had. Nothing to do.

## v1.14.0

The first release as public copies: one copy per kind of product (`website`, `webapp`, `desktop`, `android`), fetched
and kept current by `checks/update-copy.mjs`, with packs to choose. A new product starts with the copy's `README.md`.
A product that used an older copy (a `--target` export, the npm or the Maven package) moves once; the README of the
new copy has the steps and the markup under *Moving a product here* (web and desktop) and *Moving an app here*
(Android). A copy of a probe release (`v1.14.0-probe`) is updated by the probe's own updater, which does not print
these notes and records the size of the stylesheet with every pack; run the updater once more with the same packs
(`checks/update-copy.mjs --packs <the packs of the copy>`) and the record is right. In short:

**Every product**

- The copy knows no product. The product declares itself in `sebaro.product.json`, and the kit in `product/` of the
  copy writes its files into a folder of the product: sign, tile, favicons, manifest, head snippet, launcher icon,
  the start of an Android app. The files an older copy brought for one product (`brand/site-root/`,
  `brand/inline/sign-<id>.svg`, `launcher/<id>/`, `tauri/icon-1024.png`) come from that folder now.
- CI runs the copy's own checks: `checks/verify-export.mjs --strict`, `checks/update-copy.mjs --check`, the lint
  script, and `product/product_kit.py check` (Python 3.10 or newer). The README's table *What needs what* names what
  each needs.
- The sign tile has two forms: the whole tile for 32 px and above, a small form below. A product shows the small one
  where the tile is smaller than 32 px.

**A website, a web app, a desktop app**

- One stylesheet: the imports of `css/parts/` become `css/sebaro.css`, which holds the core and the packs the copy
  was fetched with. Name the packs whose parts the pages use.
- The start is a full screen in the product's colour with its bare sign. Put the product's id on it,
  `<div class="sb-start" data-sb-product="<id>">`, inline `sign/sign.svg` of the product's folder in
  `.sb-start__tile`, and load the product's `product.css` after `tokens.css`. With the old markup the start is
  transparent.
- A page budget: the stylesheet is larger than 90 KB before any pack. The README's section *Cut the stylesheet to
  what the pages use* has a build step that cuts it and the icon sprite to the pages; the copy lists what exists only
  at run time, so a site's own safelist of sebaro names is not needed. A purge script of the product's own gives way
  to that step.
- `checks/lint-web.sh` takes every CSS source file of the product and then the folder of its pages, searches that
  folder with its subfolders, and ends with a usage line and exit 2 when an argument is missing. It is for source
  files, not for the built bundle. Every finding is one line: rule, file, line, text.

**An Android app**

- The copy is the source of one Gradle library module of the app, with the fixed packages
  `de.sebaro_ventures.design`. The README has the module's build file.
- Three calls compile and go wrong on the screen: `SbSignTile` wants the whole tile drawable `sb_sign_<id>`,
  `SebaroProduct.fromId` throws (use the kit's `AppProduct`), and the `SbStart` without a product shows the
  umbrella's colour. The README has each call before and after.
