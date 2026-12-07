# Running Economy – redesign plan

**Status: complete (7 Dec 2026).** All stages were merged to `main`:
1. New logo and app icons
2. App shell: rename, English only, design tokens, header with settings gear, three tabs, settings as a bottom sheet
3. Log screen: this-week progress ring, run list, weekly log as stacked rows; average weekly change fixed to use consecutive, completed weeks
4. Charts: quick ranges, readable axes, tap-to-inspect tooltips, 10% limit markers, clear colour buckets
5. Tools: "fill in any two" pace calculator with distance shortcuts and number-pad time entry
6. Final pass: gear icon, tested at 320–1280px wide, unused code removed

The original plan follows.

---

## Original plan (Løbeøkonomi)

## What the app is today
- Single-file app: styles, markup, ~1,400 lines of plain JavaScript and Danish/English text all live in `index.html`. `manifest.json` and `sw.js` make it installable and usable offline. A Cloudflare Worker (`worker/strava-worker.js`) handles the Strava login.
- Four swipeable pages with a bottom tab bar: Log, Tools, Settings, Charts. Pages can be reordered; dark and light themes.
- Runs and settings are saved in the browser (localStorage).

## Problems seen on a phone (390px wide)
- Emoji used as icons everywhere – inconsistent, not polished.
- Weekly log table too cramped: columns cut off, empty-state text clipped.
- Summary numbers in an uneven, wrapping grid; heavy card borders and padding, so little fits on screen.
- Settings occupies one of four tab-bar slots.
- Pace calculator has four separate buttons.
- Logo is a generic sneaker on a gradient that looks like a stock emoji.

## Steps
1. **Safety first** – new branch, screenshot every screen before changes. Saved data, Strava connection and all calculations stay exactly as they are; visual/layout change only.
2. **Design basics** – one set of colours, type sizes and spacing; fixed-width digits for numbers; dark default, light available; phone-first.
3. **New logo** – simple geometric mark that reads at 26px and as a home-screen icon. Two or three sketches first; leading idea: a running stride combined with a rising line. Export all icon sizes (192, 512, maskable, 180 Apple touch icon) plus favicon.
4. **Navigation** – clean header with new logo; three tabs (Log, Charts, Tools); Settings behind a gear icon as a slide-up panel; line icons instead of emoji; swiping and page reordering keep working.
5. **Log screen** – "this week" hero card (progress ring, km done vs target, week arrows); this week's runs as a clean list; summary numbers in a tidy two-column grid; weekly table becomes stacked rows with no sideways scrolling.
6. **Charts** – same chart logic, restyled: lighter gridlines, rounded bars, palette colours, time-range selector on the card, finger-friendly tooltips.
7. **Tools** – pace calculator becomes "fill in any two, the third is calculated"; converter gets numeric keyboards on phones.
8. **Settings panel** – grouped like a phone settings screen: Strava, data, appearance, page order, app version.
9. **Pop-ups** – existing modals become bottom sheets on phones.
10. **Installable-app details** – update manifest, colours and icons; bump the offline-cache version so installed copies get the new design.
11. **Testing** – several phone sizes and desktop, both themes, both languages, sample data; check for script errors; verify Strava redirect and import/export. Before/after screenshots.
12. **Delivery** – commit to a new branch and push; pull request only on request.

## Decisions (agreed)
- **Name:** the app becomes **Running Economy** everywhere (title, header, manifest, icons, offline-cache name, worker comments). "Løbeøkonomi" is dropped.
- **Language:** English only. Danish translations and the language switch are removed; code comments are translated to English.
- **Colours:** refined cyan/green, cleaner and more muted than today.
- **Settings:** gear icon in the header opening a slide-up panel; tabs are Log, Charts, Tools.
- **Logo:** stride + rising line (running + economy/progression).
- **Font:** the phone's system font.

## Notes on the rename
- The internal storage key stays the same, so existing saved runs and the Strava connection survive the update. Only the visible name changes.
- The installed home-screen app will show the new name and icon after the update; on some phones it has to be removed and added to the home screen again.
