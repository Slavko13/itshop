# ITSOFT Paper artboard acceptance matrix

Source: Paper file **«Айтисофт — интернет-магазин · Макеты для WordPress»**, page **«Макеты для вёрстки · компьютер и телефон»**.

The source page contains **162 top-level artboards**. The matrix also records two nested hero reference compositions. A row is complete only after the corresponding WordPress route/state has been compared against Paper at the named viewport, the interaction has been exercised, and the result is covered by current local QA. Desktop and mobile are separate acceptance targets.

Status legend:

- `implemented` — route or state is present in the local implementation. Review the matching `result.json` and diff before accepting visual parity.
- `recheck` — previously implemented state which must be visually re-confirmed after shared component changes.
- `audit` — route exists, but exact Paper comparison or a state-specific check is still required.
- `fixture` — the visual state needs an isolated local fixture; it must not be produced by a real payment or production mutation.
- `blocked` — the Paper state has no active backend integration in the current project; the exact dependency and next action are documented.
- `reference` — handoff/reference artboard, not a separate public route.

After Paper was reconnected, every original in the matrix was saved locally. The two handoff references are under `artifacts/redesign/reference/<paper-id>/`. Captured routes and states have a native export, a local screenshot, an overlay, a pixel diff, and comparison metadata under `artifacts/redesign/parity/<paper-id>/`. The comparison metadata records data differences, fixture-only states, and missing dependencies.

The [latest geometry verification](./redesign-audit.md#сверка-от-29-ноября) records measured frames and local test evidence for the catalogue, search, consent, product, purchase, account and support screens. [The server-side follow-ups](./redesign-backend-blockers.md) cover the data and events required for acceptance.

## Reference boards — 2 top-level references + 2 nested hero references

| Paper ID | Artboard | Target | Status |
| --- | --- | --- | --- |
| `1O08-0` | Start here / section index | Handoff index | reference |
| `1ZEA-0` | Catalogue user route and state map | Handoff reference | reference |
| `1SUW-1` | Home — licences in email, 1440 | `/` hero and navigation at native width | compared |
| `1EBP-0` | First screen — envelope and pixels, 390 | `/` mobile hero at native width | compared |

## 1. Home and catalogue — 42

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `10FK-0`, `116R-0` | 1.01 Home, 1440 / 390 | `/` | implemented |
| `11IK-0`, `11S5-0` | 1.02 Licence catalogue, 1440 / 390 | `/shop/` | implemented |
| `11VS-0`, `125D-0` | 1.03 Sorting open, 1440 / 390 | shop/category ordering popover | implemented |
| `129L-0`, `12HE-0` | 1.04 Microsoft Office, 1440 / 390 | `/product-category/microsoft-office/` | implemented |
| `12LQ-0`, `12Q6-0` | 1.05 Empty Microsoft 365, 1440 / 390 | empty product category fixture | implemented |
| `12UM-0`, `12Z7-0` | 1.06 Microsoft Windows, 1440 / 390 | `/product-category/microsoft-windows/` | implemented |
| `132C-0`, `135Q-0` | 1.07 Empty SQL Server, 1440 / 390 | empty product category fixture | implemented |
| `1UB6-0`, `1UJ2-0` | 1.08 Expanded sidebar filter | shop/category tree; desktop/mobile | implemented |
| `1UQR-0`, `1UVM-0` | 1.09 Catalogue no results | product search with impossible query | implemented |
| `1UYI-0`, `1V40-0` | 1.10 Catalogue results | `/?s=windows&post_type=product` | implemented |
| `1VBN-0`, `1VIU-0` | 1.11 Variable product key picker | cart action, no selection | implemented |
| `1VMY-0`, `1VU7-0` | 1.12 Variable key selected | picker selected state | implemented |
| `1VYD-0`, `1W57-0` | 1.13 Product added notice and badge | catalogue add success | implemented |
| `1W8Y-0`, `1WG8-0` | 1.14 Quick buy key picker | quick action, no selection | implemented |
| `1WKF-0`, `1WRT-0` | 1.15 Quick buy selection | selected then exactly one add | implemented |
| `1WWG-0`, `1X2V-0` | 1.16 Applied sorting | sorted archive/query retained | implemented |
| `1X6B-0`, `1XHY-0` | 1.17 Last catalogue page | final page and scroll restoration | implemented |
| `1XNW-0`, `1Y1R-0` | 1.18 Cart after variable quick buy | isolated cart fixture | implemented |
| `1XV4-0`, `1Y6W-0` | 1.19 Cart with selected key type | isolated cart fixture | implemented |
| `1YB2-0`, `1YIA-0` | 1.20 Cart after simple quick buy | isolated cart fixture | implemented |
| `1Z56-0`, `1ZBA-0` | 1.21 Recoverable catalogue load error | intercepted page-2 failure and retry | implemented |

## 2. Product card — 18

| Paper IDs | Artboard family | WooCommerce state | Status |
| --- | --- | --- | --- |
| `1394-0`, `13KB-0` | 2.01 Office 2024 with five reviews | simple product + reviews | implemented |
| `13PB-0`, `13XJ-0` | 2.02 Office 2024 before first review | simple product + no reviews | implemented |
| `142J-0`, `144H-0` | 2.03 Key type choice | variable product, no option selected | implemented |
| `1465-0`, `1483-0` | 2.04 Key type selected | variable product, variation selected | implemented |
| `1ZX0-0`, `200D-0` | 2.05 Reviews 5 of 8 | isolated product review fixture | implemented |
| `203Q-0`, `209H-0` | 2.06 All 8 reviews | isolated product review fixture, no duplicates | implemented |
| `20F0-0`, `20NK-0` | 2.07 Out of stock | unavailable product/variation | implemented |
| `20TQ-0`, `20W6-0` | 2.08 Invalid stock e-mail | notification validation | compared with local fixture; real validation verified locally |
| `20XX-0`, `210B-0` | 2.09 Stock request accepted | notification request stored | compared with local fixture; persistence and delivery verified in Mailpit |

## 3. Purchase — 20

| Paper IDs | Artboard family | WooCommerce target/state | Status |
| --- | --- | --- | --- |
| `149R-0`, `14FL-0` | 3.01 Filled cart | `/cart/` with product | implemented |
| `14JK-0`, `14NI-0` | 3.02 Empty cart | `/cart/` empty and empty after removal | compared; shared footer differences |
| `14PT-0`, `14V5-0` | 3.03 Guest checkout | `/checkout/`, guest | implemented |
| `14ZU-0`, `155N-0` | 3.04 Coupon and order note | checkout expanded optional controls | compared; configured gateway and cart data differ |
| `15BG-0`, `15GR-0` | 3.05 Account checkout | `/checkout/`, authenticated customer | compared with an existing local account |
| `15M2-0`, `15RI-0` | 3.06 Email validation error | intercepted WooCommerce mismatch response | compared; no checkout request reached the server |
| `15WB-0`, `160N-0` | 3.07 Waiting for payment | local in-memory status and actual receipt template | fixture compared |
| `164D-0`, `168P-0` | 3.08 Payment error | local in-memory status and actual retry-link template | fixture compared; no payment attempted |
| `16CF-0`, `16GR-0` | 3.09 Paid order | local in-memory status and actual receipt template | fixture compared; no fulfillment or delivery invoked |
| `16KJ-0`, `16L3-0` | 3.10 Email with key | local render of the WooCommerce email template | fixture compared; no email sent |

## 4. Account — 30

| Paper IDs | Artboard family | WordPress target/state | Status |
| --- | --- | --- | --- |
| `16LN-0`, `16PX-0` | 4.01 Login | `/my-account/`, guest | implemented |
| `16SJ-0`, `16VV-0` | 4.02 Registration | registration panel | implemented |
| `16YF-0`, `171Z-0` | 4.03 Reset link request | `/my-account/lost-password/` | implemented |
| `174F-0`, `177W-0` | 4.04 Reset email sent | successful reset request fixture | implemented |
| `17A9-0`, `17DX-0` | 4.05 New password | valid local reset token fixture | implemented |
| `17GH-0`, `17JV-0` | 4.06 Password updated | completed reset fixture | implemented |
| `17N9-0`, `17QO-0` | 4.07 Expired reset link | expired local token fixture | implemented |
| `17U3-0`, `17Z9-0` | 4.08 Dashboard | `/my-account/`, authenticated | implemented |
| `1826-0`, `186V-0` | 4.09 Orders | `/my-account/orders/` with order | implemented |
| `189C-0`, `18DI-0` | 4.10 No purchases | `/my-account/orders/` empty | compared; the existing license archive link remains visible |
| `18FX-0`, `18KH-0` | 4.11 Order detail | `/my-account/view-order/{id}/` | implemented |
| `18NA-0`, `18RL-0` | 4.12 Licence key revealed | existing local account and protected reveal endpoint | compared; fixture contains more than one purchase |
| `18U5-0`, `18YJ-0` | 4.13 Key copied | copied feedback state | compared with the local fixture and a test clipboard |
| `192X-0`, `1973-0` | 4.14 Subscription access | subscription entitlement and instruction for the purchased service | blocked; original renders saved. The current shop has no subscription entitlement or instruction mapping. |
| `199I-0`, `19FY-0` | 4.15 Profile | `/my-account/edit-account/` | compared; local fixture has no temporary-password notification |

## 5. Articles — 4

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `19IN-0`, `19PO-0` | 5.01 All articles | articles archive/page | implemented |
| `19VM-0`, `1A19-0` | 5.02 Windows 11 installation article | article permalink | implemented |

## 6. Help and downloads — 20

| Paper IDs | Artboard family | WordPress target/state | Status |
| --- | --- | --- | --- |
| `1A4I-0`, `1A8B-0` | 6.01 How to buy | information page | implemented |
| `1AB4-0`, `1AFK-0` | 6.02 FAQ | FAQ page and accordion | implemented |
| `1AIJ-0`, `1ANY-0` | 6.03 Customer reviews | reviews page and form | implemented |
| `1AQN-0`, `1AUJ-0` | 6.04 Returns and exchanges | information page | implemented |
| `1AWS-0`, `1B3M-0` | 6.05 Download programs | downloads landing page | implemented |
| `1B86-0`, `1BE5-0` | 6.06 All distributions | distribution archive | implemented |
| `1BK4-0`, `1BP4-0` | 6.07 Office distributions | download taxonomy | implemented |
| `1BU4-0`, `1BYE-0` | 6.08 Office applications | nested download taxonomy | implemented |
| `1C2O-0`, `1C6A-0` | 6.09 Empty distribution search | no-results search state | implemented |
| `1C9W-0`, `1CES-0` | 6.10 Microsoft Project distribution | protected distribution detail | implemented |

## 7. Navigation and search — 18

| Paper IDs | Artboard family | UI state | Status |
| --- | --- | --- | --- |
| `1CH6-0`, `1CK2-0` | 7.01 Catalogue menu | desktop dropdown / mobile drawer | implemented |
| `1CM0-0`, `1COW-0` | 7.02 Office submenu | expanded category branch | implemented |
| `1CQW-0`, `1CTS-0` | 7.03 Windows submenu | expanded category branch | implemented |
| `1CV8-0`, `1CY4-0` | 7.04 Help menu | desktop dropdown / mobile drawer | implemented |
| `1CZP-0`, `1D2L-0` | 7.05 Search suggestions | expanded search state | implemented |
| `1D40-0`, `1D96-0` | 7.06 Search results | `/search/?s=...` / WordPress search | implemented |
| `1DC4-0`, `1DFP-0` | 7.07 Empty search results | no-results query | implemented |
| `1DIA-0`, `1DLO-0` | 7.08 Hard 404 | unknown URL, HTTP 404 | implemented |
| `1YMD-0`, `1Z9V-0` | 7.09 Search opening | focus, Escape and focus return | implemented |

## 8. Documents — 8

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `1DO2-0`, `1DRX-0` | 8.01 User agreement | legal page | implemented |
| `1DVS-0`, `1DZM-0` | 8.02 Privacy policy | legal page | implemented |
| `1E2G-0`, `1E6B-0` | 8.03 Offer | legal page | implemented |
| `21JY-0`, `221K-0` | 8.04 Cookie consent | exact copy, accept/close and Metrika gating | implemented |

## Completion gate

The redesign is complete only when:

1. every `audit`, `fixture` and `blocked` row is `implemented` or explicitly `not applicable` with a documented reason;
2. all four required viewports (1440×1000, 1280×800, 768×1024, 390×844) have zero horizontal overflow;
3. catalogue, search, cart, checkout, account, downloads, menus and all local state fixtures pass interaction tests;
4. local screenshots are visually reviewed against the exact Paper JSX/computed styles;
5. no external deployment, real payment, or production mutation was used during acceptance.

The stock-notification comparisons for 2.08 and 2.09 use isolated local `WP_DEBUG` fixtures. A separate end-to-end test exercises the actual registration, WooCommerce stock transition, delivery retry and local Mailpit. Account state 4.14 requires a source for the purchased subscription entitlement, instructions, and expiry. Its two original exports have blocker metadata. Purchase status and email previews use local fixtures with outbound integrations disabled.
