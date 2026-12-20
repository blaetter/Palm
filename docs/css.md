# CSS and templates of Palm

Background for working on the theme, the overview is in the [README](../README.md).

## Cascade layers

All CSS of the frontend lives in [cascade layers](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer). Later layers win, regardless of selector specificity:

1. `legacy`: first the CSS of Drupal core, Classy and the modules the frontend loads (`css/drupal-layer.css`), then `bundle/palm.css` (wrapped into the layer by blaetter-theme). Within this layer, specificity and order decide exactly as before the layers, so e.g. a more specific Classy rule still wins over `palm.css`. The original files are removed via `libraries-override` in `palm.info.yml`, because CSS outside of any layer always wins over layered CSS.
2. `components`: the CSS of the components in `components/`.

Only the tokens (`css/blaetter-tokens.css`, `css/tokens.css`), `@property` rules and the CSS of the admin UI are outside of a layer. Toolbar, contextual links, shortcuts and Devel only load for editors and administrators and only style their own elements; a comparison as administrator showed no differences, so they stay unlayered (they win over the theme, keep that in mind for components near them). Palm moves the pencils of the contextual links out of the blocks with `css/contextual.css` (unlayered as well, added via `libraries-extend`): above the top right corner when hovering, in a row of their own inside the block in the edit mode of the toolbar. When a new module brings CSS to the frontend, add it to `scripts/build-drupal-layer.mjs` (in the order Drupal loads it) and to `libraries-override`, otherwise it wins over the theme. Libraries with JavaScript or extended by Classy only lose their CSS files there; files that Stable replaced are given with their Stable path (`/themes/contrib/stable/…`).

## Custom properties of the components

Components are configured by their context through custom properties instead of contextual selectors:

- `palm:button`: the button or a parent may set `--palm-button-padding`, `--palm-button-radius`, `--palm-button-display` and `--palm-button-white-space` (inherited), the button itself may get `--palm-button-space-after` (not inherited, see `@property` in `button.css`); for the primary variant also `--palm-button-font-weight`.
- `palm:input`, `palm:select`, `palm:textarea`: the field or a parent may set `--palm-field-width`, `--palm-field-max-width`, `--palm-field-height`, `--palm-field-border` and `--palm-field-padding`.
- `palm:form-item` (label, field, description, error message of every Drupal form element; keeps the classes of Classy): it sets the spacing of form items, the labels (bold before the field, normal after checkboxes and radios), description and error message, and handles Drupal's option groups and table rows itself. A context may set `--palm-form-item-space-before` and `--palm-form-item-space-after` on the form item (not inherited), e.g. the first or last child of a box or the password fields.
- `palm:details` (collapsible group): directly in a form a section with a large summary and without border, nested a box with a border. Its selectors have the specificity of one class, so contexts like the CAPTCHA box of administrators (`css/captcha.css`) still adjust it; the element itself may set `--palm-details-space-before`/`-after`.
- `palm:fieldset` and `palm:form-actions`: the fieldset or bar itself may set `--palm-fieldset-space-before`/`-after` and `--palm-form-actions-space-before`/`-after` (not inherited), e.g. the last child of a box. The actions bar puts its buttons in a row at the right on wide screens and below each other on phones; it sets the spacing of buttons through `--palm-button-space-after`.
- `palm:icon-button` (round button with a symbol only, e.g. the remove button of the cart): the button or a parent may set `--palm-icon-button-size`, `--palm-icon-button-background`, `--palm-icon-button-background-hover` and `--palm-icon-button-color`; its position belongs to the context.
- `palm:search-form` (molecule of `palm:input` and `palm:button`): a parent may set `--palm-search-form-height`, `--palm-search-form-color` and `--palm-search-form-font-size`; the molecule configures its field and button through their properties. Drupal's search forms (header block and search page) do not use its template: `palm_form_alter()` gives them the classes of the molecule and attaches its library, so keep the structure of `search-form.twig` and the alter in sync.

Legacy rules in blaetter-theme set these properties where buttons and fields used to be adjusted by context (e.g. header, search form, form actions, cart quantity, cookie banner). Buttons take the font of their context, like the legacy buttons.

## Templates and components

`templates/form/` renders the form elements of all Drupal forms with the molecule `palm:form-item`, fieldsets with `palm:fieldset`, details with `palm:details`, the actions bar with `palm:form-actions` and their fields and buttons with the form atoms, `palm:button` and, for the remove button of the cart, `palm:icon-button`.

### Links as buttons in forms

Links with the class `button` in the actions of any form are rendered as `palm:button` at the end of `palm_form_alter()`; the variant follows `button--danger--reversed`, `button--danger` and `button--reversed`. They have to be link elements (`#type => link`); links that a module renders to markup itself are not found. A `#process` callback copies the id that the form builder assigns while it builds the form (e.g. `edit-delete`).

### Templates of modules

Palm overrides templates of modules and uses components in them: the cookie banner of EU Cookie Compliance (`templates/content/eu_cookie_compliance_*.html.twig`) and the embed block of blaetter_formatters (`templates/content/blaetter_embed_block.html.twig`). The add-to-cart link and the link to choose a bonus that NodeShop adds to the links of products are replaced by `palm:button` in `palm_preprocess_links()`. After updates of these modules, compare the templates with the module versions. Their JavaScript finds the buttons by classes (`agree-button`, `eu-cookie-compliance-save-preferences-button`, `blaetter-embed-consent`, …), so keep these classes. EU Cookie Compliance renders the banner into a string for `drupalSettings`; therefore `palm.info.yml` attaches the button library to the banner library with `libraries-extend`.

The ALTCHA widget of the captcha injects its own CSS outside of any layer, so it wins over the theme. Palm does not override it but sets the custom properties the widget reads (`--altcha-color-base`, `--altcha-color-border`, `--altcha-border-radius`, `--altcha-max-width`, …) and styles its label in `css/captcha.css`. Administrators who skip the CAPTCHA see a box with links instead (`details.captcha-admin-links`), styled in the same file. The CAPTCHA module attaches no library to that box, so `css/captcha.css` is a global library of the theme.

### Page title on error pages

The page title is a block: in the hero on some paths (e.g. `/warenkorb/*`, `/autoren/*`, `/user/*`), in the content on all others, chosen by the paths in the visibility of the two blocks (configuration). Error pages (401, 403, 404) are shown under the requested path, so `palm_error_page_title()` always gives them the title block of the content and removes the one of the hero. Its visibility stays as it is.

## Colours

All colours come from blaetter-design (`tokens.json` there is the only source). `css/blaetter-tokens.css` brings the base colours as `--palm-color-*`; `css/tokens.css` adds semantic names (`text`, `link`, `action`, `danger`, `error` …) that point to them. CSS and stories in `css/` and `components/` use only these custom properties, never colour values; `make tokens-check` enforces it. Grey text is `--palm-color-muted` (#6B6B6B); `--palm-color-grey-text` (#808080) is for borders of fields and buttons only. Focus is a 2 px frame in `--palm-color-focus`. The legacy styles in `bundle/palm.css` take the same colours from blaetter-theme, checked there by `make colors-check`.

The only colours editors choose are those of the promo banner (theme settings): they reach the page as `--palm-promo-background` and `--palm-promo-text` (`css/promo.css`); the settings form offers the colours of `css/blaetter-tokens.css` as swatches and shows the contrast live (`js/promo-settings.js`; the same formula warns on saving, `palm_contrast_ratio()` in `palm.theme`). Its graphics (palm, palm in a snow globe) are luminance masks made from the red and white logos (red turned black), so they take both colours; a new graphic needs such a mask as well.

## Spacing and breakpoints

Spacing comes from the scale of blaetter-design (4 px steps): `--palm-space-2xs` 4 px, `-xs` 8, `-s` 12, `-m` 16, `-l` 20, `-xl` 24, `-2xl` 32, `-3xl` 40, plus `--palm-space-block-bottom` 30 px below blocks. New CSS uses these instead of fixed values. Breakpoints are the three of blaetter-design: `(max-width: 45rem)` for phones (`(min-width: 45.001rem)` above), `(min-width: 75rem)` and `(min-width: 88.75rem)`. Media queries cannot read custom properties, so CSS writes them out; scripts read `--blaetter-media-*` (see `js/blaetter-search.js`).
