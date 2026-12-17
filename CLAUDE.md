# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This repo is the **single source of truth** for custom CSS overrides used by YOOtheme child templates across Falkenberg municipality's Joomla sites. Each subdirectory maps to one site and contains the `custom.css` that is symlinked into that site's template directory.

## Deployment model

Files are deployed via **absolute symlinks** from the Joomla template directory back to this repo:

```
/home/httpd/fbg-intranet/intranet.example.com/templates/yootheme_child/css/custom.css
  → /home/httpd/fbg-intranet/joomlaextensions/custom-styles-yootheme/intranet/custom.css
```

Changes to CSS files here take effect immediately on the corresponding site — there is no build step, compilation, or cache-busting required at the repo level (though Joomla/browser caching may apply).

## Structure

- `bibliotek/` — Library site (bibliotek.falkenberg.se)
- `campusfalkenberg/` — Campus Falkenberg (campusfalkenberg.se)
- `elev/` — Student portal (elev.falkenberg.se)
- `externwebb/` — External website (kommun.falkenberg.se)
- `falkenbergsnaringsliv/` — Falkenbergs näringsliv (falkenbergsnaringsliv.se); holds only the base rules for the `hd-timeline` element so far
- `gymnasiehalland/` — Gymnasie Halland (gymnasiehalland.se)
- `gymnasieskolan/` — Falkenbergs gymnasieskola (falkenbergsgymnasieskola.se)
- `intranet/` — Intranet (intranet.example.com)
- `klitterbadet/` — Klitterbadet (klitterbadet.se)
- `vuxenutbildningen/` — Vuxenutbildningen (vuxenutbildningenfalkenberg.se)

Additional site directories may be added following the same pattern: `<site-name>/custom.css`

## Fonts: `externwebb/fonts/` (Noto Sans for characters Lato lacks)

The theme's Lato (1.104) only covers Swedish/Western European and Polish. The last block in `externwebb/custom.css` adds
Noto Sans to the families `Lato` and `Montserrat` for the missing characters only (`unicode-range`: Cyrillic, Arabic,
Ethiopic, other Latin letters such as ş ğ č ț). No `lang` attribute is needed, and pages without the characters download
nothing. One `@font-face` per weight the theme uses: browsers only combine faces with identical weight descriptors, so a
new Lato/Montserrat weight in the customizer needs its own lines. Served through the symlink
`templates/yootheme_child/fonts` -> `externwebb/fonts` on kommun.falkenberg.se (must exist on app02 before the move).

## JavaScript: `externwebb/custom.js`

YOOtheme also loads `~theme/js/custom.js` automatically (`packages/theme/src/Listener/LoadThemeHead.php`), the same
way as `custom.css`. On kommun.falkenberg.se `templates/yootheme/js/custom.js` is a symlink to `externwebb/custom.js`;
on falkenbergsgymnasieskola.se it points to `gymnasieskolan/custom.js`, which is a relative symlink to
`externwebb/custom.js` (one shared script, since 2026-10-27 when the start page background became a local MP4).
Since 2026-10-20 it adds a pause/play button (`.fbg-videopaus`, styled in the "PAUSKNAPP FÖR BAKGRUNDSVIDEO" block of
`externwebb/custom.css`) to every background video (`<video uk-cover>`, or autoplaying looped muted video without
controls), for WCAG 2.2.2. With `prefers-reduced-motion` the video starts paused. UIkit restarts `uk-cover` videos on
scroll/resize, so the script blocks `play()` on a video the visitor has paused until they press play again.
Keep the file dependency-free (no jQuery/UIkit API) and test in headless Chrome: pause, scroll + resize, still paused.
Since 2026-10-29 a second block inserts `<wbr>` before `@` in every `mailto:` link (MutationObserver, because
Joomla's `<joomla-hidden-mail>` builds the link after page load), so long addresses wrap as `name` / `@falkenberg.se`;
`a[href^="mailto:"] { overflow-wrap: anywhere }` in custom.css is the fallback. A syntax error in this file silently
kills both features, so check for `pageerror` in headless Chrome after every edit.

## Rule: the intranet and kommun.falkenberg.se move together

Since 2026-10-13 the base typography (20px base, heading scale, lead/meta/large, mobile sizes below
960px) is identical on the intranet and the external website, and it must stay that way. Any change to
shared typography or shared styling is made on **both** sites in the same piece of work:

- Customizer settings under Global / Base / Text / Heading get the same values on both sites. The sites
  run different presets (`yard` on the intranet, `design-escapes` on externwebb), so compare the compiled
  CSS (`theme.9.css` vs `theme.12.css`), not the field defaults.
- Typography blocks in this repo are kept identical in `intranet/custom.css` and `externwebb/custom.css`
  (for example "TYPOGRAFI I MOBIL"). Site-specific components (Cludo, EasySocial, menus) are exempt.
- The customizer compiles LESS in the browser and uploads the result, so a database edit never takes
  effect; it only has mobile fields for h1 and h2, and `clamp()` does not survive the compile. Mobile
  sizes for everything else live in the custom.css block.

## Workflow: check the YOOtheme customizer first

Before adding a rule to `custom.css`, investigate whether the styling issue is an effect of YOOtheme **customizer settings**. If the same result can be achieved by moving a customizer setting toward its default, that is preferred. Always explore both the customizer and the custom CSS to decide where the fix is most effective.

- The customizer's compiled output lives at `<site>/templates/yootheme_child/css/theme.9.css` (externwebb runs the **parent** template: `kommun.falkenberg.se/templates/yootheme/css/theme.12.css`, and its `custom.css` symlink sits in that same parent dir) — grep it for the actual values (`.uk-margin`, heading margins, font sizes) and compare against UIkit defaults. A deviation there means the customizer is the cause.
- Known intranet customizer values: global margin `.uk-margin` = **40px** and `.uk-margin-small` = **24px** (UIkit defaults: 20/10px). This explains most "too much vertical spacing" issues between builder elements. Headings and paragraphs use 20px margins, so normal text rhythm is 20px.
- Fall back to `custom.css` when the customizer can't target the case (contextual rules like "ingress directly after h1") or when changing the global setting would affect the whole site.

## Third-party stylesheets load *after* `custom.css`

`custom.css` is linked early in `<head>` (position ~24 on externwebb); stylesheets pulled in by third-party
components load after it. On equal specificity the third party therefore wins, so a rule that *looks* strong
enough on paper can still be dead. Verify in the rendered page, not from the selector.

- Check load order: `curl -s <url> | grep -o '<link[^>]*rel="stylesheet"[^>]*>'` and compare positions.
- Ask the browser which rule actually won, rather than guessing — headless Chrome + CDP
  (`CSS.getMatchedStylesForNode`, or compare `getComputedStyle` before/after setting the declaration inline
  with `setProperty(prop, value, 'important')`). The compiled `theme.*.css` also carries customizer Custom CSS
  with `!important` (externwebb had `h2,h3,h4 { margin: 10px 0 5px 0 !important }` until 2026-10-13, when the base typography was aligned with the intranet), and UIkit's own margin
  utilities (`.uk-margin-small-bottom` = `10px !important`) beat anything without `!important`.
- Document *why* each `!important` is there in a comment next to the rule — which stylesheet it answers.

**Cludo search (externwebb)**: the SERP is `/search`, and the search is driven by **hash** parameters
(`/search#?cludoquery=<term>&cludopage=1`); a plain `?cludoquery=` renders an empty page. `#cludo-search-results`
is hand-built markup in the YOOtheme builder; Cludo injects `.cludo-banner`, `ul > li.search-results-item > a >
(h2, p, span.path)` and `nav.cludo-page-navigation`. Its own `cludo-search.min.css` sets `margin: 30px 0` on
result items, `width: 31px` on pagination items, `word-break: break-all` on `.path` and hides `.cludo-sr-only`.

## CSS conventions

- The stylesheet targets **UIkit 3** (YOOtheme's framework) — selectors use `.uk-*` classes extensively.
- **EasySocial** (`#es`) component overrides form a significant portion of the styles.
- Custom component variants use Swedish class names (`.sidebarmenu`, `.falkmenu`, `.menykarta`, `.verksamhetsinformation`, `.kontaktkort`, `.observeraruta`, `.chefsinfo`, etc.).
- `!important` is used liberally to override YOOtheme's compiled styles — this is intentional and expected.
- Sections are separated by large comment banners (`/* === SECTION NAME === */`) — maintain this convention when adding new rules.
- **Body-text lists vs. menus** (externwebb): editor lists are class-less `<ul>`/`<ol>`, while every UIkit navigation list carries a class (`uk-nav`, `uk-navbar-nav`, `uk-subnav`, `uk-breadcrumb`, `uk-list`, `uk-dotnav`). Content migrated from SiteVision (`div.sv-text-portlet-content`) carries inert classes on lists (`normal`, `bulletList`, Word's `BulletListStyle*`) that must be treated as body text, while `contactInfoList__*` and `blueIconBox__items` also carry `normal` but are styled components. Scope body-text list rules as `#tm-main :is(ul, ol):is(:not([class]), .normal, .bulletList, [class*="BulletListStyle"]):not(nav *):not(#cludo-search-results *):not(.contactInfoList__items):not(.contactInfoList__pages):not(.blueIconBox__items) > li + li` — `:not(nav *)` covers the class-less nested `ul` in the JP Automatic TOC and Cludo's facet list, and `li + li` keeps the space above the first and below the last item unchanged. The same scoping (with `li a:not(.uk-button)`) gives list links the paragraph-link look, since the customizer only styles `p a`. Verify with a headless-Chrome match count on a content page, the start page and `/search#?cludoquery=…` (see the "LISTOR I BRÖDTEXT" block in `externwebb/custom.css`).
- **`url()` uses root-relative paths only** (e.g. `/images/plus.png`, `/modules/mod_jp_yootheme_menu/assets/plus-down.svg`), never `https://<site>/…` or `//…`, and the file must exist in **that site's own docroot**. Absolute URLs break CSS masks across origins (masks need CORS: the accordion plus icons vanished on test copies and would on any new domain or app01→app02 move) and make one site depend on another site's hostname (elev used to load icons from `dev-intra.falkenberg.se`). Third-party services are the only exception and are allowlisted in `check.sh` (Google Fonts). Run `./check.sh` before committing; GitHub Actions runs it on every push.
- **Swedish hyphenation pattern** (for panels, cards, framed text blocks): combine `hyphens: auto` with `hyphenate-limit-chars: 7 3 3` (body) or `10 4 4` (headings) and `hyphenate-limit-lines: 2`. Keep `-webkit-` prefixes for iOS < 17. Do NOT use `word-break: break-word` — it bypasses the Swedish hyphenation dictionary and produces mid-word breaks at non-stavelse points. For short heading/label blocks, prefer `text-wrap: balance` over hyphenation. Always keep `overflow-wrap: break-word` as a last-resort fallback for words the dictionary can't break (URLs, odd proper nouns). Canonical example: `.uk-card-body p` in `intranet/custom.css`.

## Adding a new site

1. Create a directory named after the site (e.g., `externwebb/`)
2. Add `custom.css` with the site's styles
3. Symlink from the site's template directory: `ln -s /home/httpd/fbg-intranet/joomlaextensions/custom-styles-yootheme/<dir>/custom.css <site-template-path>/css/custom.css`
