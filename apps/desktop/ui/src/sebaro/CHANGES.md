# Changes for products (sebaro)

What changed for a product with each release of the sebaro design system, and what to do after an update. Written by
hand for someone who builds a product; the newest release stands first. Every profile copy carries this file, a
release publishes it beside the copies, and `checks/update-copy.mjs` prints the sections between the release a copy
had and the one it fetched. The headings are the release tags.

## v6.2.0

The window gets the new look on the desktop: title bar, sidebar and inspector stand on the window's own ground, and the
content with its action zone is the one tile between them, with the light of the main action behind it. That is the new
`sb-window__stage`. A window without it looks as before. No renamed or removed token, class, attribute, key or signature.
Websites and Android get nothing new.

**What to do in a desktop app, or a web app with a window**

- Put the content and the bottom block into the stage, between the panes (the dividers stay where they are):
  `div.sb-window__body > nav.sb-window__sidebar + div.sb-window__stage > main.sb-window__content + div.sb-bottom-block`, then
  the inspector. The bottom block leaves the end of `.sb-window`. An open document takes `sb-window__stage--document`
  (`surface`); boards, lists of cards, settings and „Über“ are tiles themselves and take the plain stage (`bg`), also in a
  view without side panes, so the title bar keeps its ground.
- Code of your own that looks for `.sb-window > .sb-bottom-block` looks for
  `:is(.sb-window, .sb-window__stage) > .sb-bottom-block`. F6 keeps its order, the zone last: in the page it now stands before
  the inspector (`lib/areas.ts` of the starter sorts it).
- Something of your own that has to cover the ground, such as a fade or a pinned head, takes `var(--sb-stage-ground)`. Remove
  a stage, a light behind the editor or a ground for title bar and sidebar that you built yourself.
- A window that sets the width of its panes itself counts 8 px more beside the content: the tile's room to the edge.
- Look at the window at 480, 721, 1003 and 1440 px in light and dark, with the sidebar open, closed and over the content.

**In detail**

- In the stage an editor, its line numbers and `sb-doc-bar` have no ground and no line of their own, so the light shows behind
  the text; a notice on a document stands on `symbol-fill`; the content fades out over the zone; a divider shows under the
  pointer and with the keyboard's focus.
- A window that is not in front has no light (`html[data-sb-window-active="false"]`, set by `sb-window.js` or the app).
- On macOS the title bar leaves 88 px instead of 80 px at its start: the window buttons of macOS 26 and later are larger and
  stood 4 px from the app sign.
- `sb-window.js`: choosing the pinned tab scrolls the row of tabs back to its start; a row scrolled further stopped short.

## v6.1.0

On Android a widget keeps the name of what it counts at a larger font, and Back leads from every place of the bar to the first
one before it leaves the app. No renamed or removed token, class, attribute, key or signature. The web and the desktop get
nothing new.

**What to do on Android**

- Fetch the copy and build; `sbWidgetSmall` and `sbWidgetMedium` keep their calls. Draw your widget pictures again above 100 %
  font size: the sentence and the rows that fit are there now. A test that expects them gone there changes. An app that puts
  something of its own beside the copy's widget, a picture, keeps room for the sentence at every font size.
- New products start from the Blueprint's „Aufgaben“ (8.0.0): in the starter a new entry begins in the title field, title and
  note are both voluntary (without a title the entry is called like the first line of its note), „Eintrag bearbeiten“ is a
  quiet key at the start instead of one in full width at the bottom, and `AppTest.theMainTaskAndItsTouches` walks the main
  task and counts its touches. An existing app takes this over when its view is worked on.
- Back: an app with a bar leads from any other place, also from „Einstellungen“, to the first place of the bar, and leaves only
  from there (Blueprint NAV-03). The copy does not hold an app's navigation: take `canGoBack` and `goBack()` from
  `Destination.kt` of the starter, the `BackHandler` from `MusterappApp.kt`, and its test
  `backLeadsFromEveryPlaceToTheFirstAndLeavesTheAppOnlyThere`.

**Every Android app**

- `sbWidgetSmall`, `sbWidgetMedium`: above 100 % font size the small widget always dropped its sentence and the medium one its
  list, also in a cell with room for them: „45 Tage“ stood there without what it counts. They show what fits now, as at 100 %.
  Where the sentence fits only with a smaller text, the text goes back towards 100 % for it; the rows take the room that is
  left. The text still stops at 125 %, and a cell too low for the sentence at 100 % drops it as before.
- German: the help under „Bewegung immer reduzieren“ says „Handy“ instead of „Telefon“. An app that says „Telefon“ in its own
  texts changes them with its next release, so that one word stands everywhere.

## v6.0.3

On Android the words outside the app, in a notification or a widget, keep the language the person chose for this app alone, also
after the app was swiped away. In an `SbBottomSheet` a line that is brought into sight comes to the lower edge. A masked
password is dots for an accessibility service as well. And a text field keeps the order of keys that come faster than the
phone draws. No renamed or removed token, class, attribute, key or signature; nothing looks different at rest. The web and the
desktop get nothing new.

**What to do on Android**

- Fetch the copy and build; an app that calls `sbResolveAppLocale(context, …)` with its own context changes nothing.
- Look for words outside the app that never ask for the language: a `getString` with the context of a receiver, a service or a
  worker (`grep -rnE "context\.getString|context\.resources" --include='*.kt' --exclude-dir=sebaro .`). They speak the phone's
  language there, and so does a function of your own that reads `configuration.locales`. Take the recipe in `NOTIFICATIONS.md`,
  Words.
- You can remove your own question to the `LocaleManager` in front of `sbResolveAppLocale`. One that stays does no harm.
- Tests: `context.getSystemService(LocaleManager::class.java).applicationLocales = LocaleList.forLanguageTags("de")` on a phone
  in English (`qualifiers = "en-rUS"`) is the state after swiping away; the notification has to be German.
- Tests: in a sheet over a screen with a main action or a navigation bar, what was brought into sight can stand up to 32 dp
  lower now, or more where a toast stood.
- Tests: `SemanticsProperties.EditableText` of a masked `SbPasswordField` is one dot per character. Look at the value the app
  holds, or press „Passwort zeigen“ first; `performTextInput` and `performTextReplacement` write as before.

**Every Android app**

- `sbResolveAppLocale`: with a language chosen for the app alone (Android 13 and later, „App-Sprachen“ in the system's settings)
  Android gives the process the phone's language again once the last activity is gone. The function read only the
  configuration, so a notification or a widget drawn then came in the phone's language. It asks the `LocaleManager` first now. A
  context with a language of its own (`createConfigurationContext`, a preview, a test) keeps it, one with another font size or
  dark mode follows the choice, and before Android 13 nothing changes. `SebaroAppTheme` goes on reading the configuration of its
  window.
- `SbBottomSheet`: it kept free what only the screen under it needs, the 32 dp in which the content fades out over the bottom
  block and the height of a toast. On a phone on its side, over the keyboard, that was over a third of the room: an app that brought the
  sentence of an error into sight had the value typed above it cut off. Only the 4 dp of the focus ring stay free now.
- `SbPasswordField`: Compose marks a masked password as one and hands it to accessibility services as typed all the same, so
  every service with access to the screen could read it, and so could `uiautomator dump`. It gets one dot per character now,
  as from Android's own field; with „Passwort zeigen“ checked, the value. Writing, selecting, pasting and the actions stay, and
  a password manager is still given the value itself and fills it.
- `SbTextField`, `SbPasswordField` and `SbSearchField`: a key that came right after a frame could be taken for refused in the
  next one, before the app had been able to answer. It came back with the app's answer, but the cursor stood before it, so the
  next key went in front: „412“ typed fast gave „421“. The field waits for the answer now. The same for an app whose answer
  takes longer than the field waits: the letter that comes back stands before the cursor again.

## v6.0.2

On Android a field in a form keeps the line one writes in in sight, and every screen keeps the keyboard's room, also one
without a primary action. No renamed or removed token, class, attribute, key or signature; nothing looks different at rest.
An app changes its code only where it lifted the message or its content over the keyboard by itself, see the third point. The
web and the desktop get nothing new.

**What to do on Android**

- Fetch the copy and build; that is all most apps need. A form scrolls with `sbFormScroll(padding, state)`, or stands below the
  head with `.padding(padding).verticalScroll(state)`. With `.verticalScroll(state).padding(padding)` it still ends behind
  the action and the keyboard: put `sbFormScroll` there
  (`grep -rnE "verticalScroll\(.*\)\.padding\(" --include='*.kt' --exclude-dir=sebaro .`).
- You can remove your own way around it: a `LocalBringIntoViewSpec` around your fields that gives them Compose's rule, or one
  around a form that takes off the height of the head. One that stays does no harm: the head is taken off once, as long as
  yours hands the rule of the screen the height without the head, not only the offset.
- Look for your own room for the keyboard in a screen without a primary action, or with only the navigation bar under it:
  `grep -rnE "imePadding|WindowInsets\.ime|isImeVisible" --include='*.kt' --exclude-dir=sebaro .`. The padding `SbScreen` and
  `SbAppPane` give the content holds the keyboard now, and so does the place of the message.
  - `imePadding()` and `windowInsetsPadding(WindowInsets.ime…)` around the content or around the `SbToastHost` do no harm: inside
    the screen the keyboard counts as taken, so they add nothing. You can remove them.
  - What adds the height of the keyboard by hand has to go: `padding(bottom = …)` or an `offset` with the number read from
    `WindowInsets.ime`, above all one that lifts the message. It would stand twice as high. The higher of the two,
    `maxOf(padding.calculateBottomPadding(), keyboard)`, stays right.
  - Content that does not take the padding and only sets `imePadding()` ends behind the keyboard now: take the padding.
- Tests: a screenshot of a form in which a field has the focus can stand at another place now. Look at it and record it anew.

**Every Android app**

- `SbTextField` with more than one line, and one that grows: with a key the page scrolled on to its end, with the next one
  back. It happened under a toast („Rückgängig“), and without one at the latest when the text outgrew the field. The page now
  moves only as far as the line needs: the field scrolls its own lines as Compose does, and the room for the toast holds
  for the page alone.
- `sbFormScroll`: the page scrolls under the head, and what stood under it counted as seen. A field, a line or a key that gets
  the focus there comes out below the head.
- The keyboard that opens takes the line of the cursor with it, also where the field was not in sight as a whole, as with a long
  help, a large font or a toast. Before, it came with the first key. The same happens when the keyboard grows while the
  field has the focus.
- All this holds in an `SbBottomSheet` too, where its content scrolls and ends at the keyboard (`imePadding()`).
- `SbScreen` and `SbAppFrame` without a primary action, or with a navigation bar: the content, the field of the action and the
  message („Rückgängig“) end above the keyboard. Before, only an action without a bar brought that room: a field low on such a
  screen lay behind the keyboard, scrolling did not bring it out, and the message came up behind it. A list that takes the
  padding as its `contentPadding` leads its field out from behind the keyboard as well. The bar itself stays behind the
  keyboard, and content that takes no padding (a map, a picture) keeps its size.
- `sbFormScroll`: while a message stands, the end of the page scrolls clear of it, so the last field of a form is no longer
  written in under „Rückgängig“. The page does not move when the message comes or goes: the room comes under its end, and
  what one scrolled into goes when one scrolls back.

## v6.0.1

On Android the second tap of a double tap no longer reaches the window that the first one opened. No renamed or removed
token, class, attribute, key or signature; no product needs a change of its code for it, and nothing looks different. An app
made from the starter `android-compose` takes one correction over by hand: a form that was begun outlives the process.

**What to do on Android**

- You can remove your own guard against the second tap of a double tap that opened a window of the system: an
  `SbConfirmDialog`, an `SbUnsavedDialog`, an `SbBottomSheet` with content of your own, `SbFeedback`, `SbMenu`, `SbSideMenu`.
  Step 15 of v6.0.0 told you to keep it for such a sheet. One that stays does no harm. Keep it where a tap puts another
  view or row under the finger, or opens a `Dialog`, a `Popup` or another activity of your own.
- A window of the system that opens over a `Dialog` of your own is guarded where that `Dialog` shows an `SbScreen`. Where it
  does not, keep your guard there.
- Tests: a Compose test (`performClick`) still sees nothing of this, for its taps go past the windows and all act. That holds for
  the rows of `SbChoiceSheet`, `SbTimeSheet` and `SbSelectField` now too: remove a wait of 300 ms before them; a test that
  checks that the second tap picks nothing there sends both taps through the windows, the first one too
  (`window.decorView.dispatchTouchEvent`). In Robolectric the clock no longer has to run on from test to test, as it had to
  with v6.0.0.
- An app made from the starter `android-compose`: a form that was begun is empty after the system ended the process in the
  background. `rememberViewModelStoreOwner()` gives the view model of a sub-screen a `SavedStateHandle` that is saved nowhere
  (lifecycle 2.11). The starter's files are your own, so take this over by hand:
  1. Copy `core/ui/…/ScreenOwner.kt` of the starter, with the two lifecycle libraries in `core/ui/build.gradle.kts` and
     `lifecycle-runtime-2.11.0.aar` in `gradle/verification-metadata.xml`.
  2. Replace `rememberViewModelStoreOwner()` with `rememberScreenOwner()` in every route.
  3. In the navigation write `key(Destination.encode(it))` instead of `key(it)`. An enum inside a destination has another hash in
     every process, and nothing saved below that key is found again.
  4. Copy `KeptDraftsTest` and give each of your forms a test in it. It runs in one process and does not see step 3: fill in a
     form on a device, put the app in the background, `adb shell am kill <package>`, open it again. Passwords stay out of the
     `SavedStateHandle`, for Android writes it to disk.

**Every Android app**

- `SbConfirmDialog`, `SbUnsavedDialog`, `SbBottomSheet`, `SbFeedback`, `SbMenu` and `SbSideMenu`: the second tap of the double
  tap that opened one presses nothing in it and does not close it. Before, a second tap beside a question closed it again
  (measured on a Galaxy S20 FE, from about 130 ms between the taps), and one on „Löschen“ or „Verwerfen“ confirmed. This
  holds too for a menu that lies over its own key or that another menu opens.
- The time is the same everywhere, for a window that opens and for one that closes: 300 ms from the moment the finger is
  lifted until the next one touches the screen. `SbChoiceSheet`, `SbTimeSheet` and `SbSelectField` counted from their first
  picture and held back a tap of its own on a slow phone; they no longer do.
- Scrolling and dragging, TalkBack and a keyboard work at once, and a window that opens without a finger waits for nothing.
- `SebaroAppTheme` and `SbScreen` stand before the `Window.Callback` of their window from the start, and stay: they learn there
  which finger opened a window. Everything goes on to your own callback.

## v6.0.0

A new look for every product: deeper, layered blues in dark, tiles, fields and keys that are three different things, a
large value at the end of a row, a bar and a main action of one height. `control-fill` means something else now, edges
and heights move by a few dp, so every view of a product is looked at once. A copy on 5.0.x does not fetch this release
by itself: `update-copy.mjs` wants `--release v6.0.0`. 5.0.x gets fixes until 2027-03-31.

Never move a product by half: the copy, the product files and the list below belong to one branch.

**What to do on Android**

First the copy, then what no longer compiles, then the look, at last what the app no longer needs. The searches run in
the root folder of the app and leave out the copy, which stays as it is.

1. `node sebaro/checks/update-copy.mjs --release v6.0.0`, and right after it
   `python3 sebaro/product/product_kit.py build sebaro.product.json --copy sebaro --out sebaro-product`; commit
   both. Without the second the dark start screen keeps the old ground. No `--render`: the store pictures did not
   change, and in a project without Playwright it ends with code 2 after it has written the files.
2. Removed: the argument `hairline` of `SbListRow`, `SbCheckRow`, `SbTimeRow`, `SbTimelineEntry`, `SbAudioRow` and
   `SbRecorderRow`. Delete it, true or false: the rows of a tile stand without lines
   (`grep -rnE "\bhairline *=" --include='*.kt' --exclude-dir=sebaro .`). In an `SbListRow` call without names
   it was the argument after `onClick`. The token `borderWidth.hairline` stays.
3. Removed: `SbValueTile`, with `SbValueMeasureCache` and `LocalSbValueMeasureCache`. An app that shows such a value draws
   its own tile from the colour roles; `SbValueState` and the words `valueKept` and `valueStruck` stay for it.
4. Edges: a tile stands 16 dp from the window's edge, its words at 32 dp. `space.s3 + spacing.gutter` in your own code
   becomes `space.s8` (`grep -rnE "space\.s3 *\+" --include='*.kt' --exclude-dir=sebaro .`). A sentence of your own under
   a tile stands at `space.s8` too, as `SbListHeader` and `SbListEnd` do, no longer at `spacing.gutter`.
5. Your own tiles with `horizontal = space.s3` go to `space.s4`.
6. `controlFill` in your own code is stronger now. A small key keeps it; a ground that only says something takes
   `symbolFill`; what opens a choice takes `choiceFill`. A link never stands on `controlFill` (4.40 : 1 in light).
7. Your own bars and progress: `barFill` instead of `placeFill`, better `SbShareBar`.
8. Every row that is an entry gets a sign at its start (`lead = { SbIconTile(…) }`): an icon, the first letter or a
   date. Settings and menus do not.
9. Look at the rows with a `value`: it is large and bold now. Words that only explain it move to `valueWord` („übrig“),
   a second quiet fact to `metaEnd`. A row that opens a setting names its choice in `meta` („Sprache“, under it
   „Deutsch“), not in `value`: there it stays quiet and the row keeps its chevron. The same holds for a word that says
   there is nothing („Kein Budget“). If you measure yourself whether a value fits into a row, measure it in `title`, no
   longer in `bodyStrong`.
10. Look at your own uses of `primaryActionHeight` (66 → 60 dp).
11. Pass your „Vibration“ setting to `SbAppFrame(haptics = …)` or `SbNavigationBar(haptics = …)`: the bar gives a light
    tick at another place now.
12. `SbSpur` keeps 32 dp from its edges and only 8 above and 4 below (was 16 and 24). Remove a gutter you put around it
    and give what follows its own distance.
13. `SbListEnd` belongs at the real end of a view, once. A sentence between two sections is a text of your own.
14. A list that ends at the title bar (`Modifier.padding(padding)` before the scroll) is cut there in a line: put the new
    `Modifier.sbScrollFade(state)` before the scroll. Content that scrolls in `SbScreen` under the bar fades by itself. The
    top room of a list with an `SbStickyListHeader` comes from `Modifier.padding(top = …)`, not from `contentPadding`.
15. Remove what the parts do themselves now, where your app has it:
    - a text kept beside the ViewModel because fast typing lost letters, where the value comes back within half a second
      (keep it for one that waits longer, for a server or a pause in typing);
    - a cursor you moved to the end of a field, code that selected a proposed text whole (`selectAllOnFocus`);
    - a delay before a message that the action of another message shows;
    - your own flag against the pale strip of three-button navigation in a sheet;
    - your own guard against the second tap of a double tap that closed a sheet, dialog, menu or side menu, or that opened an
      `SbChoiceSheet`, `SbTimeSheet` or `SbSelectField`. Keep it where a tap opens an `SbBottomSheet` with content of your own
      or puts another view or row under the finger;
    - a second scroll to a control beside `sbShowWholeOnFocus`;
    - a negative padding or an offset that drew the field of the main action nearer to it (`SbScreen(actionField = …)`),
      and a fade of your own above that field;
    - signs set by hand so that `meta` does not break before a „ · “;
    - `menu = null` on an `SbPhotoThumb` while pages are saved: `enabled = false` keeps the ⋮ in its place.
16. Tests:
    - `performScrollTo().performClick()`: `performScrollTo` may leave the row under the floating bar, and the keys of the
      bar take a tap up to their corners now. Such a test passed through the gap between two keys and now opens another
      place. Bring the row above the bar first, for example with `performTouchInput { swipeUp() }` on the list, or press
      it with `performSemanticsAction(SemanticsActions.OnClick)`.
    - `performTextInput` into a field that already holds text writes behind the text now, not before it.
    - A field given the focus has its cursor at the end of its text: on a hardware keyboard the first Down leaves it, also
      with `singleLine = false`. Put the cursor into the text first where a test wants to stay.
    - An edit your app refuses goes back in the next frame or after half a second (see `SbTextField` below), no longer in
      the same one: advance the clock by a second.
    - `SbMessages.dayDateWithYear` breaks after the weekday alone, by no-break spaces: compare with
      `Sonntag, 1.\u00A0November\u00A02026` and `Sunday, November\u00A01,\u00A02026`.
    - The sentence of `backLocked` stands over the main action, no longer under the title bar.
17. The face, in every app: `SebaroAppTheme(face = AppProduct.tile, …)` in the app's root, and in every test that draws its
    views or its store pictures. It changes nothing by itself. Then place by place:
    - Has the view **one** answer, the number, word or state one opens the app for? Then `SbTopBar(answer = true)` and
      `SbAnswer(…)` as the first thing of its content: at most one view per place of the bar, and the detail view of
      the same thing. An app made from the starter gives `PlaceTopBar` of its own frame file the parameter
      `answer: Boolean = false` and passes it on to `SbTopBar`. `SubTopBar(title, showBack, onBack)` stays, and a second one
      `SubTopBar(title, showBack, answer, onBack)` stands beside it: `answer` before the last lambda, never after it, or a
      call with `{ … }` behind its brackets no longer compiles. The starter has both now.
    - A list, settings, a form, an editor or a camera has none: leave it as it is. Invent no number for the head and repeat no
      word that stands there already. An app may have no head at all.
    - The app colour, `sbAppColor(otherwise = …)`, marks exactly one thing per view, the one it is about (the die, the date
      sheet, the snoring in the band), with a sign on it in `SbOnAppColor`. Never keys, text or a state. Nothing fits? Leave it out.
    - Where no head is drawn (`sbHasFace()` is false: 200 % on a phone, landscape, a wide window), `SbAnswer` and
      `sbAppColor` turn quiet by themselves, `SbOnAppColor` and `sbHeadBand()` do not. „x of y“ (`share`) and a date
      (`SbDateSheet`) need nothing from you: take them before you draw your own. What you draw yourself in `mark`
      and `below` switches by hand, or in light its sign is nearly invisible (1.3 : 1) and its band a heavy dark bar:
      `if (sbHasFace()) SbOnAppColor else c.onPlaceFill` on `sbAppColor(c.placeFill)`, and the ground
      `if (sbHasFace()) sbHeadBand() else c.track` under `sbAppColor(c.barFill)`.
    - A length with two units is one value, `SbAnswer("1\u00A0h\u00A027\u00A0min", word = "Schnarchen")`: with „min“ in `word` large
      text puts it under „1 h 27“.
    - Warning and error come first. In dark the orange, pink and green groups look almost like `warning`, `danger` and
      `success`: where such a state can stand in the same view, draw that thing in its `otherwise` colour. Its
      sign then takes the colour of that ground, `onPlaceFill` on `placeFill`, never `SbOnAppColor`, in the head too; a
      band in the head keeps `sbHeadBand()`, for `track` hardly shows there.
    - In light the app colour on the pale head itself has next to no contrast: give a band the ground `sbHeadBand()`.
    - The head shows on windows under 600 dp wide with at least 480 dp of height per text size (at 200 % that is 960 dp); else
      `SbAnswer` draws the calm form. Aim at a head of at most 224 dp, 280 with a long name. No part holds
      it to that: a note on two lines, 320 dp or 130 % make it 230 to 270, so look there and shorten the words.
    - `face = null` stays for a desktop app or a product of another family; the web has no head.
18. Switch off the strip that Android lays behind its keys, or the light of the main action ends there in a line (Samsung
    draws it behind the gesture line too). In the activity, after **every** `enableEdgeToEdge(…)`, which
    switches it on again each time:
    `if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false`. The starter has it.
    `SbScreen` and `SbAppFrame` keep the three keys readable: over the bottom block as before, and without one the page's
    colour now fades in under the keys, so a list still runs on to the edge. Only a view of your own that is neither draws
    its own ground there, `WindowInsets.tappableElement` high. Look at one view without a bar and one with, light and dark,
    with three keys and with gestures.
19. Draw your screenshots anew.

**What to do on the web**

- Fetch the copy, build the product files anew (`theme-color` and the share pictures change).
- Search your own CSS for `control-fill`, `pressed-fill`, `sebaro-number-`, `45px`, `116px` and `04060F`.
- The outer edge of tiles, bar and main action is `min(var(--sb-space-4), 16px)`: 16 px at every text size. Own tiles
  that line up with a list take the same value.
- Give the rows of a list a sign at their start: `sb-icon-tile` in `sb-list-row__lead`.
- `checks/sb-colour-count.js` knows the grounds a key mixes under the pointer, pressed and with its menu open, each only
  on that key in that state.
- Look at 390, 768, 1280 and 2000 px, in light and dark.

**Every Android app: new parts and parameters**

- The face, see step 17: `SebaroAppTheme(face = …)`, `SbTopBar(answer = true)`, `SbAnswer`, `sbHasFace()`, `sbAppColor()`,
  `SbOnAppColor`, `sbHeadInk()`, `sbHeadBand()`, `LocalSbFace` and the colour `head-fill`.
- `SbAnswer`: the answer of a view as its first content: a large value with its word, a title, a note, a band or a date
  sheet. A value on several lines („Mia, Mama, Papa, …“) has the line height of a text and 8 dp under it, a title on
  several lines 16 dp. `below` stands 32 dp from the sides unless the answer has a `mark`.
- „x of y“ in the head: `SbAnswer("471,33 €", word = "übrig", note = "von 550,00 € im Oktober 2026", share = 0.857f)`. The
  band has a dark frame, a dark line parts the app colour from the pale rest, it is as wide as the tiles below, and the note
  stands under it; without a head it is the calm bar of `SbSpur`.
  `shareInAppColor = false` beside a warning or an error. `SbShareBand(share)` is the band alone, for a tile. Both are
  silent for TalkBack: the words say the share.
- A value that moves: `SbAnswer("9°", word = "Norden", widest = "360°", widestWord = "Nordwesten")` keeps the size and the
  place of the number for every value up to the widest. Only for such a value, and with the widest it usually takes: a
  recorder „59:59“ and only from an hour on „9:59:59“, a search „Wärmer“ and not „Signal gefunden“.
- `SbDateTile(date)` before a row (`month = false`: the day alone, `today = true`: on blue) and
  `SbAnswer(…, mark = { SbDateSheet(date) })`, large in the app colour in the head and small without one. Both are silent:
  the row or the note says the date. Where it does not („Montag“), take `val said = sbMessages().dayDateWithYear(date)` and
  `SbDateTile(date, Modifier.semantics { contentDescription = said })`.
- `SbLetterTile("Kino")`: the first letter of a name in the icon tile; `sbFirstLetter(name)` for the `letter` of `SbPickTile`.
- `SbPickTile`, `SbPickGrid`: a key that names a choice and shows what is chosen, two in a row; a row whose word would
  break puts its two under each other, the other rows stay. A long formula („1W20+2W6+3“) breaks after its „+“ and leaves
  the tiles beside each other; every other value (a date, an address, an IBAN) stays whole while it fits a line. The
  chevron stands after the label, in a wide tile in the middle of its height. `letter = "K"` stands in the icon's place for
  a thing without an icon. A locked tile has only an edge and no chevron.
- `SbShareBar`: a bar 4 dp high; filled is what is left.
- `SbListRow`: a row with a value has its own arrangement, with the new last parameters `valueWord`, `metaEnd` and
  `share`. The value is 18 sp on the title's baseline, or under the title where both do not fit in one line; without a
  `share` `metaEnd` then follows it. The second line does the same with its end part, which keeps at least 12 dp from
  `meta` or stands under it. A value too long for a line of its own is drawn at 16 sp where that keeps it on one line. No
  chevron beside a value; the row is one TalkBack stop.
- `SbIconTile { … }`: the icon tile with a letter or a date in it. It follows the system's text size and grows from
  40 dp on.
- `SbSpur(meaning = …)`: the word that explains the number, beside it where both fit, else under it. Number, word and
  sentence are one TalkBack stop. A long value, a range of two amounts, goes down to 24 dp before it breaks.
- `SbTextField(selectAllOnFocus = true)`: the text is only a proposal („Scan 28.12.“); the focus selects it whole until the
  person has typed.
- `SbPhotoThumb(enabled = false)` keeps picture, words and a pale ⋮ in place while pages are saved.
- `Modifier.sbScrollFade(state)`: see step 14.
- `SbNavigationBar`, `SbAppFrame`: `haptics`, see step 11. `SbHaptics.tick()` is new.

**Every Android app: what looks or behaves differently**

- `SbNavigationBar`: 60 dp high, 16 dp from the window's edges; places at rest are quiet, in the rail of a wide window
  too. The fill glides to the chosen place. Beside the add action every key keeps 48 dp; there the words move a little
  when another place is chosen. Where the words do not fit beside it (320 dp), the add action stands above the bar with
  its words.
- `SbPrimaryAction`: 60 dp high, 56 in a window under 480 dp. When it stops waiting, the colour comes first and then the
  light.
- An icon stays beside words on two lines, in `SbPrimaryAction`, `SbSecondaryAction` and `SbDangerAction`. Icon and words of a
  filled `SbDangerAction` stand in its middle.
- `SbSecondaryAction` and `SbChips`: locked, they have no fill, only an edge, as `SbPickTile`. A busy `SbSecondaryAction`
  with an icon keeps its size and the place of its word.
- `SbTopBar`, `SbScreen`, `SbAppFrame` and `SbSideMenu` keep clear of the camera cutout at the side of the window too. The panes of
  `SbAppFrame` reach to the window's edges there, so the light of the main action no longer ends in a line at the system keys;
  a `topBar` of your own that is no `SbTopBar` pads itself for the sides now.
- `SbChoiceSheet`, `SbTimeSheet` and `SbSelectField`: the second tap of a double tap (300 ms) picks nothing in the sheet or menu that
  just opened, and does not close the sheet.
- `SbBottomSheet`, the sheets above, `SbConfirmDialog`, `SbUnsavedDialog`, `SbMenu` and `SbSideMenu`: the second tap of the
  double tap that closed one, or several at once, presses nothing in the window below or in the sheet or dialog that opens
  in its place (300 ms from the first; before, „Fertig“ in a sheet could press the main action under it). Scrolling,
  TalkBack and a keyboard work at once. Nothing to do; a Compose test does not see it, for its taps do not go through the
  window. A Robolectric test that taps through the window sees it only while the clock runs on from test to test: set
  back, the guard takes the tap for an old one and lets it through. It does not reach a menu that opens in its place,
  nor another activity that the tap starts.
- `SbTopBar` keeps clear of system keys at the side of the window; what scrolls under it fades out in its last 12 dp,
  or in less where two lines or large text leave less under its words.
- `SbScreen(backLocked = true)`: the sentence stands over the main action, so the content no longer moves down. It is left
  out where the busy action says the same words.
- `SbScreen` in a window lower than 480 dp: the main action stands beside `navigation`, with `secondaryAction` over it,
  where the places fit half the width.
- `SbScreen` with an `actionField`: the padding of the content holds the 32 dp fade above the field, so content that ends
  at the padding stays clear. The field stands 12 dp above the main action or the bar (was 24), and over the action's
  light, no longer under it. The greatest height it can take is the greatest height of its constraints (half the window
  less 24 dp); how much of that leaves your content whole, your app measures itself.
- The toast of such a screen stands above the field as before. Where a tall field (at least twice as high as the toast)
  would lift it into the upper half of the window, it stands over the end of the field, right above the main action. With
  the keyboard open it never covers the field.
- `SbToast` closes before `onAction` runs, so a message the action shows stays.
- `SbListRow` without a value: a lone chevron stands at the end of the content's edge and never takes a line of its own,
  also not at large text. In every row `meta` and `text` wrap at „ · “ without leaving the dot at a line's end. Choosing a
  row rearranges nothing: a `selected` title that misses its line only for its weight is drawn a little smaller.
- `SbGroup`, `sbGroupRow` and `sbTile` start 16 dp from the edge (was 12), `SbListHeader` and `SbListEnd` stand at 32 dp.
  The fill of a selected or pressed row follows the tile's corners.
- `SbIconTile` and `SbCallout(tile = false)` are visible on `surfaceRaised` in dark. A callout inside your own tile takes
  `tile = false`.
- `SbPhotoThumb`: the ⋮ stays at the name when only the lines below it are too long.
- `SbMetaList` puts the labels above their values where a value would wrap beside its label and takes one line below it (a
  date spelled out, whose year stood alone), or would take four lines and more and takes two below it.
- `SbMessages.dayDateWithYear`: a day that takes two lines breaks after the weekday, „Donnerstag, / 24. Dezember 2026“, in
  German and English. Where day, month and year do not fit one line either, the year goes under them („14. November /
  2025“); every wrapping text opens its no-break spaces so, from the end and only where the line needs it.
- `SbCalendar`: the month's name and the day's list keep the gutter on a narrow phone; with `agenda = false` the month
  stands in the middle of a wide place. Every month is as tall as one of six weeks and as the year's longest name, so in a
  sheet the arrows stay under the finger, and each of several quick taps counts.
- `SbBarChart`: where the values do not all fit, those above 0 go before noughts. Every label stays where the labels fit
  among themselves; else a bar beside the current one keeps its label where that fits, a little further from the current
  one's, in dark as in light. Where noughts are among the bars, the first bar keeps its label if it is above 0.
- `SbTextField` and the other fields: a field that is given the focus (a `FocusRequester`, Tab, TalkBack) has its cursor
  behind the text it holds, no longer before it, also when your app sets that text after an earlier visit or while the
  empty field has the focus. A tap places the cursor as before; a field one comes back to keeps a place the person chose. A
  line longer than its field shows its start again once the focus has left.
- `SbTextField`: a value that comes back up to half a second late (through a ViewModel) no longer replaces newer letters,
  also where your app changes it (capitals, digits only, a trimmed start). One that takes longer can still lose letters or
  mix them up: hold such a text in Compose state yourself. An edit you refuse (the value stays the old one) goes back, and what
  was typed after it stays: in the next frame where your `onValueChange` writes Compose state (`text = it`, a
  `mutableStateOf` of the ViewModel), half a second after the last key where the value comes from a flow, or where the
  field's very first edit is refused. Your `onValueChange` gets the letters after a refused one a second time, without it. The
  cursor stays at its letters when your app changes the text in the middle.
- Fields stand on `surface` with the `borderStrong` edge; segments, tabs, steps, code blocks, callouts inside a tile and
  feedback kinds stand on `symbolFill`; `SbDangerAction` stands on `choiceFill`. `SbControlColors.textField()` has a
  line under it.
- `SbWrapText`, and so a list row: a formula with a „+“ that is wider than its line breaks after that alone, no longer after a „-“.
- Progress bars, the loading ring, sliders and the seek bar fill in `barFill`; thumbs stay `placeFill`.
- `SbBottomSheet`: soft shadow and, in dark, a light upper edge; it opens and closes in 200 ms and does not move with
  reduced motion. The system's pale strip behind three-button navigation is off in its window. The window of your screens is
  the app's, see step 18.
- `SbMenu` and `SbToast` have the light upper edge in dark too; the menu's hairline is drawn in light only.
- `SbConfirmDialog`, `SbUnsavedDialog` and the toast have the blue shadow of the bar, the dialogs in dark its light upper
  edge too.
- `sbShowWholeOnFocus`: a part that still grows while the focus comes keeps its control in view.
- The sign of an amount in `SbSpur` keeps its place in a right-to-left layout („471,33 €“).
- `SbMessages.valueStruck` says „dropped“ in English (was „struck“), the word of dice games. For another word provide a
  table of your own: `LocalSbMessages provides sbMessages().copy(valueStruck = …)`.
- The checks A3 and A8 of `lint-android.sh` let `SbPrimaryAction(` pass in a file that opens an `SbBottomSheet(`: an input
  sheet has its own main action. On a screen it still goes through `SbScreen`.

**Every web product**

- `sb-list-row__value` shows the value at the end of a row large and in the text colour.
- `sb-icon-tile` holds a first letter too. A row with one puts its status under the text below 304 px, keeps one key at
  its end with any words above it, and at large text puts the tile above the words.
- `sb-stats` has 8 px between its columns, so three stats stand in a row at 320 px. `sb-list-end` after a list stands
  over the words of its rows.
- A locked chip, quiet key or key that deletes has no fill, only an edge.
- The bottom bar counts the gaps between its places when it fits the words.
- A key under the pointer mixes 10 % of the link blue into its own ground, pressed 18 %; the key that deletes 5 % and
  10 % of its red, so its word stays readable.

**Tokens**

- New: `symbol-fill`, `choice-fill`, `bar-fill`, `head-fill`.
- Other values: every ground and fill in dark, `control-fill` in light, the shadows, some dark colours of
  people, categories and charts. The light behind the main action is as it was.
- Removed: `number-size` and `number-line` (`--sb-x-sebaro-number-size` 60px and `--sb-x-sebaro-number-line` 66px,
  `numberSize` and `numberLine` in Kotlin), which no part used. Kotlin that names them no longer compiles; CSS falls back
  without a word: search for them, take `SbSpur` or `SbAnswer`, or write your own size.
- Sizes: main action and bar 60 (was 66), the line of the Spur 280 wide (was 240).

**Icons**

- Eight new: `basket`, `ticket`, `income`, `account`, `cash`, `transfer` and `backspace` (outline 24, `backspace`
  mirrors in RTL), and `pause` filled, the pair of the filled `play`; each with its Android drawable. `cash` is a
  banknote, `account` a card, `income` an arrow into an open ring; `download` stays the sign for loading a file.

## v5.0.3

The end of a long list on Android is readable. No renamed or removed token, class, attribute, key or signature; no
product needs a change of its code.

**What to do on Android**

- Draw your screenshots anew where one shows a list scrolled to its end.

**Every Android app**

- `SbListEnd`: over a bottom block it keeps the height of the block's fade (32 dp) free under itself. Scrolled to the
  end, the sentence stood in the fade and was hardly readable (seen on a Pixel 5 in a list of 60 rows).

## v5.0.2

A quieter light at the main action in dark. No renamed or removed token, class, attribute, key or signature; no
product needs a change of its code.

**What to do**

- Draw your screenshots anew where dark shows a main action. In light nothing changes.
- On the web, set `data-sb-light="calm"` at the main action of a start page: nothing presses there. The website starter
  has it now.

**Every product**

- The nine dark `light-*` colours are deep blue and weaker. The core of „ready“ had almost the colour of the action
  itself, so its edge blurred and it looked like neon; right beside the action it is now about a fifth as bright, on
  the phone too. „calm“ and „done“ and the light on the ground go down with it; the order of the three stays.

## v5.0.1

Small corrections of the new look. No renamed or removed token, class, attribute, key or signature; no product needs a
change of its code.

**What to do on Android**

- Draw your screenshots anew: chips, the calendar, callouts with a title, a failed main action, and at large text the
  list rows, the bar chart and the step bar look a little different. A test of your own that measures the height of a
  list row at large text or of a callout turns.
- The end of a list in your own words: „Das sind alle …“ instead of „Mehr … gibt es nicht.“, which sounds like a limit.
  The template and the starter say it so now; the sentences of a product are its own.

**Every Android app**

- `SbChips`, `SbCalendar`: the inner radius (12 dp) instead of the control's (17 dp). A short chosen word and the
  chosen day looked like an egg.
- `SbSteps`: two to four steps show their numbers too when the words have no room (the fields were empty).
- `SbBarChart`: at large text all labels are drawn a step smaller, down to their size at font scale 1.0, before one is
  left out. When even that does not hold them all, some are left out at the full size, as before.
- `SbListRow`: up to 4 dp more air above and below the words at large text. At font scale 1.0 nothing changes.
- `SbCallout`: 4 dp between a title and its text.
- `SbScreen` with a failed main action: in a wide window the action is as wide as the words it shows now, and at least
  360 dp (at most half the zone), so its sentence has room. The light of the ground shows around it without an edge;
  the tight light at the action itself is off until it is pressed again.

**What to do on the web**

- Nothing. A markup that still holds the „/“ between „DE“ and „EN“ may keep it; it is not shown. A least width set
  only so that a segmented control does not turn into a select may go.
- Draw your screenshots anew where a site header, a language switch or a step bar shows.

**Every web product**

- `sb-site-nav`, `sb-language-switch`, `sb-pagination`: the filled word is a tile 36 px high in its 48 px target, with
  the inner radius and more room at its sides. „Start“ and „DE“ looked like an egg. No „/“ between the languages.
- `sb-progress__steps`: two to four steps show their numbers in the short form. Under a head (`sb-progress__head`) the
  line below the bar names the step only, without „Schritt n von m“ a second time. A list that starts with
  `data-sb-fit="short"` (React `Steps` from five steps on) takes the long form at once where the words fit.
- `sb-segmented` with `sb-fit.js`: in a place only as wide as its content it no longer turns into a select.
- `sb-list-header` in a card, a dialog or a sheet stands over the words of the rows (16 px further in before).
- The light behind the main action stands behind it also when the page's footer follows the element around the action
  zone (`main`), not the zone itself. From 640 px on a `sb-container` with the main action does not cut its light.

## v5.0.0

A major release. First step (2026-12-22): the parts no product used and the bridges for binaries compiled earlier are
gone, on Android, in React and on the web. No product of the family needs a change of its code for this step; a copy
that names a removed pack needs its packs named anew. Everything named below stays readable in the release v4.4.0.

**First step, Android**

- The packs `table`, `diff` and `place` are gone. A copy that holds one of them updates with
  `node checks/update-copy.mjs --packs …` and the packs it still wants; without `--packs` the updater refuses.
- A product with its own `SbMessages` table takes these words out of it: `chartLess`, `chartMore`, `ratingLabel`,
  `ratingOf`, `ratingCount`, `diffAdded`, `diffRemoved`, `diffRegion`, `diffSum`, `placeOpenMap`, `tableSorted`,
  `docChanged`.

**Every Android app: removed parts, and what a product uses instead**

- `SbAvatar`, `SbAvatars`, `SbPerson`: the name as words, in `SbListRow` or a `Text`.
- `SbCategory`: the category's name as words, in the `meta` line of `SbListRow`.
- `SbMark`: `SbStatus` for a state; a hit in a text as a span of the app in the title weight.
- `SbRating`: the number in words („4,2 von 5“) in a `Text` or `SbStats`.
- `SbSignedNumber`: the number with its sign („+3“, „−12 %“) in a `Text`.
- `SbInputChips`: `SbListRow` per entry with the key that removes it, or `SbChips` for a choice.
- `SbMessageOverList`: `SbCallout` as the first entry of the list.
- `SbHistogram`, `SbDeviationChart`: `SbBarChart`, with the sign in the words of the value.
- `SbSortableTable`: a list of `SbListRow` with the order as a choice (`SbSegmented`, a menu) above it.
- `SbDiff`: `SbCodeBlock` with the signs + and − at the start of the lines.
- `SbDocTabs`: `SbTabs`. The React part `DocTabs` and `sb-doc-tabs` of a desktop window stay.
- `SbPlace`: the address in `SbListRow` with a link to the map.
- 43 declarations with `DeprecationLevel.HIDDEN`: overloads that only served code compiled against an older copy. The
  parts are compiled from source with the app, where such an overload is never chosen; the overload with every
  parameter stays and takes the same calls. Compile the app once after the update; nothing else is needed.

**First step, the web**

- The packs `table`, `calendar`, `media`, `diff` and `form` are gone; a copy that holds one of them updates with
  `--packs`. The pack `facts` holds only the rules of the data now (`facts/`: contract, schema, checker for the CI); it
  needs no other pack.
- A page that loads `sb-table.js`, `sb-chart.js`, `sb-calendar.js`, `sb-media.js`, `sb-form.js` or `sb-facts.js` takes
  the line out.

**React: removed files, and what a product uses instead**

- `Range.tsx`: `Field.tsx` with a number or a select; `Chips.tsx`: `Segmented.tsx` or `Choice.tsx`, or the classes
  `sb-chips` and `sb-chip`, which stay.
- `CodeBlock.tsx`: the markup of `sb-code`, which stays, copied by `sb-controls.js`.
- `Notes.tsx`: the markup of `sb-notes`, which stays, with `sb-notes.js`.
- `SortTable.tsx` with `sort.ts`: a plain `sb-table` in the order the page gives it.
- `Calendar.tsx` with `dates.ts`: `<input type="date">` in `Field.tsx`, or a list by day.
- `Heatmap.tsx`: a bar chart (`sb-chart__bars`) or a plain `sb-table`.
- `ClaimRow.tsx`: a `<details class="sb-details">` with the claim in its `<summary>`.

**Every web product: removed classes, and what a product uses instead**

- `sb-app-grid`, `sb-app-card`: `sb-app-list` with `sb-app-row`.
- `sb-form-result` and `sb-form.js`: the server's result page (POST, 303, GET); `sb-form-grid` and
  `sb-form-grid__message` stay.
- `sb-range`: `<input type="number">` or a select in `sb-field`.
- `sb-day-summary`: a paragraph with `sb-type-body-strong`.
- `sb-signed`: the number with its sign as text.
- `sb-heatmap`, `sb-scale-cell`, `sb-scale-legend`, `sb-chart__readout` and `sb-chart.js`: a bar chart or a table.
- `sb-sparkline`: the number alone, or a small `sb-chart`; `sb-goal-ring`: `sb-progress-ring` or `sb-progress`.
- `sb-table__sort`, the look of a sum row (`<tfoot>`) and `sb-table.js`: a plain `sb-table`; the sum as its last row.
- `sb-calendar` and `sb-calendar.js`: `<input type="date">`, or a list with `sb-list-header` per day.
- `sb-audio`, `sb-video` and `sb-media.js`: `<audio controls>` and `<video controls>` of the browser.
- `sb-diff`: `sb-code` with the signs + and − at the start of the lines.
- `sb-place`: the address as text with a link to the map.
- `sb-code-inline`: `<code>`; `sb-kbd`: `<kbd>`. Both elements keep their look.
- `sb-claims-block`, `sb-claim-rows`, `sb-claim-row`: `<details class="sb-details">`; `sb-claim-list`: a list in
  `sb-prose`.
- `sb-check-list`, `sb-check-list-block`, `sb-check-state`, `sb-check-summary`: `sb-list` with `sb-status`.
- `sb-facts-line`, `sb-facts__device`, `sb-facts-closing`: a paragraph or `sb-meta-list`; `sb-stale-notice`:
  `sb-callout`. The facts are rendered at build time; `sb-facts.js` is gone.
- `checks/lint-web.sh` L2 and L4 no longer except `sb-diff__line` and `sb-range`, `lint-android.sh` A5 no longer
  `SbDiff.kt`; `checks/sb-colour-count.js` counts their colours as colours without a role.

**Second step: the new look.** One blue for the family instead of lime and cobalt, areas instead of lines, and a light
behind the main action that says „it goes on here“. The rules are the Blueprint's (release 6). Colours, shapes and
parts come with the copy; what a product changes in its own code:

**What to do on Android**

- **The bar** (`SbAppFrame`): two or three places and „Menü“. Pass `onMenu` and show `SbSideMenu` with what the bar does
  not hold: further places, settings, about. `selectedIndex = -1` while such a place is open. Four places or one stop
  the app with a message.
- **The add action**: `SbPrimaryActionModel(add = true)` stands beside the bar as a symbol; in a wide window and at
  large text it shows its words. An action that cannot run yet: `waiting = true`, with what is missing as its `text`
  („Erst Betrag eingeben“). Its strength is `light`: `Calm` while nothing presses, `Ready` as the standard.
- **After saving a new entry** go back where the person came from and give that place's add action
  `SbActionState.Done` for `x.primaryActionDoneDwell` ms: the „+“ becomes a check in the strongest light. A toast names
  what was saved. A form that starts with one value gives it the focus, and the field stands first.
- **Deleting**: one entry goes at once, with a toast and „Rückgängig“ that brings back all of it, links and attachments
  too. `SbConfirmDialog` stays for several entries, a full container, all data, an account and a restore that
  overwrites. The toast stands 10 s, with TalkBack until it is closed.
- **Lists**: rows that belong together stand in `SbGroup`, in a lazy list each with `Modifier.sbGroupRow(index, count)`.
  Rows draw no lines. `SbListHeader` starts at 28 dp, over the words of the rows.
- **`SbMetaList` and `SbStats`** stand on a tile of their own; inside a card or a sheet pass `tile = false`.
- **`SbProductArea` → `SbSpur`**: the number, and under it a line only where the app says „x of y“ (`share`); without
  `share` no line. It is the only place of the app colour in a view.
- **`SbStart(ready, product) { … }`**: no colours and no symbol of its own any more.
- **The tone is gone**: `SebaroTone`, `SbToneChoice`, the `tone` of the theme and `sebaroColors(tone, dark)`. Read a
  stored tone no more; nothing else is needed.
- **Settings gain two switches**: the light of the main action and the side for the left hand (`SbAppearance.light`,
  `.leftHand`).
- `sbCurrentEdge` and the 45° edge are gone: what is current is filled (`placeFill`, `onPlaceFill`). The same fill
  says chosen and on: `SbIconToggle`, `SbSwitchRow`, `SbCheckRow`, the radio rows, `SbSlider`, `SbValueTile`,
  `SbSideMenu`. An own icon or text colour inside such a part goes out. An own control takes its colours from
  `SbControlColors`.
- **`SbCallout`** stands on a tile of its own; inside a card, an `SbGroup` or a sheet pass `tile = false`.
- **`SbTimelineEntry` and `SbTimeRow`** draw no line unless told (`hairline = false` is the standard now) and stand in
  an `SbGroup`. `SbClaimRows` and `SbCheckList` bring their tile: take an own card around them out.
- **A key beside the main action** (`secondaryAction` of `SbScreen`, „Abbrechen“ of a busy action) takes the action's
  height and a lighter fill by itself: take an own colour or height out.
- `SbTemplateHairline` of the sample templates is gone: an app that copied a template puts the rows in `SbGroup`.
- **A list row keeps its chevron or ⋮ at the end** also where its value stands under its title. An app does nothing for it.
- **A word with a hyphen** ("Akku-Optimierung") that is wider than its line breaks after the hyphen, no longer in the
  middle of a word. An app that put a zero-width space there can remove it.
- **The medium widget** has no lines between its rows any more.
- **A title of several lines** in the top bar keeps 8 dp to the top and bottom.
- **The recorder's delete key** says "Delete" without dots: it deletes at once, with "Undo".
- **A secondary action that stands alone in a wide window** is as wide as its words, at most half the window.
- **A locked chosen row keeps its check**: `SbCheckRow(checked = true, enabled = false)` showed an empty box in light. A
  product that calls Material's `Checkbox` itself with `enabled` passes it on: `SbControlColors.checkbox(enabled)`.
- **A field's help beside its counter** keeps its words whole at large text: the counter goes below when a word has no
  room.
- **Small pictures keep their corners**: a page in the camera's strip and a narrow picture tile round at most a quarter
  of their shorter side.
- **A long question fades into its own card**, no longer into the page's ground.
- **A menu has an edge** and the lighter ground of the bar, so it stands out over a tile. An app does nothing for it.
- **The light on a phone** reaches about half as far and is weaker than in a wide window, and an `add` action beside the
  bar stays calm until it is done. An app does nothing for it.

**What to do on the web**

- **The bar** of an app holds two or three places and „Menü“ (`AppFrame` with `onMenu`, `SideMenu.tsx`, `sb-side-menu`).
  A website and a process keep their navigation on top; a process shows its phases there (`sb-steps`, a filled track).
- **`sb-product-area` → `sb-spur`**, with the rule above.
- **The footer** stays last. `sb-fit.js` keeps the light behind the action; the bottom block and what follows it are
  children of the `sb-view`.
- **The tone is gone**: `sb-tone.js`, `data-sb-tone` and its choice. Take the script and the attribute out.
- `data-sb-light="off"` and `data-sb-hand="left"` on the root carry the two new choices.
- **In a window under 600 px** the light reaches about half as far and is weaker, as on Android. A site does nothing for it.
- A line between `sb-section`s, between the rows of `sb-list`, `sb-meta-list`, `sb-stats`, `sb-faq`, `sb-changelog`,
  `sb-timeline` and `sb-app-list` is gone; each stands on a tile, in an app list every app on its own. In a card, a
  dialog, a sheet, a menu or a pane of a window the last two have no tile of their own.
- **Chosen, current and on are filled** in `place-fill`: rows of a tree, a window and a palette, tabs, the table of
  contents, `sb-icon-button` with `aria-pressed="true"`, checkbox, radio and switch. An own colour of an icon, a
  number or a mark inside them becomes `on-place-fill`. The open entry of a list beside its detail keeps the quiet
  `control-fill`.
- **`sb-table-wrap`, `sb-pager`, `sb-callout`** stand on a tile of their own: take an own card, frame or line around
  them out.
- **At large text on a phone** (a `sb-view--wide` below 19em) the action alone stays at the foot; its sentence and the Spur
  run with the content. Own CSS that made the bottom block lower there goes out. A failure and a toast hold the block.
- **A key beside `sb-primary-action`** gets the action's height and a lighter fill from the copy.
- An action that waits: `data-sb-waiting`; calm light: `data-sb-light="calm"`; done: `data-sb-light="done"`.

**Tokens**

- New: `control-fill`, `place-fill`, `on-place-fill`, `track`, `outline-hidden`, the `light-*` colours, `--sb-ground-*`,
  `--sb-product-track` and `--sb-tile-<group>-track`, `--sb-x-sebaro-{light,fade,number,shape,track,primary-action}-*`.
- Gone: `layer-line`, `primary-action-outline`, `danger-bevel`, `--sb-product-tile`, `--sb-product-glyph`,
  `--sb-tile-<group>` and `--sb-tile-<group>-glyph`, `--sb-tile-foot-*`, the group `system`.
- `chart.bar-current` is `place-fill`. `hover-fill` and `pressed-fill` are bluer, so they show on a tile and on the
  ground.

**The app's icon and product files**

- Every icon is blue with one part in the colour of its group. In `sebaro.product.json` that part of the glyph carries
  `"part": "accent"`. Without it the kit draws an all white sign. Then run `product_kit.py build --render`; the store
  pictures follow from it.
- The ground in an inline tile has an id per product, `sb-ground-<product id>`: two products on one page no longer share
  one. A page that renamed the id itself takes that out.
- An app without its own icon ground falls back to the family's.

**The words**

- „Bleibt auf diesem Gerät“ leaves the views. It stands in „Über“ and in the data section of the settings. In a view
  stands only where data goes when it leaves the device.

## v4.5.0

Never released on its own; it comes with v5.0.0.

A minor release: gaps the fourth app round found in two Android parts. The camera's key „Optionen“ moves from the head
into the finder's row and the options row no longer stands where anything scrolls with it (D178, addition of
2026-12-21); a list row's value that wraps does so beside its keys, which stay at the row's end; and a list can decide
once for all its rows where their end parts stand (new `SbListArrangement`). No renamed or removed token, string key or
signature.

Web: nothing changes. A web list is already one container (`sb-list`) whose rows all move their end parts under the
text at the same width.

**What to do on Android**

- A camera screen that passes its own controls as `options` (a chip „Automatisch“, a countdown ring) and still has a
  rule of its own that hides them in a low window drops that rule (D178). A test of your own that finds the key
  „Optionen“ in the head, or expects the head's title in a second row beside it, turns: the key stands at the end of
  the finder's row („Blatt erkannt“), and the head, the preview, „Fertig (n)“ and the capture action stand as without
  options. Draw your camera pictures anew: in landscape at the usual font size a window lower than 360 dp shows the
  key instead of the row.
- A list whose app measured its rows itself to decide whether a value fits at the end (and put the value elsewhere,
  in `meta` or `text`, in every row once one did not fit) drops that measuring: wrap the list (the Column or the
  LazyColumn of its rows) in `SbListArrangement { … }` and pass the value as `value` in every row. Once one row needs
  its end part under its title, all rows of the list put it there. In a LazyColumn the list decides from the rows it
  has shown: it turns at most once, when such a row first scrolls into view; an app that knows the answer passes
  `SbListArrangement(endBelow = true)`.
- A row whose app kept a long word result out of `value` (in `text`), because the value wrapped over the whole width
  and its trail button stood alone under it, passes it as `value` again: it now wraps beside the trail. Draw the
  pictures of such rows anew.

**Every Android app**

- `SbCameraFrame(options = …)` (D178, addition): where the options row has no room, the key „Optionen“ (glyph
  `settings`, 48 dp) stands at the end of the finder's row, no longer at the end of the head; the row keeps the
  finder's height and the key's 48 dp reach into the gaps around it (never into „Fertig“). The head stays as without
  options, so the flash keeps its word and the title its row as there. The finder's row stands whenever options can
  (permission granted and the camera available), so the key always has its place; where the controls scroll even
  without options (320 × 320 dp at 200 %), it scrolls with them. The options row stands only where nothing scrolls
  with it, not even by a pixel (v4.4.0 let 4 dp pass). Unchanged: the form stays while the window keeps its size.
- `SbListRow`: while the end part (status, value, trail, menu, chevron) fits in one line it draws as before. Where it
  does not, the status and the value wrap in the width beside the trail, the menu and the chevron, which stay in one
  line at the end, centred on the value (v4.4.0: the value wrapped over the whole width and the keys stood alone in a
  line under it, at the start). Where the value would keep less than about six characters' width there, everything
  wraps as before.
- `SbListArrangement(endBelow: Boolean? = null, content)`, new: one arrangement for the rows of one list (the owner's
  rule of 2026-11-01). Null decides from the rows, true or false sets it. It lays out nothing itself; rows outside it
  decide alone, as before.

## v4.4.0

A minor release: gaps the third app round found in the Android and web parts. A colon is a sign a long token breaks
after; the value at the end of a list row wraps instead of being cut; a top bar's title that fits keeps its full size;
and the camera's options go behind a key „Optionen“ where their row has no room (D178). One new word with a default
value (`SbMessages.cameraOptions`); no renamed or removed token, string key or signature.

Web: `sb-fit.js` breaks a long token after „:“ as after - . _ / @ +, never between two digits. No renamed or removed
token, class, attribute, message key or signature.

**What to do on Android**

- A camera screen with its own rule that hides its options row in a low window or in landscape at large text (one
  that measures the window or the preview slot) drops that rule and always passes the row as `options`: the frame now
  moves it behind the key „Optionen“ where it has no room (D178). A test of your own that expects the row there, or
  the flash key with its word beside it, turns: the option is reached by „Optionen“ at the end of the head, then in
  the sheet „Optionen“; the flash key may show only its glyph there.
- A list row whose app moved a long value into `text`, or shortened it, because `value` did not wrap (a long word
  result, a dice formula, an IBAN) may pass it as `value` again. Draw the pictures of such rows anew.
- Draw your screenshots anew where a list row, a callout or another wrapping text holds a token with a colon that is
  wider than its line (a Maven coordinate „androidx.customview:poolingcontainer“ in the licenses), and where a top
  bar's title at large text was drawn a step smaller though it fit („Gesundheitshinweis“ at 200 % in 360 dp is back at
  its full size). A test that expects the smaller size or the old line ends turns.
- A product with its own `SbMessages` table (a third language) may set `cameraOptions`; without it the word is the
  German „Optionen“.

**Every Android app**

- `SbWrapText`, `SbListRow`, `sbWidestPiece`, `sbFileName`: „:“ is a sign a token breaks after, with the rules of the
  others (not after its last character, not inside a run of signs, not after those a token begins with) and never
  between two digits, so „07:30“ and „16:9“ stay whole. A run with a colon between two characters that are not both
  digits is a token („androidx.customview:poolingcontainer“, „Ende:17“); a token that fits its line stays whole, as
  before. At 200 % in 360 dp the coordinate breaks after „customview:“ (was inside „customview:poolingcontainer“).
  „https://“ breaks as before, after the two slashes.
- `SbListRow(value = …)`: a value wider than the row wraps at its spaces and after - . _ / @ + :, a word alone wider
  than the line is hyphenated as in every `SbWrapText` (D99 (1)); it is never cut (was one line, cut at the row's
  end). A value that fits draws in one line as before.
- `SbTopBar`: a title word that the line breaker lays out whole in the bar's line keeps its full size, also when its
  width rounded up is a pixel over the line (v4.3.0 drew it a step, 0.5 dp, smaller: „Gesundheitshinweis“ at 200 % in
  360 dp). A word that does not fit is drawn smaller as in v4.3.0.
- `SbCameraFrame(options = …)` (D178): the row stands under the preview only while the controls with it fit above a
  preview of 96 dp without scrolling (upright) or the side bar does not scroll (landscape); over by up to 4 dp does
  not count. Else the frame shows the key „Optionen“ / „Options“ (glyph `settings`, 48 dp) at the end of the head,
  after the app's actions and the flash, and the key opens the same row in a bottom sheet titled „Optionen“; the
  capture action and „Fertig (n)“ stand as without options. The form stays while the window keeps its size; a window
  of another size tries the row again. In the head the flash gives up its word first (D141). In landscape at 200 %
  in a low window „Fertig“ is still only as far in view as without options (unchanged, D176 (2)).
- `SbMessages.cameraOptions`: „Optionen“ / „Options“, new with a default value.

**What to do on the web**

- Draw pictures anew where a long token with a colon breaks at large text or in a narrow column (a Maven coordinate,
  „Ende:17“): it now gets a `<wbr data-sb-fit-wbr>` after the colon („androidx.“ / „customview:“ / …). A test that
  expects the old lines turns.

**Every web product**

- `sb-fit.js`, tokens: „:“ between two characters that are not both digits makes a run a token, and a token the
  browser had to break gets a `<wbr data-sb-fit-wbr>` after each - . _ / @ + : where a file name may break, never at a
  colon between two digits („07:30“ in „2026-12-21T07:30:15+01:00“ stays whole).

## v4.3.0

A minor release: gaps the second app round found in the Android and web parts (owner's decision D177 (3)). Whole words in
the app frame's rail and in the top bar's title, as `SbNavigationBar` since v4.1.0; long tokens (web address, path,
mail address, file name, dice formula, IBAN) are measured and broken at their signs; the end part of a list row may
wrap; US English in `SbMessages.En` and in the English start resources; and `SbCameraFrame` gets an `options` place in
the light bar. One new parameter with a default value; no renamed or removed token, string key or signature.

Web: the web app starter loads `sb-fit.js`, and `sb-fit.js` measures what a script or a framework adds or changes
after the load; a long web address, mail address, file name or dice formula breaks only after - . _ / @ +, without a
hyphen, as `SbListRow` and `sbFileName` do on Android; a dialog's failure reads „Fehler:“ / „Error:“ with the filled
glyph, as the failure line since v4.2.0. One new attribute (`data-sb-fit-framework`) and one new CSS rule; no renamed
or removed token, class, attribute, message key or signature.

**What to do on Android**

- Draw your screenshots anew where a screen has the app frame (from 840 dp) with a long rail word, a top bar with a
  long title at large text, a list row whose title holds a long token, or an English „Licences“, „Greyscale“ or
  „Cancelling …“. A test of your own that expects the old forms turns with them:
  - a hyphenated rail word („Rücksendun-gen“, „Einstel-lungen“) or top bar title („Wiederherstel-lung“);
  - a fixed rail width of 96 dp (it is now 96 dp or more, see below);
  - „Greyscale“ (now „Grayscale“), „Cancelling …“ (now „Canceling …“), „Licences“ (now „Licenses“).
- A camera screen that puts an own control for taking pictures (a chip „Automatisch“, a countdown) into the `preview`
  slot moves it to the new `options` place: `SbCameraFrame(…, options = { SbChips(…) }, preview = …)`. It stands under
  the picture in the light bar, above the finder state, and follows the app's mode (D176 (1): only the preview is
  dark). The preview slot keeps only the picture and what draws on it (the found sheet's edges).
- A product that wrote its own English start words from the starter (`about_licenses`, `licenses_title`,
  `licenses_text`, `licenses_unknown`, `licenses_own`) takes the US forms „Licenses“, „License text“, „License not
  stated“, „Own license“.

**Every Android app**

- `SbAppFrame`, rail (from 840 dp): the rule of the bottom bar (D175 (1)). The rail is 96 dp while every word fits
  whole; else it takes the width of its widest word at its size at font scale 1.0 plus 4 dp at each side, up to
  128 dp („Rücksendungen“ takes about 101 dp). At a larger font scale all words of the rail are drawn a step
  (0.5 dp) smaller until they fit, never below their size at font scale 1.0, and there the room at each side may drop
  to 2 dp. Only a word that does not fit then either is still hyphenated (D99 (1)). Words are measured at the current
  item's weight, so the rail does not change when another item is chosen. The panes beside it are as much narrower.
- `SbTopBar`: a title word that does not fit the bar's width is first given its own line, then drawn a step (0.5 dp)
  smaller, down to its size at font scale 1.0; only then is it hyphenated. „Wiederherstellung“ at 200 % text in
  320 dp now stands whole (was „Wiederherstel-lung“). A title that fits keeps its size.
- `SbListRow`, `SbWrapText`, `sbWidestWord`: a token of signs (a word with `/`, `@`, `+` or `_`, a `.` inside or a `-`
  beside a digit) that is wider than its line may break after `/ . - _ @ +`, and an IBAN after every group of four.
  A row measures such a title by its pieces, so at 100 % text the menu or the state stays beside a web address, a
  path, a mail address, a file name or a dice formula („1W20+2W6+1W4+3“) instead of moving under it; at 200 % the
  token breaks after its signs, not inside a piece. A token that fits its line stays whole, so identifiers („DAT-02“,
  „1.4.0“) never break (D80). TalkBack still reads the title as one text.
- `SbListRow`, end part: when the end part (state, value, chevron) moves under the text, it now wraps as well, so at
  200 % text „Mögliche Dublette −890,00 € >“ is no longer cut at the right edge.
- `sbFileName`: a marked file name now also breaks after „@“ and „+“ (D101 (6)); never before them, so „+49“ stays
  whole.
- `SbMessages.En` in US English: `filterGrayscale` „Grayscale“ (was „Greyscale“), `cancelling` „Canceling …“ (was
  „Cancelling …“). The English start resources (`sb_tpl_about_rows`) say „Licenses“, the Android starter's settings
  module „Licenses“, „License text“, „License not stated“, „Own license“.
- `SbCameraFrame`: new parameter `options: (@Composable RowScope.() -> Unit)? = null`, before `preview`. It is drawn
  only while the camera is allowed, in a row under the picture above the finder state (portrait) or in the side bar
  (landscape). The older overloads stay and pass no options.

**What to do on the web**

- A web app from the starter `webapp-vite` (a React app): take the three lines of the starter into the product.
  `index.html`: `data-sb-fit-framework` on `<body>` and, after `sb-feedback.js`,
  `<script src="/sebaro/js/sb-fit.js" vite-ignore></script>`; `vite.config.ts`: the line
  `"sebaro/js/sb-fit.js": "src/sebaro/js/sb-fit.js"` in `SERVED`. Then draw your screenshots at large text anew: the
  bottom navigation keeps whole words („Einstellungen“ beside „Heute“, drawn smaller, as in every other product since
  v4.2.0), steps take their short form, a segmented control at 200 % shows its select, and a word wider than its line
  alone is hyphenated. A test of your own that expects the old forms turns with them (a hyphenated „Einstel-lungen“, a
  radio of a segmented control clicked at 200 % text: choose in the select there).
- Any other page that loads `sb-fit.js` and whose markup a framework renders and keeps (React, also the desktop
  window and the browser extension, should they load it): put `data-sb-fit-framework` on the element the framework
  renders into, or on `<body>`. Without it `sb-fit.js` may split or move a text node the framework holds, and the
  framework later writes beside it (a word twice) or fails to remove it (an error). A static page (Astro, the demo
  pages) needs nothing.
- A script of your own that replaced parts or words and called `sbFit.refresh()` may keep the call; it is no longer
  needed.
- Draw pictures anew where a long web address, mail address, file name or formula breaks at large text or in a narrow
  column (a list row's title, a paragraph): it now breaks after „.“, „_“, „@“, „+“, „/“ or „-“ and never carries a
  hyphen („vorname.“ / „nachname@“ / „beispiel-“ / „verein.de“; was „vorname.nach-“ / „name@beispiel-“), and the dot
  of a short extension stays with it („Dezember.pdf“). A test that expects the old lines turns.
- A dialog without a field whose failure your product writes into `.sb-dialog__message`: the filled glyph
  `error--filled-16` (was `error--16`), then one `<span>` with `<strong>Fehler:</strong>` / `<strong>Error:</strong>`
  and the reason, as in the action zone: `<svg class="sb-icon sb-icon--16" aria-hidden="true" focusable="false"><use
  href="#error--filled-16"/></svg><span><strong>Fehler:</strong> Export hat nicht geklappt. …</span>`, its „Details“
  after the span as before. The stylesheet draws the word in the body-strong weight. A test that reads the sentence by
  exact text matches a part or the new whole. The React `Dialog` writes no failure; nothing changes there.

**Every web product**

- `sb-fit.js` (D177 (3)): besides a change of size, the theme, the tone, the fonts and `sbFit.refresh()`, it now
  answers a change of the page (MutationObserver on the body: added or removed nodes and changed text). A part that
  comes in later (a view a framework renders after a change of route) is measured and watched for its size once it is
  there, a part whose words change (another language) is measured again, and the words of the changed element get
  the hyphen rule (D101 (9)). What the script changes itself is not counted, so it never measures in a loop. Before,
  a part added after the load kept its wide form until the window's size or the theme changed.
- `sb-fit.js`, inside `[data-sb-fit-framework]`: a text node is split or wrapped only where it is the only child of
  its element and that element is no flex or grid box (React then sets the element's whole text and never meets the
  pieces); a word in mixed content or straight in a flex box there („<b>Achtung</b>
  Donaudampfschifffahrtsgesellschaft“, a button's own text beside its glyph) is not hyphenated and breaks without a
  hyphen, and no node of the framework is moved or taken away. Put a word that should take a hyphen into an element
  of its own (`<span>{word}</span>`). On every page: when another hand writes into a text node the script had split,
  or takes it away, the pieces the script had split off go with it, so no word stands twice. Outside the mark
  nothing else changes.
- `sb-fit.js`, tokens: a run without a space that holds „.“, „_“, „@“ or „+“ between two characters (a web address,
  a mail address, a file name, a path with a dot, „1W20+2W6“) and that the browser had to break gets a
  `<wbr data-sb-fit-wbr>` after each - . _ / @ + where a file name may break (not after its last character, not inside
  a run of them, not after those it begins with, not after the dot of an extension of one to four letters or digits)
  and never a hyphen span; only a piece wider than its line alone breaks inside, without a hyphen. A word without
  these characters (an IBAN written without spaces, „kompakt/komfortabel“) is handled as before. `.sb-file-name`,
  `code` and the other names of D101 (6) stay untouched, as before. On the web a list row's end part already stood
  beside a long title (the row's container query does not measure words), so only the breaks change.
- `.sb-dialog__message`: `strong` in it takes the body-strong weight (S13, as `.sb-primary-action-bar__message`); the
  components page shows the failure with the filled glyph and „Fehler:“.
- Starter `webapp-vite`: loads `sb-fit.js` (`index.html`, `vite.config.ts`) with `data-sb-fit-framework` on the body.
  At 390 px and 100 %, at 1440 px and at 1440 px with 200 % its screens are the same with and without the script
  (all 41 pictures of `tests/screens.spec.ts` byte-equal); at 360 px and 200 % the bar reads „Übersicht · Einträge · Einstellungen“ whole
  (was „Einstel-lungen“ on two lines). Its new test `tests/fit.spec.ts` holds both: the bar that comes with a change of
  route and of language, and a hyphenated heading that React rewrites.
- Starters `webapp-vite`, `browser-extension` and `desktop-tauri`: US English in their English word files:
  „Licenses“, „All license texts as a text file“, „Licenses of the software it contains“, „License“, „License texts“
  (were „Licences“, „licence“). A product from a starter changes the same words in its `en.json` (the keys stay); a
  test that reads „Licences“ turns. The sample facts `shared/facts/studio.json` call their check „Licenses“.

## v4.2.0

A minor release: the web parts say what the Android parts say since v4.1.0 (owner's decision of 2026-12-20, D176
(3)). Whole words instead of a hyphen in the bottom navigation and the steps; the check summary of `sb-facts.js`
counts checks; „Fehler:“ before the reason of a failed action in `sb-form.js`, `sb-controls.js` and `sb-feedback.js`;
English times in 24 h; and a detail's secondary action alone stands at the start of a wide app frame's zone, as
`SbScreen` does. New attribute values, custom properties and message keys; no renamed or removed token, class,
attribute or signature. Web only: the Android parts are unchanged.

**What to do**

- Draw your screenshots anew where a page has `.sb-bottom-nav` with a long word (four or five destinations, a narrow
  window, large text), `.sb-progress__steps` with a long or two-line step word, a failed form or action, or a check
  summary. A test of your own that expects the old forms turns with them:
  - a hyphenated „Einstel-lungen“ (a `span.sb-hyphenate` in a navigation word), or a step word with a hyphen;
  - „4 bestanden“, „1 offen“ (now „4 Prüfungen bestanden“, „1 Prüfung offen“ / „4 checks passed“, „1 check open“);
  - a failure sentence by exact text: `p.sb-form-grid__message`, `.sb-primary-action-bar__message` and
    `.sb-feedback__message` now read „Fehler: <reason>“ / „Error: <reason>“; match a part or the whole new text;
  - an English time of sending („Oct 24, 2026, 3:07 PM“ is now „Oct 24, 2026, 15:07“).
- An own message table for a further language (`window.sbMessages`, D87) gives the new keys their words, else they
  are German: `"sb-facts"` `checkCountOne` and `checkCountMany` („{n} Prüfung {state}“, „{n} Prüfungen {state}“),
  `"sb-form"`, `"sb-controls"` and `"sb-feedback"` `error` („Fehler“; the script adds the colon).
- A failure line your product writes itself (as the desktop starter's `ActionZone.tsx` does) gets the same form: the
  filled glyph `error--filled-16`, then one `<span>` with `<strong>Fehler:</strong>` and the reason. The starter shows
  it (`zone.error` in its word files). A reason of your own that already starts with „Fehler:“ loses that word in the
  three scripts, so it is not said twice.
- `.sb-bottom-nav` now changes its form from its width, as `.sb-progress__steps` already did: while a word does not fit
  an equal share, sb-fit.js sets `data-sb-fit="words"`, the bar is a flex row and each item carries
  `--sb-nav-need`. Do not style the bar's `display` or the items' `flex` yourself; a script of your own that replaces
  the items calls `sbFit.refresh()`.
- A web app or desktop window with a detail whose zone holds only a secondary action: from 840 px of the frame the key
  now stands at the start of the zone, no longer at its end. Look at your wide pictures; a test that expects it at the
  end turns around. With a state sentence beside it nothing changes.

**Every web product**

- Bottom navigation (with `sb-fit.js`, as `SbNavigationBar`): while every word fits whole into an equal share of the
  bar, nothing changes. Else each item gets the room of its widest word, 4 px at each side and at least the 48 px
  target, and the rest of the width is shared equally: „Einstellungen“ beside „Heute“ stays whole. When even that does
  not hold the words (large text), all words of the bar are drawn a step smaller, never below their size at 100 %
  text (12 px), and there the room at each side may drop to 2 px. Only a word that does not fit then either is still
  hyphenated (D99 (1)). The words are measured at the current item's weight, so the bar does not change when another
  item is chosen. At 360 px and 200 % text the four words of a bar now stand whole on one line each, at 18.5 px (were
  24 px, „Einstel-lungen“ on two lines). The rail of an app frame (from 840 px) is unchanged. Without the script the
  items share the width equally as before.
- Steps (with `sb-fit.js`, as `SbSteps`, two to four steps): a done step's check is counted as the step draws it,
  beside the word on one line or on a line of its own above it, and a word must fit its column whole. A step word that
  would take a hyphen, or a third line with its check, now moves the steps to the form of D101 (2): every bar and check
  stays and only the current step's word stands under the bars. Four steps with „Erinnerung“ and three steps with
  „Gewohnheit“ at 130 % text in 360 px take that form now (they were hyphenated).
- `sb-facts.js`, check summary (`data-sb-render="check-summary"`): „4 Prüfungen bestanden“, „1 Prüfung offen“ /
  „4 checks passed“, „1 check open“ (was „4 bestanden“).
- `sb-form.js`, `sb-controls.js` (`[data-sb-demo-progress]`) and `sb-feedback.js`: the sentence of a failure is glyph
  plus word (Blueprint checklist S13), as `SbPrimaryActionBar`: the filled error glyph (was the outline one), then one
  span with „Fehler:“ / „Error:“ in the body-strong weight before the reason, so a screen reader reads both in one go
  („Fehler: Senden hat nicht geklappt. …“).
- `sb-form.js`, `[data-sb-echo-time]`: the time is 24 h in every language (`hourCycle: "h23"`); English dates stay US
  English, month before day („Oct 24, 2026, 15:07“). `sb-calendar.js` and the React `Calendar` write no time and
  already write US English dates for „en“; nothing changes there.
- App frame (`.sb-app-frame`, from 840 px): a secondary action alone in a pane's zone (no primary action, no state
  sentence, no failure) stands at the start of the zone (checklist S08, as `SbScreen` since v4.1.0); beside a sentence
  the sentence keeps the start and the key the end, as before.
- Starter `desktop-tauri`: the failure line of its action zone reads „Fehler: <reason>“ with the filled glyph.

## v4.1.0

A minor release: the parts that gave the same finding in several apps of the v4 round are fixed once, in the part
(owner's decision of 2026-12-19, D175 (1)). Whole words in the bottom navigation, the steps and a list row; a notice
for an empty widget and a unit that stays beside its number; „Fehler:“ before the reason of a failed action; the check
summary counts checks; US English dates; only the camera's picture is dark, its permission stands at the start; a
secondary action alone stands at the start when wide. New functions, a new layout and a new `SbMessages` field with a
default; no renamed or removed token, class or signature. Android only: the web parts are unchanged.

**What to do**

- Draw your render and store pictures anew where a screen has `SbNavigationBar` with a long word (four or five
  destinations, or any bar at large text), `SbSteps` with a long or two-line step word, or `SbListRow` with a status,
  value, trail, menu or chevron beside a long name. A test of your own that expects the old forms (a hyphenated
  „Einstel-lungen“, a word under each step, the status beside the name) turns with it.
- `SbNavigationBar` now chooses its form from its width (a `BoxWithConstraints`), as `SbSteps` already did: it can no
  longer stand in a parent that asks for intrinsic sizes (`Modifier.width(IntrinsicSize.Min)` and the like). No part
  of sebaro does that; an app of its own that does gets an exception at the first layout.
- Widget: a small or medium widget whose thing is gone or not chosen yet („Gelöscht“, „Noch leer“) builds its views
  with the new `sbWidgetSmallNotice(context, word, sentence, description, onPress, options)` or
  `sbWidgetMediumNotice(context, title, word, sentence, description, onPress, options)` instead of `sbWidgetSmall` with
  an empty number and the word as its unit. Keep the word short (one or two words) and the sentence a short
  instruction („Termin wählen“ / „Pick an event“); the long form goes into `description`. Draw the notice in your
  widget test at font scale 1.3 and in the smallest 2 × 1 cell (110 × 40 dp).
- Look at your widget pictures with a long number and a unit (a balance, a duration „7 h 30“ „min“): the unit now
  stays and the number shrinks beside it. Draw them anew.
- Look at the pictures of each failed primary action: its sentence starts with „Fehler:“ / „Error:“ beside the filled
  error glyph and may take one more line at large text. A test of your own that looks for the sentence with exact text
  (`hasText(reason)` without `substring = true`) finds „Fehler: <reason>“ now; match a part or the whole new text.
- A sentence of your own that already starts with „Fehler: …“ in `SbActionState.Failed(reason, …)` drops that word.
- English: dates of the English table are US English now. A test or a stored expectation of your own with
  „21 November 2026“, „21 Oct“ or „24 Oct 2026“ turns to „November 21, 2026“, „Oct 21“, „Oct 24, 2026“. Your own
  English date strings follow the same order (month before day; 24 h times stay).
- An own `SbMessages` table for a further language gives `checkCount` its words (the default is German).
- A camera app (`SbCameraFrame`): the frame now draws only its preview dark. Draw your camera's render and store
  pictures anew in the light mode: top bar, flash, finder's state, the pages taken, the action and the question
  „Scan sichern?“ are light there now.
- A camera screen of your own (a magnifier, a code reader without `SbCameraFrame`): do not put the whole screen into
  `SbDarkArea` any more. Wrap only the live preview and a still picture taken from it, on the dark ground
  (`SbDarkArea { Box(Modifier.fillMaxSize().background(SebaroTheme.colors.bg)) { … } }`); an error or hint in the
  picture's place („Kamera nicht verfügbar“, the permission) and the bars around it follow the app's mode. A test of
  your own that expects the camera dark in the light mode turns around. The full-screen page view (`SbPageView` on
  its own screen) stays in `SbDarkArea` as before.
- A screen with `SbScreen(secondaryAction = …)` and no `primaryAction`: from 640 dp of width the key now stands at
  the start of the bottom block, no longer at its end. Look at your wide and landscape pictures; a test that expects
  it at the end turns around. With `statusText` beside it nothing changes.

**Every Android app**

- `SbNavigationBar`: while every word fits whole into an equal share of the width, nothing changes. Else each item
  gets the room of its widest word, 4 dp at each side and at least the 48 dp target, and the rest of the width is
  shared equally: „Einstellungen“ beside „Heute“ stays whole with five items at font scale 1.0. When even that does
  not hold the words (a large font scale), all words of the bar are drawn a step smaller, never below their size at
  font scale 1.0 (12 dp), and there the room at each side may drop to 2 dp. Only a word that does not fit then either
  is still hyphenated (D99 (1)). The words are measured at the current item's weight, so the bar does not change
  when another item is chosen. TalkBack reads every word as before.
- `SbSteps` (two to four steps): a done step's check is counted as the segment draws it, beside the word or on a line
  of its own above it, and a word must fit its column whole. A step word that would take a hyphen („Willkom-men“),
  or a third line with its check, now moves the steps to the form of D101 (2): every bar and check stays and only the
  current step's word stands under the bars, start-aligned. Four steps with „Erinnerung“ at font scale 1.3 and three
  steps with „Gewohnheit“ at 1.3 take that form now.
- `SbListRow`: the end part (a status, a value, a trail, the menu or the chevron) goes under the name as soon as the
  widest word of the title, meta or text no longer fits beside it, not only when fewer than about six characters are
  left: „Familienordner“ with „Missing“ at font scale 2.0 no longer breaks into „Familienordne“ / „r“.
- `SbPrimaryActionBar`, and with it `SbScreen(primaryAction)`: the sentence of a failure is glyph plus word (Blueprint
  checklist S13): the filled error glyph (was the outline one) and „Fehler:“ / „Error:“ in the strong weight before the
  reason, one text for TalkBack („Fehler: Der QR-Code ließ sich nicht sichern. …“), as a callout of one sentence. The
  word is `SbMessages.calloutError`.
- `SbClaimRows`: the check summary counts checks, not claims: „4 Prüfungen bestanden“, „1 Prüfung offen“ / „4 checks
  passed“, „1 check open“ (was „4 bestanden“ under ten claims). New word `SbMessages.checkCount(count, formatted,
  state)`, with a default, so an own table built with the constructor still compiles.
- `SbMessages.En` writes US English dates, month before day, in every form: `shortDate` „Sep 28“ (was „28 Sep“),
  `dayDate` „Wednesday, Oct 21“ (was „Wednesday, 21 Oct“), `dayDateWithYear` „Saturday, November 21, 2026“ (was
  „Saturday, 21 November 2026“), with it `weekFrom` „from Sep 28“; month and day stay joined by U+00A0. `sbPlainDate`
  for every language but German: „Oct 24, 2026“ (was „24 Oct 2026“), plain spaces, so a document's default title or a
  file name made from it reads the new way from the update on; names made before stay as they are. German and the
  24 h `timeOfDay` stay.
- Pack `widget`: new layout `res/layout/sb_widget_notice.xml` and the functions `sbWidgetSmallNotice` and
  `sbWidgetMediumNotice` (each with `widthDp`/`heightDp` and with the launcher's `options`). The word stands flush with
  the sentence (the old unit stood 4 dp in), and the sentence stays also above 100 % font size and wraps. What gives
  way in a cell too small, in this order: the text scale back towards 100 % as far as the sentence needs it, then the
  word (at 130 % in the medium 250 × 110 dp cell; the description still names it), then the end of the sentence
  („…“). The fit measures both texts in sebaro Sans and in the system's font, the wider one counts.
- `sbWidgetSmall`, `sbWidgetMedium`: a number too wide with its unit shrinks beside the unit, down to the unit's size,
  before the unit goes. „7 h 30“ keeps its „min“ in a phone's 2 × 1 cell, „−860,47“ its „€“ in 130 dp. Only when the
  number at the unit's size still leaves no room the unit goes and the number alone shrinks to 14 dp, as before.
  Above 100 % the small widget still drops its sentence and the medium one its list (D106 (10)).
- `SbCameraFrame`: only the preview (with the found page's outline) lies in `SbDarkArea`, on the dark mode's ground;
  everything else follows the app's mode, also „Kamera nicht verfügbar“ with its hint, details and action (checklist
  S07). In the dark mode nothing changes.
- `SbCameraFrame`, permission not asked or denied: the sentence and „Aus Galerie importieren“ stand at the start
  and the top of the preview's place, 16 dp in, the sentence start-aligned; they were centred both ways (checklist
  S08). The primary action is unchanged.
- `SbScreen` with a secondary action and no primary action: from 640 dp the key (232 dp wide) stands at the start
  of the bottom block; with a `statusText` the sentence keeps the start and the key the end, as before (checklist
  S08). Below 640 dp nothing changes.
- Pack `templates`: the English samples write US dates („Saturday, October 10“, „October 24“, „Since March 3, 2026“,
  „Oct 20, 2026“ in the about head).
- Starter `android-compose`: its recipe `CAMERA.md` says „Dark only for the picture“ instead of „Always dark“, and
  `WIDGET.md` names the notice.

**Every web product**

- Nothing changes. The web parts keep their forms: `sb-bottom-nav__label` and the web steps still hyphenate an
  overlong word (D101 (9)), the check summary of `sb-facts.js` still reads „4 bestanden“, the failure sentence of
  `sb-form.js` has no status word, and English times still follow `Intl` for „en“ (12 h).

## v4.0.0

A major release: the primary action is the last of its group, and a retry names its thing (owner's decision of
2026-12-19, D173, Blueprint checklist S01; the web parts follow in the same release by the owner's decision of the
same day). One Compose signature changes: an Android app that relies on the old retry word no longer compiles until it
names its own. The web scripts have no retry word of their own any more: a page names it, else the console says so.

**What to do**

- Every `SbActionState.Failed(…)` passes `retryLabel`, verb plus thing, in German and English from your strings:
  `SbActionState.Failed(reason, retryLabel = sbStringResource(R.string.backup_retry))` with „Sicherung noch mal
  versuchen“ / „Try the backup again“. `Failed(reason)`, `Failed(reason, details = …)` and `retryLabel = null` no
  longer compile; there is no default any more.
- Replace every read of `sbMessages().retry` (`SbMessages.retry`) with your own word with its thing: the property is
  deprecated with level ERROR. An own table built with the `SbMessages(…)` constructor or `copy(…)` keeps passing
  `retry = …`; nothing reads it.
- Look at each screen with `secondaryAction` (`SbScreen`, `SbPrimaryActionBar`) and each busy action with an
  `SbCancelAction`: the secondary action and „Abbrechen“ now stand over the primary action. Draw their render and
  store pictures anew. A test of your own that expects them under the action (bounds, Tab order, TalkBack order) turns
  around.
- A retry label with its thing is longer: look at your large-font pictures, at 1.3 it may take two lines.
- Web: every form with `data-sb-result` (`sb-form.js`) carries `data-sb-retry` on its submit button, verb plus thing
  in the page's language: `<button class="sb-primary-action" type="submit" data-sb-retry="Nachricht noch mal
  senden">`. Without it `sb-form.js` writes a console.error when it starts and on a failure, and the button keeps its
  own label. A key `retry` in `window.sbMessages["sb-form"]` or `["sb-controls"]` is no longer read: move the words
  to `data-sb-retry`.
- Web: a retry of your own (an error view, a callout, a dialog) names its thing too: „Seite noch mal laden“ / „Load
  the page again“ instead of „Noch mal versuchen“ / „Try again“. Your own tests that look for „Noch mal versuchen“
  turn with it.
- The update stops at this major release until you run `node sebaro/checks/update-copy.mjs --release v4.0.0`.

**Every Android app**

- `SbPrimaryActionBar`, and with it `SbScreen(primaryAction, secondaryAction)`: the secondary action, or a busy
  action's way to cancel in its place, stands 8 dp over the primary action, which is the last of its group for the
  eye, the Tab key and TalkBack. After a failure the order is: secondary action, the reason with „Details“, the action,
  its hint. In a window too low for all of it a failure opens at its sentence and a resting bar at its action; what
  stands over the action lies above and is reached by scrolling, Tab or TalkBack. A busy bar too low for its way to
  cancel and its action keeps „Abbrechen“ whole and cuts the action at its end.
- `SbActionState.Failed.retryLabel` is a `String` without a default; the action reads it. A binary compiled against
  an older copy that passes null fails with a message instead of showing a word without its thing.
- `SbFeedback`: the retry after a failed send reads „Rückmeldung noch mal senden“ / „Send feedback again“
  (`SbFeedbackWords.retry`).
- Pack `templates`: the sample of the error state reads „Gewohnheiten noch mal laden“ / „Load habits again“
  (`sb_tpl_state_error_action`); a screen copied from it names its own thing.
- Starter `android-compose`: the backup's action reads „Daten jetzt sichern“ / „Back up data now“ (was „Jetzt
  sichern“ / „Back up now“), the restore's „Sicherung wiederherstellen“ / „Restore backup“ (was „Wiederherstellen“ /
  „Restore“); the retry after a failed write reads the same words. An app made from the starter takes the two strings
  (`backup_now`, `restore_action`) and its test that presses „Wiederherstellen“ by hand.

**Every web product**

- `sb-form.js`: after a network failure or a 5xx the submit button reads its `data-sb-retry`; the script's own
  „Noch mal versuchen“ / „Try again“ is gone. Without the attribute: console.error at the start and on the failure,
  and the button keeps its label, never a word without its thing.
- `sb-controls.js`: the „fail“ run of the specimen `[data-sb-demo-progress]` reads `data-sb-retry` the same way.
- `sb-feedback.js`: the retry after a failed send reads „Rückmeldung noch mal senden“ / „Send feedback again“, as
  on Android (`retry` in its table; `window.sbMessages["sb-feedback"]` may still change it).
- The web bars and forms already put a secondary action („Abbrechen“) before the primary action; the action zone has
  no secondary action. Nothing to change there.
- Starters: the error view of `webapp-vite` and `browser-extension` reads „Seite noch mal laden“ / „Load the page
  again“, the one of `desktop-tauri` „Fenster noch mal laden“ / „Load the window again“ (`error.retry`). A product
  made from a starter takes the two words and its tests that press „Noch mal versuchen“.

## v3.7.1

A patch: the local data-path line of web products names this device again (owner's decision of 2026-12-15, D172). No
renamed or removed token, class or signature.

**What to do**

- Website, web app, desktop app and browser extension: set your own copies of the line back to „Bleibt auf diesem
  Gerät.“ / „Stays on this device.“ where the data lies in the browser or on the computer only.
- Android: nothing; the line stays „Bleibt auf deinen Geräten.“ / „Stays on your devices.“ (TEC-12).

**Every web product**

- `sb-facts.js` (`onDevice`) and the starters `webapp-vite` and `browser-extension` (`localOnly`) say „Bleibt auf
  diesem Gerät.“ / „Stays on this device.“: what a browser keeps does not move to a new device.

## v3.7.0

A minor release: the design refresh of D170 (7), looked at by the owner (D171). New palette role, changed token
values; no renamed or removed token, class or signature.

**What to do**

- Update the copy and look once at your own screens in light and dark: cards, dialogs and sheets are rounder, the
  layer line by day is dark grey, large titles are set tighter.
- Draw your render pictures and store pictures anew; they change with the radii, the line and the type.
- Replace own colours of a layer line (the text colour as a 2 px frame) with the token `x-sebaro.layer-line.color`
  (web `--sb-x-sebaro-layer-line-color`, Android `SebaroTheme.tokens.x.layerLineColor`).

**Every product**

- New palette role `layer-line`: light #53555A (6.84:1 on bg, before the text ink #1C1E22), dark #76797F as before
  (border-strong); warm #5B544C / #80776F. `x-sebaro.layer-line.color` points to it.
- Light `hover-fill` #E9EBEE → #EEF0F4: a hovered row no longer looks like a field. Dark hover and pressed fills stay.
- `radius.container` 12 → 16 px, `radius.sheet` 16 → 24 px.
- Display, headline and title styles: negative letter spacing (−0.015 to −0.02 em) and tighter line heights.

**Every web product**

- Segmented controls lose the lines between their options; the bottom navigation marks the place with a 32 px line
  centred over the icon; dialogs, sheets and popover menus fade out in 120 ms (at once with reduced motion).

**Every Android app**

- `SbSegmented` without dividers, `SbNavigationBar` with the short centred place line, `SbProductArea` and the widget
  follow the radius tokens. D130 drops only positive letter spacing now (`SbWrapText`, `SbValueTile`).

## v3.6.1

A patch: fixes from an audit of the Android apps. No renamed or removed token, class or signature.

**Every Android app with `SbShareRows`**

- The mark of an expected share is left out when the bar is narrower than the mark itself (under 4 dp): before,
  `coerceIn` threw an `IllegalArgumentException` and the screen crashed. Nothing has to change.

**Every Android app made from the starter `android-compose`** (the starter's files are the product's own; take the
changes over by hand where the product kept them)

- `core/backup`: `KeystoreSealing.seal` deletes the Keystore key and makes a new one once when sealing fails
  (a broken or invalidated key), so entering the password again after `BackupKeyLostException` stores the key again.
- `core/backup`: the backup state file `backup.preferences_pb` is replaced by an empty one when it is corrupt
  (`ReplaceFileCorruptionHandler` in `BackupModule`), and `DataStoreBackupStateStore.state` reads an `IOException` as
  „backup off“; the backup then has to be set up again.
- `feature/settings`: `backupRoute` and `restoreRoute` take their view model from their own
  `rememberViewModelStoreOwner()` (`hiltViewModel<…>(rememberViewModelStoreOwner())`) instead of the owner around the
  pane. Since v6.0.1 it is `rememberScreenOwner()`: the other one loses what the view model saved when the process ends.
- `NOTIFICATIONS.md`: words outside Compose resolve the app language with
  `sbResolveAppLocale(context, appLocales(resources), fallback = Locale.ENGLISH)`.

## v3.6.0

A minor release, the first harvest of the gap lists and a lighter way through a new product (owner's OK of
2026-12-14, D170). New parameters, parts, helpers and checks; no renamed or removed token, class or signature. The
design refresh (radii, layer line, type, navigation) is not in this release: it waits for the owner's look (BA90).

closes: [listrow-selected], [format-helpers], [product-area-shrink], [flow-row-public], [data-path-sentence], [web-segmented], [web-choice], [web-steps], [web-callout]

**What to do**

- Android: replace own `currentRow`/`currentTitle` helpers with `SbListRow(selected = …)`, own money, decimal,
  duration, size and "in n days" formatters with `sbFormat*` where the output matches, own FlowRow workarounds with
  `SbFlowRow`, own shrinking of `SbProductArea` values; drop the matching lines in `docs/sebaro-luecken.md`.
- Android: the local data-path line is now „Bleibt auf deinen Geräten.“ / „Stays on your devices.“; replace your own
  copies of the old sentence in strings.xml.
- Web app and desktop: replace own Segmented, Choice, Steps and Callout with `react/*.tsx` of the copy.
- Every product: add `node <copy>/checks/lint-text.mjs .` to CI (warnings only); Android also `lint-store.mjs` once
  `app/src/main/play/listings/` exists. Fix a finding or mark it `sebaro-allow <ID>: <reason>`.
- Android: take from the starter `RenderTest` (wide and large), `.github/contact_sheet.py` with the ci upload,
  `StoreShotTest`, `release-size-limit.txt` (your measured size + 15 %) and `ViewsTableTest` with the two new columns
  of `docs/ansichten.md`.
- Android: take `sebaro-update.yml` (update pull request; secret `SEBARO_UPDATE_TOKEN`, own cron from `rename.py`),
  `release.yml` input `storeEintrag`, the `promote.yml` warning about `docs/abnahme.md`, and the Kotlin hold of
  `.github/dependabot.yml` (Kotlin 2.5 breaks Hilt 2.61).
- Web products: move the weekly `cron` of `ci.yml` off `17 5 * * 1`; websites move `playwright test` into `test:e2e`.
- Every product: start each new line of `docs/sebaro-luecken.md` with an id `[short-id]`; keep open questions in
  `docs/offene-fragen.md` in the starter's format; `AGENTS.md` of the starter is the one reading plan.

**Every Android app**

- `SbListRow` has `selected: Boolean = false`: a 3 dp accent edge at the start, the title in link colour and title
  weight, TalkBack hears "selected". Hidden binary bridges keep the old signatures.
- New public helpers in `SbMessages.kt`: `sbFormatMoney`, `sbFormatDecimal` (true minus U+2212, no „−0,0“),
  `sbFormatDuration`, `sbFormatFileSize`, `sbFormatRelativeDays`; each with a `Locale` and as a composable that reads
  `sbAppLocale()`. Product wording such as „seit 2 Tagen überfällig“ stays the app's.
- `SbProductArea` shrinks its value in steps from 92 to 32 sp to keep it on one line.
- `SbFlowRow` is public.
- `sbMessages().staysOnDevice` reads „Bleibt auf deinen Geräten.“ / „Stays on your devices.“ (TEC-12: normal data
  moves along to a new device). Web parts, facts and the starters say the same.
- `checks/lint-store.mjs` checks the Play listings (30/80/4000 characters, both languages, word rules).
- The starter's `RenderTest` draws `wide` (840 dp) and `large` (English, font scale 1.3) besides light and dark
  (qualifier order `…-notnight-xhdpi`); `ci.yml` writes `docs/screens/kontaktbogen.html` with
  `.github/contact_sheet.py` and uploads `docs/screens/` as artifact `kontaktbogen` (7 days).
- `StoreShotTest` (core/testing) draws the Play pictures DE+EN, 1080 × 2100, no alpha, into
  `docs/play/screenshots/<de|en>/`, only with `-Psebaro.store=true`; `sebaro.android.rendertests` passes
  `sebaro.store` on, so a product drops its own per-module `systemProperty("sebaro.store", …)` lines.
- `release-size-limit.txt` and the ci step „Größe des Release“; set your own measured APK/AAB size + 15 %.
- `docs/ansichten.md` has the columns „Zustände“ and „Render-Test“, checked by `ViewsTableTest`: list, overview and
  search name an empty and an error case.
- `sebaro-update.yml` opens an update pull request with at most ten lines of „What to do“ and the gap lines this
  release closes; without `SEBARO_UPDATE_TOKEN` (fine-grained PAT or app token, Contents and Pull requests write) it
  only checks, as before. A pull request opened with `GITHUB_TOKEN` would start no CI.
- `release.yml` input `storeEintrag` (job `store-eintrag`, `publishReleaseListing`): only with the owner's OK, after
  checking the service account's app permissions. The starter has `app/src/main/play/listings/{de-DE,en-US}/`.
- `promote.yml` warns before production when `docs/abnahme.md` is missing, still the template or older than the last
  change in `app/src` or `feature`.
- `.github/dependabot.yml` holds Kotlin minor and major updates: Kotlin 2.5 writes metadata Hilt 2.61 cannot read.

**Every web app and desktop app with React**

- New parts in the core of the profiles webapp and desktop: `react/Segmented.tsx`, `react/Choice.tsx`,
  `react/Steps.tsx` (writes its own short line from five steps on, `data-sb-own-now`), `react/Callout.tsx` (title or
  lead word, actions, „Ausblenden“ moves the focus on, optional announcement). All words come from the product
  (`stepOf`, `doneWord`, `hide.label`).

**Every product**

- New `checks/lint-text.mjs` in every profile copy: rules T1–T8 (U+202F/U+2009, „!“, „...“, gender signs, emoji,
  „wir“, DE/EN keys of JSON words, bare „OK/Ja/Weiter“ action labels) as warnings; `--strict` fails on them later.
  Exceptions: `sebaro-allow <ID>: <reason>` on the line or the line above; JSON: `sebaro-allow.txt` beside the file.
- `product/product_kit.py` 1.6.0 (PRODUCT-CONTRACT 1.5): `sebaro.product.json` takes an optional `profile` (`data`
  as `{de, en}`, `permissions`, `backup`, `network`); add it only after updating to this copy.
- The starters bring `docs/offene-fragen.md` (recommendation first, pro and contra, „Gebaut als“, status; the build
  never waits) and `docs/sebaro-luecken.md` with ids; `AGENTS.md` is the one reading plan, rules are looked up with
  `jq '.rules[]|select(.id=="AKT-01")|{rule,do,dont,check}' <kit>/rules/rules.json`.
- Websites from the astro starter: `npm test` is check and vitest; `npm run test:e2e` runs Playwright by hand.

**The Foundry's own tools** (not in a copy): `tools/deps_refresh.py` (checksums of Gradle Dependabot pull requests,
at most two repositories, daytime; after its push Dependabot no longer rebases: on a conflict comment
`@dependabot recreate` and run again), `tools/luecken_ernte.py` (counts gap ids across products; a candidate from the
second product), `tools/sammelseite.py` (one private page of open questions, gap candidates and store drafts),
`tools/steckbrief.py` (privacy block and store skeleton from `profile`), `docs/messwerte-2026-12-14.md` (baseline).

## v3.5.1

A patch: a password field is private in a feedback picture. Since v3.5.0 „Passwort zeigen“ can show a password, and
the field of the copy was not marked, so a picture taken while it was shown could hold the password in plain text.
No renamed or removed token, class or signature.

**Every Android app with a password field**

- The control of `SbPasswordField` (the box with the value, not its label, help, error or „Passwort zeigen“) is
  `Modifier.sbPrivate()`, shown or masked: black in the picture of `sbCaptureWindow` / `rememberSbFeedbackCapture()`.
  Nothing has to change. An app that put `Modifier.sbPrivate()` on `SbPasswordField` itself, or on a box around it,
  may remove it (a mark on the whole field blacks out its label and the row too).
- `Modifier.sbPrivate()` and `SbPrivateAreas` moved from `SbFeedback.kt` (pack `feedback`) into the new core file
  `designsystem/SbPrivate.kt`, same package, same names: an import stays as it is. An app without the pack `feedback`
  has `sbPrivate()` now too; without the pack nothing reads the marks.

**Every web app and desktop app with React**

- The input of `react/PasswordField.tsx` carries `data-sb-private`. Nothing has to change; a product that wrapped
  `PasswordField` or its own password input to mark it may remove that.

**Every web product with a password field**

- The password input carries `data-sb-private` beside `type="password"`, so it stays black in a feedback picture also
  while „Passwort zeigen“ shows its value: `<input id="pw" type="password" data-sb-private
  autocomplete="current-password" autocapitalize="off" spellcheck="false">`. Add it where the page writes its own
  markup.
- `sb-feedback.js` (pack `feedback`) also blacks out every password field without the attribute: an input of type
  `password`, or with `autocomplete` `current-password` or `new-password`, which a shown field keeps. A field shown
  as `type="text"` without such an `autocomplete` is private only with `data-sb-private`.

## v3.5.0

A minor release: a new parameter, a new React file and a new web pack; no renamed or removed token, class or signature.
A password field may show its value (Blueprint `design/parts/text-field.md`, the owner's decision of 2026-12-10):
„Passwort zeigen“ under the field shows the value as typed, starts off on every visit and keeps the focus in the field;
a backup password always has it. Before, a password field had no key that shows the value.

**Every Android app with a password field**

- `SbPasswordField` puts the check row „Passwort zeigen“ (English „Show password“, the word `passwordShow` of the
  words table) under the field, under its help or error: as wide as its words, at least 48 dp, TalkBack hears a
  checkbox with its state. Checked shows the value, unchecked masks it again; the field stays the same, so focus,
  cursor and selection stay, and a touch on the row does not take the focus from the field (the keyboard stays open).
  It starts unchecked whenever the field enters the screen, also after a rotation, and is never stored. Every app
  gets it with the update, the starter's backup and restore screens too; nothing has to change.
- New parameter `reveal: Boolean = true`. `reveal = false` leaves the row out, only for a password that is not a
  backup password and where the product decided against it. The old signature stays as a hidden binary bridge.
- The `modifier` of `SbPasswordField` now sits on the column of field and row, no longer on the text field alone:
  padding, width and `focusRequester` work as before (a requester reaches the field); a test that looks for the
  field by a `testTag` from that modifier finds the column instead (`hasSetTextAction()` finds the field).
- A product that built its own control beside the copy (a `PasswordInput` that swaps `SbPasswordField` for
  `SbTextField` while shown, with its own „Passwort zeigen“ / „Passwort verbergen“ under the fields) can take
  `SbPasswordField` alone after the update and remove its control and its strings. Each field then has its own row.

**Every web app and desktop app with React**

- New `react/PasswordField.tsx` (core of both profiles): `PasswordField({ id, label, help, error, value, onChange,
  autoComplete, revealWord, reveal })`, a `Field` with `type="password"`, no corrections, and the check row under
  it; `revealWord` is the product's word („Passwort zeigen“ / „Show password“). Same behaviour as on Android; sending
  its form masks the value again. `Field` takes an optional `after` that stands under the error and the help.
- A product with its own password field on `Field` and its own „Passwort zeigen“ (a checkbox under the fields) can
  take `PasswordField` after the update and remove its own.

**Every web product with a password field**

- The markup of the row, under the field's error and help:
  `<label class="sb-checkbox sb-field__reveal"><input type="checkbox" data-sb-reveal="<id of the field>"><span>Passwort zeigen</span></label>`,
  the words in the page's language. The new pack `password` (all three web profiles) brings `js/sb-password.js`,
  which switches the field and keeps focus and selection; without it the row does nothing, so a page with the row
  loads it. It writes no words. The row stands at the field's start, as wide as its words; Edge's own eye in the
  field is hidden where the row stands.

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
