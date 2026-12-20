# Palm

Drupal theme of [www.blaetter.de](https://www.blaetter.de) (»Blätter für deutsche und internationale Politik«), installed with Composer as `drupal/palm` into the project blaetter.web. Developed and tested with Drupal 11.4.

The theme moves from a Patternlab based styleguide to single directory components:

- **Legacy styles:** `bundle/` is built in the styleguide repository [blaetter-theme](https://github.com/blaetter/blaetter-theme). Do not edit it here.
- **Components:** new markup and CSS live in `components/` as [single directory components](https://www.drupal.org/docs/develop/theming-drupal/using-single-directory-components). [Storybook](https://storybook.js.org/) shows them as a living styleguide.

More details: [CSS and templates](docs/css.md), [style diff](docs/style-diff.md).

## Structure

| Path | Content |
|---|---|
| `bundle/` | Legacy CSS, JS and fonts (generated) |
| `components/` | Components (`atoms/`, `molecules/`) and combined examples for Storybook (`examples/`) |
| `css/layers.css`, `css/drupal-layer.css` | Order of the cascade layers; CSS of core and modules in the layer `legacy` (generated) |
| `css/blaetter-tokens.css`, `css/tokens.css` | Design tokens: copy from [blaetter-design](https://github.com/blaetter/blaetter-design) (do not edit), additions of the theme |
| `css/`, `js/` (other files) | One feature each, e.g. footnotes, next article, reading progress, cart, promo banner; described at the top of the file, loaded through `palm.libraries.yml` |
| `templates/` | Drupal templates, they pass data to the components |
| `scripts/`, `tests/style-diff/` | Build scripts, colour check, regression test for CSS |
| `docker-compose.yml`, `Makefile`, `.storybook/` | Development environment |

## Rules for CSS

- All CSS is in a cascade layer: `legacy`, then `components`. CSS without a layer wins over the theme, so the CSS of a new module has to be added to the layer ([how](docs/css.md#cascade-layers)).
- Only design tokens for colours and spacing; `make tokens-check` finds colour values. New base colours go into blaetter-design.
- Breakpoints: `(max-width: 45rem)` for phones, `(min-width: 75rem)`, `(min-width: 88.75rem)`.
- A context adjusts a component through its [custom properties](docs/css.md#custom-properties-of-the-components), not through selectors.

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
- Optional: `$settings['palm_title_prefix'] = 'LOKAL';` in `settings.php` puts this text in front of every page title (module blaetter_formatters). Never set it on live.

## Docker environment

npm and its packages run only in containers, never on the host, so they have no access to SSH keys, credentials or `web/sites`. The containers see the theme (read and write), core, the contrib modules and themes (read only); `node_modules` is in a Docker volume. They can still change files of the theme: check `git diff` before committing. Drush runs on the host.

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

### Add or change a component

1. Create `components/<group>/<name>/` with `<name>.component.yml` (schema of the props, variants), `<name>.twig`, `<name>.css` (inside `@layer components { … }`) and `<name>.stories.twig`.
2. Use only design tokens from `css/tokens.css` and `css/blaetter-tokens.css`; add missing ones to `css/tokens.css`, new base colours to `tokens.json` of blaetter-design (then `make tokens`).
3. `make stories`, then check it in Storybook (`make storybook`).
4. Use it in templates with `{{ include('palm:<name>', { … }, with_context = false) }}`.
5. Check the pages with the style diff (below), also logged in if the template has content for users.
6. Remove legacy styles only after no template uses them any more (check templates, modules and `config/sync`).

Storybook shows components and combinations of them („Examples“), no whole pages; check those on the local site.

### Check a CSS change with the style diff

```bash
make style-capture NAME=before
# change templates or CSS, rebuild if needed
make style-capture NAME=after
make style-compare A=before B=after
```

`ROLE=onlineabonnent` (or `administrator`) captures as a logged-in test user. Pages, steps and limits: [docs/style-diff.md](docs/style-diff.md).

### After updates of core, Classy, EU Cookie Compliance or CAPTCHA

Run `make drupal-layer` and commit `css/drupal-layer.css` if it changed. Check for new module CSS and compare the [overridden templates](docs/css.md#templates-of-modules).

### Add an npm package

```bash
make shell
npm install --save-dev --ignore-scripts <package>
```

Commit `package.json` and `package-lock.json` and check the new entries of the lockfile.

## Deployment

`make deploy` of blaetter.web brings the committed files and imports `translations/de.po`; nothing is built on the servers. `drupal/storybook` must not be enabled on live.

## Troubleshooting

- **http://localhost:6006 refuses the connection:** Storybook is not running; start it with `make storybook-start` (it keeps running until `make storybook-stop` or a restart of Docker).
- **Storybook shows "Failed to fetch":** check `storybook.development` and `cors.config` in `services.yml`, run `drush cr`, and open `https://web.blaetter` once in the browser to accept the local certificate.
- **`make install` fails with permission errors:** the volume `palm_node_modules` belongs to root; `make install` hands it over first. Remove the volume with `docker volume rm palm_node_modules` to start from scratch.
