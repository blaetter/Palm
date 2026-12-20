# Style diff

Regression test for CSS changes: compares the computed styles of the test pages before and after a change.

```bash
make style-capture NAME=before
# change templates or CSS, rebuild if needed
make style-capture NAME=after
make style-compare A=before B=after
```

Each capture starts with `drush cache:rebuild`, so no markup or CSS from earlier changes or roles is left in the caches. The test loads the pages of `tests/style-diff/pages.txt` in 375, 640, 860 and 1280 px (one width per range in which forms, buttons or the CSS of Drupal and modules change: breakpoints at 600, 720 and 1000 px; the other breakpoints only hold layout rules of the legacy styles), waits for JavaScript, fonts and images, and records about 100 CSS properties and the box of every element (including `::before` and `::after`). It reports changed properties and sizes; elements that only moved are counted. When the markup of a page changed, the elements are paired by their key (tag, id and classes along the path) like `diff`: elements with the same tag at the same place count as replaced and are compared as well (e.g. a legacy link that became `palm:button`), added and removed elements are listed per element. So a change in the header does not make the rest of the page incomparable. `ROLE=onlineabonnent` (or `ROLE=administrator` to include toolbar, contextual links and tabs) captures the pages logged in as the local test user `styletest` (mail `styletest@example.invalid`, a test address and exactly that role), which `tests/style-diff/drush/test-user.php` creates or updates; real customer accounts are not used. Only the resting state is captured, not `:hover` or `:focus`; states that need a click (flyouts, later checkout steps) are captured with steps.

## Pages and steps

Page list (`tests/style-diff/pages.txt`): `{uid}` stands for the logged-in user; flags after `#` restrict pages: `anonymous` (only without login), `login` (only with login), `fresh` (new session with an empty cart, only without login).

## Cart and checkout

The list adds items to the cart and opens the checkout steps up to the address form (login step, guest, registration) and, logged in, up to the summary. Visiting them creates carts and orders. `make style-capture` removes all carts and not completed orders of `styletest` before and after the capture, so every capture starts with an empty cart, also after an interrupted one. It stores the highest ids before the capture and afterwards also deletes the carts and not completed orders of anonymous users created in between (`tests/style-diff/drush/cleanup.php`), together with their items, order products and history. With `ROLE`, the capture stops with a message if the test user or its login link can not be created. Carts of anonymous visitors of the local site during a capture are removed as well. Pages can run steps before they are captured, separated by ` | `: `click <selector>` (waits for the page a link or form button loads), `click? <selector>` (skipped when the element is missing) and `snapshot` (an additional capture at this point). The list uses them for the opened header search (`/ | click .js-search`) and for the checkout of the test user: address, payment and summary, paying by invoice (so no PayPal). The order is not completed, so the cleanup removes it; never submit the summary. Captures are stored in `tests/style-diff/snapshots/` (not in git); compare only captures taken with the same environment.

## Troubleshooting

- **The style diff cannot reach `web.blaetter`:** the container resolves it to the host (`host-gateway`); MAMP must accept connections from Docker.
- **The style diff reports differences without any change:** compare only captures of the same environment; first captures after `drush cr` are fine, the test warms up the caches.
