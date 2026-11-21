# ITSOFT Paper redesign progress

## Safety and scope

- Working branch: `codex/paper-redesign`.
- Local URL: `http://localhost:8080`.
- WordPress, WooCommerce, MariaDB and Mailpit run in local Docker only.
- External integrations and payment integrations are disabled locally.
- No deployment, push, production/test-server mutation, real order or real payment is permitted in this workstream.

## Sources of truth

1. Paper file **«Айтисофт — интернет-магазин · Макеты для WordPress»** in Maria team.
2. Existing WordPress/WooCommerce templates and dynamic data.
3. Current local storefront for behavior and regression comparison.

Paper inventory contains 119 top-level desktop/mobile artboards plus two nested hero reference compositions. The first implementation slice uses the desktop and 390 px home artboards, plus their shared header and footer.

## Baseline (2026-11-21)

Local services are healthy and the home page returns HTTP 200.

Automated checks passed before redesign changes:

- `node scripts/test-interface-system.mjs` — 70 cross-page checks.
- `node scripts/test-storefront-redesign.mjs` — storefront interactions, AJAX cart, menus, search, language switcher and responsive states.
- `node scripts/test-product-redesign.mjs` — product layouts and product states at 320, 393, 768, 1280 and 1440 px.
- `node scripts/test-mobile-catalog.mjs` — mobile catalog, article, account and cookie checks.

Pre-existing local notices (not caused by this redesign):

- ACF and `curio-seo-ai` translations are loaded earlier than recommended by WordPress.
- WordPress.org translation requests are blocked by the isolated local environment.

## Paper-to-code mapping

| Paper area | WordPress implementation | Status |
| --- | --- | --- |
| Shared design tokens | `assets/css/design-system.css` | Implemented locally |
| Desktop/mobile header | `header.php`, `template-parts/header/*`, shared CSS/JS | Implemented locally |
| Home hero | `template-parts/home/hero.php` | Implemented locally |
| Home category cards | `template-parts/shop-categories.php` | Implemented locally |
| Product cards / carousel | WooCommerce card template and home product sections | Implemented locally |
| Articles | `template-parts/useful-articles.php` | Implemented locally |
| Shared footer | `footer.php` | Implemented locally |
| Catalog/category/search | WooCommerce archive templates | Implemented locally |
| Product page | WooCommerce single-product templates | Verified against Paper locally |
| Cart / checkout | WooCommerce page templates | Verified against Paper locally |
| Account | WooCommerce account templates and `account.css` | Guest and authenticated states verified locally |
| Information pages and articles | Page/post/search templates | Shared shell verified locally |
| 404 | Theme template + SEO safety MU-plugin | Implemented and verified locally |

## First observed design gaps

- Current header has a separate top bar, large catalogue button and persistent search field; Paper uses one 104 px desktop header with compact text navigation and action links.
- Current desktop hero is a two-column card with raster artwork; Paper uses a centered message and envelope/licence composition.
- Current home category grid is 3 columns; Paper uses four cards in the first row and three wider cards in the second row within a 1280 px container.
- Current mobile hero hides the visual; Paper has a purpose-built 390 px composition with readable text and the envelope artwork.
- Current design tokens use `#6c4cff`, a 1222 px container and 20 px card radius; Paper uses `#7045e8`, a 1280 px container and 22 px category cards.
- Current footer content and grouping differ from Paper; functionality and legal links must be preserved while the visual hierarchy is aligned.

## Verification matrix

Every completed slice must be checked at:

- 1440×1000
- 1280×800
- 768×1024
- 390×844

Required checks: no horizontal overflow, keyboard focus, menu/search/cart interactions, WooCommerce dynamic state, browser console errors, screenshots against Paper, and the existing regression scripts.

## Change log

### 2026-11-21 — baseline

- Read the implementation brief and safety constraints.
- Opened the Paper source in Maria team and mapped the main desktop/mobile artboards.
- Created an isolated local environment and verified health.
- Captured current screenshots and completed the pre-change automated baseline.

### 2026-11-21 — Paper shell and home slice

- Activated the Paper palette, 1280 px container and shared typography tokens.
- Rebuilt the desktop header as one 104 px shell with the Paper navigation order.
- Rebuilt the mobile header as a 64 px shell with four equal 44 px actions and the Paper account/cart order.
- Added accessible catalogue, help and expanding search interactions while retaining the existing WooCommerce catalogue panel.
- Replaced the heavy home hero raster with an HTML/CSS envelope composition and kept the heading, copy and CTA editable through the existing front-page fields.
- Aligned the category section to the 12-column desktop and 2-column mobile Paper layouts.
- Changed the popular-products composition to three desktop cards and a 292 px mobile horizontal rail.
- Changed home articles to a 282 px mobile horizontal rail and restored native article covers.
- Aligned footer hierarchy, copy, colours and responsive grouping to the Paper artboards while preserving legal and DUALWEB links.
- Added `scripts/test-paper-redesign.mjs` and captured local QA screenshots in `artifacts/paper-redesign/`.
- All 20 Paper shell/home checks pass at 1440×1000 and 390×844, including overflow, component geometry and interactions.

The legacy storefront suite still reports visual-contract failures for the superseded palette, 1222 px container and four-card home grid. Its interaction checks (catalogue, search, cart, quick buy and no-JavaScript catalogue) continue to pass. These obsolete visual assertions will be replaced page-by-page as each Paper slice is implemented.

### 2026-11-21 — Paper catalogue slice

- Replaced the legacy left category sidebar with the Paper top category rail and version chips while preserving every category and subcategory URL.
- The first real top-level category is selected by default on the main catalogue; taxonomy pages select their actual root category.
- Reused the existing transparent category SVG artwork and kept WooCommerce term thumbnails as a fallback.
- Expanded the desktop product grid to four columns, retained responsive three/two-column tablet stages and aligned the 390 px layout to one product card per row.
- Restyled search, result count, sorting popover, product cards and SEO description with the shared Paper tokens.
- Preserved WooCommerce ordering, category-scoped search, AJAX pagination, product variations and add-to-cart behavior.
- Extended `scripts/test-paper-redesign.mjs` with desktop/mobile catalogue checks and screenshots.
- All 27 Paper checks pass, including category navigation, four-column desktop products, one-column mobile products, search/sort presence and zero horizontal overflow.

### 2026-11-21 — commerce and account verification slice

- Compared the existing product, cart, checkout and account compositions with their Paper artboards after the shared shell/token migration.
- Kept the mature WooCommerce templates instead of duplicating them: their card geometry, progress steps, form grouping and responsive order already match the Paper system.
- Verified simple, variable, unavailable and already-in-cart product states at 320, 393, 768, 1280 and 1440 px.
- Verified that a second click on an already-added product opens the cart without increasing quantity.
- Added Paper acceptance checks and desktop/mobile screenshots for filled cart, checkout and guest account entry.
- Confirmed that the redundant manual cart update button stays hidden, the coupon remains inside its card, and checkout/account fields stay inside the viewport.
- `node scripts/test-product-redesign.mjs` passes all product and cart-state checks.
- `node scripts/test-interface-system.mjs` passes all 70 cross-page checks at 320, 393, 768, 1280 and 1440 px.
- `node scripts/test-paper-redesign.mjs` passes all 37 Paper shell, catalogue, cart, checkout and guest-account checks.

### 2026-11-21 — supporting pages and hard-404 slice

- Verified FAQ, reviews, downloads, protected distribution, article and search-result pages in the shared Paper shell at 1280 and 390 px.
- Added those routes to the Paper acceptance suite with checks for Inter, shared header/footer, form containment and horizontal overflow.
- Found that the enabled Curio SEO option redirected every missing URL to the home page with HTTP 301, producing a search-engine soft-404.
- Added `itsoft-seo-safety.php` as a small MU-plugin that disables only the `redirect_404_home` module at runtime without editing the third-party plugin or its stored settings.
- Added a responsive branded `404.php` with catalogue and home recovery actions.
- Updated the local Docker mount so the same MU-plugin is exercised in the isolated acceptance environment.
- Verified a random missing URL now returns `HTTP/1.1 404 Not Found` and renders the branded page at desktop and mobile sizes.
- `node scripts/test-paper-redesign.mjs` passes all 52 Paper and cross-page shell checks.

### 2026-11-21 — authenticated account verification

- Created a temporary customer only in the isolated local database, ran the authenticated suite and removed the account immediately afterwards.
- Verified dashboard, orders, licence keys and profile pages at 393, 768, 1280 and 1440 px where applicable.
- Verified the legacy address URL redirects to the supported profile screen.
- Verified desktop and mobile logout confirmation dialogs cover the viewport, keep focus in the dialog and do not log the customer out when cancelled.
- `node scripts/test-account-responsive.mjs` passes all guest, recovery, authenticated, navigation, overflow and logout checks.

### 2026-11-21 — completed Paper implementation and acceptance

- Completed every public Paper family: home, catalogue, product, purchase, account, articles, help/downloads, navigation/search, legal documents and hard 404.
- Rebuilt the filled mobile cart to the Paper composition and verified coupon, quantity, removal, total, checkout CTA and supporting information without horizontal overflow.
- Covered guest and authenticated checkout, optional coupon/note controls, e-mail validation, waiting, failed and paid order states with isolated local fixtures.
- Added the paid-order e-mail preview action and verified the real branded key e-mail through local Mailpit.
- Completed login, registration, password recovery, dashboard, profile, populated/empty orders, order detail and populated/empty licence archive states.
- Protected licence values from initial HTML; reveal now requires a nonce and a fresh ownership check, while foreign order and assignment access is rejected.
- Added desktop/mobile account-data screenshots and an 18-check browser suite for order history, detail, licence reveal/copy and access control.
- Final `test-paper-redesign.mjs`, `test-account-responsive.mjs`, `test-paper-account-data.mjs`, account smoke and licence-order smoke suites all pass locally.
- The acceptance matrix now contains no remaining `audit` or `fixture` states; all 119 top-level artboards plus the two nested hero references are accounted for.
