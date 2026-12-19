# Palm

Drupal theme of [www.blaetter.de](https://www.blaetter.de) (»Blätter für deutsche und internationale Politik«). It is installed with Composer as `drupal/palm` into the project blaetter.web (`web/themes/contrib/palm`). It is developed and tested with Drupal 11.4; the components use SDC variants, older Drupal versions are not supported.

The theme is in transition from a Patternlab based styleguide to single directory components:

- **Legacy styles:** `bundle/palm.css` and `bundle/palm.js` are built in the styleguide repository [blaetter-theme](https://github.com/blaetter/blaetter-theme) (Patternlab, Sass, webpack) and copied into `bundle/`. Do not edit them here.
- **Components:** new markup and CSS live in `components/` as [single directory components](https://www.drupal.org/docs/develop/theming-drupal/using-single-directory-components) (SDC). [Storybook](https://storybook.js.org/) renders them through Drupal as a living styleguide.

## Structure

| Path | Content |
|---|---|
| `bundle/` | Legacy CSS/JS and fonts from blaetter-theme (generated, do not edit) |
| `components/` | Single directory components, grouped like atomic design (`atoms/`, `molecules/`); `examples/` only holds stories that combine components as Drupal renders them (e.g. forms) |
| `css/layers.css` | Order of the cascade layers |
| `css/blaetter-tokens.css` | Base colours, fonts, spacing scale and breakpoints, a copy of `dist/tokens.css` of [blaetter-design](https://github.com/blaetter/blaetter-design) (do not edit; `make tokens`, `make tokens-check`) |
| `css/tokens.css` | Design tokens as CSS custom properties: semantic colours, dimensions, form fields |
| `css/drupal-layer.css` | CSS of core, Classy and modules in the layer `legacy` (generated) |
| `css/messages.css` | Drupal's status messages (Classy markup) in the colours of blaetter-design |
| `css/captcha.css` | ALTCHA widget (custom properties, label) and the CAPTCHA box of administrators |
| `css/cart.css` | Cart of NodeShop: table on wide screens, a card per item on phones (only on the cart, `palm_form_alter()`; uses the classes and labels NodeShop gives the rows and cells) |
| `css/reading-column.css` | Column of texts to read: at most 796px, centred at every window width (class `content-wrapper--reading` on `<main>`, set in `palm_preprocess_page()` for the types of `PALM_READING_TYPES` and `PALM_READING_COLUMN_TYPES`) |
| `css/footnotes.css` | Footnotes in texts (markup of Word, `_ftn1` and `_ftnref1`, and of LibreOffice, `sdfootnote1sym` and `sdfootnote1anc`): the target of a jump stops below the fixed header and is marked for a moment (library `palm/footnotes`, attached in `palm_preprocess_node()` to the types of `PALM_READING_TYPES`) |
| `js/footnotes.js` | Opens the page below the line of a number and shows the footnote in the gap (`.palm-footnote` in `css/footnotes.css`), a float that pushes the following lines down; durations in `OPEN` and `CLOSE`. Uses the links and footnotes in the text, which stay below it; without JavaScript the link jumps. Library `palm/footnotes`, article class `palm-has-footnotes` |
| `js/reading-progress.js` | Reading progress of an article in the red bar below the fixed header (`#scrollbar`), measured on the body field without its footnotes: 0 % when the text comes into the window (or at the top of the page, if it is in view there), 100 % once its end is in view. Attached with the library `palm/reading-progress` in `palm_preprocess_node()` to texts the user may read in full (`data-reading-progress`), for the types of `PALM_READING_TYPES` (articles, documents, Eurozine, "Außer der Reihe", blog); the look is `.scroll-indicator` of the legacy CSS |
| `templates/` | Drupal templates; they pass data to the components (`templates/form/` renders the form elements of all Drupal forms with the molecule `palm:form-item`, fieldsets with `palm:fieldset`, details with `palm:details`, the actions bar with `palm:form-actions` and their fields and buttons with the form atoms, `palm:button` and, for the remove button of the cart, `palm:icon-button`) |
| `scripts/` | Build scripts (`build-drupal-layer.mjs`) and the colour check (`tokens-check.sh`) |
| `tests/style-diff/` | Regression test for CSS changes |
| `.storybook/` | Storybook configuration |
| `docker-compose.yml`, `Makefile` | Development environment, see below |

## CSS architecture

All CSS of the frontend lives in [cascade layers](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer). Later layers win, regardless of selector specificity:

1. `legacy`: first the CSS of Drupal core, Classy and the modules the frontend loads (`css/drupal-layer.css`), then `bundle/palm.css` (wrapped into the layer by blaetter-theme). Within this layer, specificity and order decide exactly as before the layers, so e.g. a more specific Classy rule still wins over `palm.css`. The original files are removed via `libraries-override` in `palm.info.yml`, because CSS outside of any layer always wins over layered CSS.
2. `components`: the CSS of the components in `components/`.

Only the tokens (`css/blaetter-tokens.css`, `css/tokens.css`), `@property` rules and the CSS of the admin UI are outside of a layer. Toolbar, contextual links, shortcuts and Devel only load for editors and administrators and only style their own elements; a comparison as administrator showed no differences, so they stay unlayered (they win over the theme, keep that in mind for components near them). Palm moves the pencils of the contextual links out of the blocks with `css/contextual.css` (unlayered as well, added via `libraries-extend`): above the top right corner when hovering, in a row of their own inside the block in the edit mode of the toolbar. When a new module brings CSS to the frontend, add it to `scripts/build-drupal-layer.mjs` (in the order Drupal loads it) and to `libraries-override`, otherwise it wins over the theme. Libraries with JavaScript or extended by Classy only lose their CSS files there; files that Stable replaced are given with their Stable path (`/themes/contrib/stable/…`).

Components are configured by their context through custom properties instead of contextual selectors:

- `palm:button`: the button or a parent may set `--palm-button-padding`, `--palm-button-radius`, `--palm-button-display` and `--palm-button-white-space` (inherited), the button itself may get `--palm-button-space-after` (not inherited, see `@property` in `button.css`); for the primary variant also `--palm-button-font-weight`.
- `palm:input`, `palm:select`, `palm:textarea`: the field or a parent may set `--palm-field-width`, `--palm-field-max-width`, `--palm-field-height`, `--palm-field-border` and `--palm-field-padding`.
- `palm:form-item` (label, field, description, error message of every Drupal form element; keeps the classes of Classy): it sets the spacing of form items, the labels (bold before the field, normal after checkboxes and radios), description and error message, and handles Drupal's option groups and table rows itself. A context may set `--palm-form-item-space-before` and `--palm-form-item-space-after` on the form item (not inherited), e.g. the first or last child of a box or the password fields.
- `palm:details` (collapsible group): directly in a form a section with a large summary and without border, nested a box with a border. Its selectors have the specificity of one class, so contexts like the CAPTCHA box of administrators (`css/captcha.css`) still adjust it; the element itself may set `--palm-details-space-before`/`-after`.
- `palm:fieldset` and `palm:form-actions`: the fieldset or bar itself may set `--palm-fieldset-space-before`/`-after` and `--palm-form-actions-space-before`/`-after` (not inherited), e.g. the last child of a box. The actions bar puts its buttons in a row at the right on wide screens and below each other on phones; it sets the spacing of buttons through `--palm-button-space-after`.
- `palm:icon-button` (round button with a symbol only, e.g. the remove button of the cart): the button or a parent may set `--palm-icon-button-size`, `--palm-icon-button-background`, `--palm-icon-button-background-hover` and `--palm-icon-button-color`; its position belongs to the context.
- `palm:search-form` (molecule of `palm:input` and `palm:button`): a parent may set `--palm-search-form-height`, `--palm-search-form-color` and `--palm-search-form-font-size`; the molecule configures its field and button through their properties. Drupal's search forms (header block and search page) do not use its template: `palm_form_alter()` gives them the classes of the molecule and attaches its library, so keep the structure of `search-form.twig` and the alter in sync.

Legacy rules in blaetter-theme set these properties where buttons and fields used to be adjusted by context (e.g. header, search form, form actions, cart quantity, cookie banner). Buttons take the font of their context, like the legacy buttons.

### Links as buttons in forms

Links with the class `button` in the actions of any form are rendered as `palm:button` at the end of `palm_form_alter()`; the variant follows `button--danger--reversed`, `button--danger` and `button--reversed`. They have to be link elements (`#type => link`); links that a module renders to markup itself are not found. A `#process` callback copies the id that the form builder assigns while it builds the form (e.g. `edit-delete`).

### Templates of modules

Palm overrides templates of modules and uses components in them: the cookie banner of EU Cookie Compliance (`templates/content/eu_cookie_compliance_*.html.twig`) and the embed block of blaetter_formatters (`templates/content/blaetter_embed_block.html.twig`). The add-to-cart link and the link to choose a bonus that NodeShop adds to the links of products are replaced by `palm:button` in `palm_preprocess_links()`. After updates of these modules, compare the templates with the module versions. Their JavaScript finds the buttons by classes (`agree-button`, `eu-cookie-compliance-save-preferences-button`, `blaetter-embed-consent`, …), so keep these classes. EU Cookie Compliance renders the banner into a string for `drupalSettings`; therefore `palm.info.yml` attaches the button library to the banner library with `libraries-extend`.

The ALTCHA widget of the captcha injects its own CSS outside of any layer, so it wins over the theme. Palm does not override it but sets the custom properties the widget reads (`--altcha-color-base`, `--altcha-color-border`, `--altcha-border-radius`, `--altcha-max-width`, …) and styles its label in `css/captcha.css`. Administrators who skip the CAPTCHA see a box with links instead (`details.captcha-admin-links`), styled in the same file. The CAPTCHA module attaches no library to that box, so `css/captcha.css` is a global library of the theme.

### Page title on error pages

The page title is a block: in the hero on some paths (e.g. `/warenkorb/*`, `/autoren/*`, `/user/*`), in the content on all others, chosen by the paths in the visibility of the two blocks (configuration). Error pages (401, 403, 404) are shown under the requested path, so `palm_error_page_title()` always gives them the title block of the content and removes the one of the hero. Its visibility stays as it is.

## Requirements

- The project blaetter.web with the local site on `https://web.blaetter` (MAMP).
- Docker Desktop.
- PHP 8 in `PATH` for Drush on the host (`vendor/bin/drush` of the project).
- For Storybook, in the project: the dev dependency `drupal/storybook` (enabled through the config split `dev`) and in `web/sites/default/services.yml` (local only, never on live):

  ```yaml
  parameters:
    storybook.development: true
    cors.config:
      enabled: true
      allowedHeaders: ['*']
      allowedMethods: ['GET']
      allowedOrigins: ['http://localhost:6006']
  ```
- Optional, to tell the environments apart in the browser tab: `$settings['palm_title_prefix'] = 'LOKAL';` (or `'STAGE'`) in the `settings.php` of the environment puts that text in front of the title of every page ("LOKAL | Title | Blätter …"), also in the admin theme; the hook is in the module blaetter_formatters (`TitlePrefixHooks`). Never set it on live.

## Docker environment

npm and every npm package run only in containers, never on the host. Packages from the npm registry are a known attack vector (install scripts and code that runs with the rights of the user), so they get no access to SSH keys, credentials or the site configuration.

| Service | Image | Purpose |
|---|---|---|
| `node` | `node:24-bookworm-slim` | npm, build scripts, shell |
| `storybook` | `node:24-bookworm-slim` | Storybook dev server on `127.0.0.1:6006` |
| `playwright` | `mcr.microsoft.com/playwright` (same version as `playwright-core`) | style diff with Chromium; `web.blaetter` points to the host |

What the containers see:

- the theme (read and write) at `/web/themes/contrib/palm`,
- `web/core`, `web/modules/contrib` and `web/themes/contrib` (read only, for `scripts/build-drupal-layer.mjs`),
- `node_modules` in the Docker volume `palm_node_modules`; the folder on the host is only the empty mount point.

Not available: the home directory, SSH keys, the Docker socket and `web/sites` (`settings.php`). Packages are installed from `package-lock.json` without install scripts. Code in the containers can still change files of the theme, so check `git diff` before committing.

Drush stays on the host. For tasks that need it, the Makefile runs Drush and passes only the result to the container.

## Make targets

Run them in the theme directory; `make help` lists them.

| Target | Runs | Purpose |
|---|---|---|
| `make install` | container | install `node_modules` from `package-lock.json` (first setup, after lockfile changes) |
| `make storybook` | container | Storybook on http://localhost:6006, in the foreground (stops with the terminal) |
| `make storybook-start` | container | Storybook in the background; waits until it answers |
| `make storybook-stop` | container | stop Storybook started with `storybook-start` |
| `make stories` | host (Drush) | compile `*.stories.twig` to `*.stories.json` |
| `make drupal-layer` | container | rebuild `css/drupal-layer.css` |
| `make style-capture NAME=<name> [ROLE=<role>]` | container (Drush on the host for the test user and the cleanup) | capture the computed styles of the test pages; with `ROLE` as the local test user `styletest` |
| `make style-compare A=<name> B=<name> [DETAILS=1]` | container | compare two captures |
| `make shell` | container | shell in the `node` container |
| `make tokens [DESIGN_DIR=<path>]` | host | copy `dist/tokens.css` of blaetter-design to `css/blaetter-tokens.css` |
| `make tokens-check [DESIGN_DIR=<path>]` | host | fail when the copy differs from blaetter-design, `css/tokens.css` redefines one of its colours or spacings, or `css/` and `components/` set colour values of their own |

First setup: `make install`, then `make stories` and `make storybook` (or `make storybook-start` to keep it running in the background).

## Workflows

### Change legacy styles

1. Edit the Sass in blaetter-theme (`source-bundle/scss/`), a separate checkout next to the project (`../blaetter-theme`).
2. Build it in its container, in the blaetter-theme directory: `docker compose up -d`, then `docker compose exec -u app www make`.
3. In the project root: `make palm-update` (copies `../blaetter-theme/export/bundle/` into `bundle/` and rebuilds the cache).
4. Commit blaetter-theme and the changed `bundle/` here.

### Colours

All colours come from blaetter-design (`tokens.json` there is the only source). `css/blaetter-tokens.css` brings the base colours as `--palm-color-*`; `css/tokens.css` adds semantic names (`text`, `link`, `action`, `danger`, `error` …) that point to them. CSS and stories in `css/` and `components/` use only these custom properties, never colour values; `make tokens-check` enforces it. Grey text is `--palm-color-muted` (#6B6B6B); `--palm-color-grey-text` (#808080) is for borders of fields and buttons only. Focus is a 2 px frame in `--palm-color-focus`. The legacy styles in `bundle/palm.css` take the same colours from blaetter-theme, checked there by `make colors-check`.

The only colours editors choose are those of the promo banner (theme settings): they reach the page as `--palm-promo-background` and `--palm-promo-text` (`css/promo.css`); the settings form offers the colours of `css/blaetter-tokens.css` as swatches and shows the contrast live (`js/promo-settings.js`; the same formula warns on saving, `palm_contrast_ratio()` in `palm.theme`). Its graphics (palm, palm in a snow globe) are luminance masks made from the red and white logos (red turned black), so they take both colours; a new graphic needs such a mask as well.


### Spacing and breakpoints

Spacing comes from the scale of blaetter-design (4 px steps): `--palm-space-2xs` 4 px, `-xs` 8, `-s` 12, `-m` 16, `-l` 20, `-xl` 24, `-2xl` 32, `-3xl` 40, plus `--palm-space-block-bottom` 30 px below blocks. New CSS uses these instead of fixed values. Breakpoints are the three of blaetter-design: `(max-width: 45rem)` for phones (`(min-width: 45.001rem)` above), `(min-width: 75rem)` and `(min-width: 88.75rem)`. Media queries cannot read custom properties, so CSS writes them out; scripts read `--blaetter-media-*` (see `js/blaetter-search.js`).

### Examples in Storybook

Storybook shows the components and, under „Examples“, combinations as the site renders them (`components/examples/`, stories only). „Examples/Forms“ replaces the sample forms of Patternlab: contact form, group (details), radios, required fields and errors, disabled and read only, description before the field. All wrappers use the form components. Whole pages are not rebuilt in Storybook; check them on the local site, the pages of `tests/style-diff/pages.txt` cover the main page types.

### Add or change a component

1. Create `components/<group>/<name>/` with `<name>.component.yml` (schema of the props, variants), `<name>.twig`, `<name>.css` (inside `@layer components { … }`) and `<name>.stories.twig`.
2. Use only design tokens from `css/tokens.css` and `css/blaetter-tokens.css`; add missing ones to `css/tokens.css`, new base colours to `tokens.json` of blaetter-design (then `make tokens`).
3. `make stories`, then check it in Storybook (`make storybook`).
4. Use it in templates with `{{ include('palm:<name>', { … }, with_context = false) }}`.
5. Check the pages with the style diff (next section), also logged in if the template has content for users.
6. Remove legacy styles only after no template uses them any more (check templates, modules and `config/sync`).

### Check a CSS change with the style diff

```bash
make style-capture NAME=before
# change templates or CSS, rebuild if needed
make style-capture NAME=after
make style-compare A=before B=after
```

Each capture starts with `drush cache:rebuild`, so no markup or CSS from earlier changes or roles is left in the caches. The test loads the pages of `tests/style-diff/pages.txt` in 375, 640, 860 and 1280 px (one width per range in which forms, buttons or the CSS of Drupal and modules change: breakpoints at 600, 720 and 1000 px; the other breakpoints only hold layout rules of the legacy styles), waits for JavaScript, fonts and images, and records about 100 CSS properties and the box of every element (including `::before` and `::after`). It reports changed properties and sizes; elements that only moved are counted. When the markup of a page changed, the elements are paired by their key (tag, id and classes along the path) like `diff`: elements with the same tag at the same place count as replaced and are compared as well (e.g. a legacy link that became `palm:button`), added and removed elements are listed per element. So a change in the header does not make the rest of the page incomparable. `ROLE=onlineabonnent` (or `ROLE=administrator` to include toolbar, contextual links and tabs) captures the pages logged in as the local test user `styletest` (mail `styletest@example.invalid`, a test address and exactly that role), which `tests/style-diff/drush/test-user.php` creates or updates; real customer accounts are not used. Only the resting state is captured, not `:hover` or `:focus`; states that need a click (flyouts, later checkout steps) are captured with steps.

Page list (`tests/style-diff/pages.txt`): `{uid}` stands for the logged-in user; flags after `#` restrict pages: `anonymous` (only without login), `login` (only with login), `fresh` (new session with an empty cart, only without login).

Cart and checkout: the list adds items to the cart and opens the checkout steps up to the address form (login step, guest, registration) and, logged in, up to the summary. Visiting them creates carts and orders. `make style-capture` removes all carts and not completed orders of `styletest` before and after the capture, so every capture starts with an empty cart, also after an interrupted one. It stores the highest ids before the capture and afterwards also deletes the carts and not completed orders of anonymous users created in between (`tests/style-diff/drush/cleanup.php`), together with their items, order products and history. With `ROLE`, the capture stops with a message if the test user or its login link can not be created. Carts of anonymous visitors of the local site during a capture are removed as well. Pages can run steps before they are captured, separated by ` | `: `click <selector>` (waits for the page a link or form button loads), `click? <selector>` (skipped when the element is missing) and `snapshot` (an additional capture at this point). The list uses them for the opened header search (`/ | click .js-search`) and for the checkout of the test user: address, payment and summary, paying by invoice (so no PayPal). The order is not completed, so the cleanup removes it; never submit the summary. Captures are stored in `tests/style-diff/snapshots/` (not in git); compare only captures taken with the same environment.

### After updates of core, Classy, EU Cookie Compliance or CAPTCHA

Run `make drupal-layer` and commit `css/drupal-layer.css` if it changed. Check the CSS libraries of the frontend for new module CSS (see CSS architecture).

### Add an npm package

```bash
make shell
npm install --save-dev --ignore-scripts <package>
```

Commit `package.json` and `package-lock.json` and check the new entries of the lockfile.

## Deployment

The project blaetter.web installs Palm with Composer. While a theme branch is not merged, the project requires it as `drupal/palm:dev-<branch>`; after merging into `master` it goes back to `dev-master`. Live only needs the files of the repository: `bundle/`, `css/`, `components/` and `templates/` are committed, `node_modules`, Storybook and the style diff are only for development. `drupal/storybook` must not be enabled on live.

The German texts of the theme settings are in `translations/de.po` (interface translation project `palm`). After a deployment that changes them, import them on the server: `vendor/bin/drush locale:import de $PWD/web/themes/contrib/palm/translations/de.po --type=not-customized --override=not-customized` (from the project root; texts changed in the interface stay).

## Troubleshooting

- **http://localhost:6006 refuses the connection:** Storybook is not running; start it with `make storybook-start` (it keeps running until `make storybook-stop` or a restart of Docker).
- **Storybook shows "Failed to fetch":** check `storybook.development` and `cors.config` in `services.yml`, run `drush cr`, and open `https://web.blaetter` once in the browser to accept the local certificate.
- **`make install` fails with permission errors:** the volume `palm_node_modules` belongs to root; `make install` hands it over first. Remove the volume with `docker volume rm palm_node_modules` to start from scratch.
- **The style diff cannot reach `web.blaetter`:** the container resolves it to the host (`host-gateway`); MAMP must accept connections from Docker.
- **The style diff reports differences without any change:** compare only captures of the same environment; first captures after `drush cr` are fine, the test warms up the caches.
