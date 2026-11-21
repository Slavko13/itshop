# ITSOFT Paper artboard acceptance matrix

Source: Paper file **«Айтисофт — интернет-магазин · Макеты для WordPress»**, page **«Макеты для вёрстки · компьютер и телефон»**.

The source page contains **121 top-level artboards**. A row is complete only after the corresponding WordPress route/state has been compared against Paper at the named viewport, the interaction has been exercised, and the result is covered by local QA. Desktop and mobile are separate acceptance targets.

Status legend:

- `implemented` — code and local acceptance match the artboard family.
- `audit` — route exists, but exact Paper comparison or a state-specific check is still required.
- `fixture` — the visual state needs an isolated local fixture; it must not be produced by a real payment or production mutation.
- `reference` — handoff/reference artboard, not a separate public route.

## Reference boards — 3

| Paper ID | Artboard | Target | Status |
| --- | --- | --- | --- |
| `1O08-0` | Start here / section index | Handoff index | reference |
| `10PX-0` | Home — licences in email, 1440 | `/` hero reference | implemented |
| `1TC8-1` | Home — licences in email, 390 | `/` mobile hero reference | implemented |

## 1. Home and catalogue — 14

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `10FK-0`, `116R-0` | 1.01 Home, 1440 / 390 | `/` | implemented |
| `11IK-0`, `11S5-0` | 1.02 Licence catalogue, 1440 / 390 | `/shop/` | implemented |
| `11VS-0`, `125D-0` | 1.03 Sorting open, 1440 / 390 | shop/category ordering popover | implemented |
| `129L-0`, `12HE-0` | 1.04 Microsoft Office, 1440 / 390 | `/product-category/microsoft-office/` | implemented |
| `12LQ-0`, `12Q6-0` | 1.05 Microsoft Windows, 1440 / 390 | `/product-category/microsoft-windows/` | implemented |
| `12UM-0`, `12Z7-0` | 1.06 Empty Microsoft 365, 1440 / 390 | empty product category fixture | implemented |
| `132C-0`, `135Q-0` | 1.07 Empty SQL Server, 1440 / 390 | empty product category fixture | implemented |

## 2. Product card — 8

| Paper IDs | Artboard family | WooCommerce state | Status |
| --- | --- | --- | --- |
| `1394-0`, `13KB-0` | 2.01 Office 2024 with five reviews | simple product + reviews | implemented |
| `13PB-0`, `13XJ-0` | 2.02 Office 2024 before first review | simple product + no reviews | implemented |
| `142J-0`, `144H-0` | 2.03 Key type choice | variable product, no option selected | implemented |
| `1465-0`, `1483-0` | 2.04 Key type selected | variable product, variation selected | implemented |

## 3. Purchase — 20

| Paper IDs | Artboard family | WooCommerce target/state | Status |
| --- | --- | --- | --- |
| `149R-0`, `14FL-0` | 3.01 Filled cart | `/cart/` with product | audit |
| `14JK-0`, `14NI-0` | 3.02 Empty cart | `/cart/` empty | audit |
| `14PT-0`, `14V5-0` | 3.03 Guest checkout | `/checkout/`, guest | audit |
| `14ZU-0`, `155N-0` | 3.04 Coupon and order note | checkout expanded optional controls | audit |
| `15BG-0`, `15GR-0` | 3.05 Account checkout | `/checkout/`, authenticated customer | fixture |
| `15M2-0`, `15RI-0` | 3.06 Email validation error | invalid guest checkout fixture | fixture |
| `15WB-0`, `160N-0` | 3.07 Waiting for payment | local mock order status | fixture |
| `164D-0`, `168P-0` | 3.08 Payment error | local mock gateway failure | fixture |
| `16CF-0`, `16GR-0` | 3.09 Paid order | local mock paid-order confirmation | fixture |
| `16KJ-0`, `16L3-0` | 3.10 Email with key | Mailpit-rendered local order email | fixture |

## 4. Account — 30

| Paper IDs | Artboard family | WordPress target/state | Status |
| --- | --- | --- | --- |
| `16LN-0`, `16PX-0` | 4.01 Login | `/my-account/`, guest | audit |
| `16SJ-0`, `16VV-0` | 4.02 Registration | registration panel | audit |
| `16YF-0`, `171Z-0` | 4.03 Reset link request | `/my-account/lost-password/` | audit |
| `174F-0`, `177W-0` | 4.04 Reset email sent | successful reset request fixture | fixture |
| `17A9-0`, `17DX-0` | 4.05 New password | valid local reset token fixture | fixture |
| `17GH-0`, `17JV-0` | 4.06 Password updated | completed reset fixture | fixture |
| `17N9-0`, `17QO-0` | 4.07 Expired reset link | expired local token fixture | fixture |
| `17U3-0`, `17Z9-0` | 4.08 Dashboard | `/my-account/`, authenticated | audit |
| `1826-0`, `186V-0` | 4.09 Orders | `/my-account/orders/` with order | fixture |
| `189C-0`, `18DI-0` | 4.10 No orders | `/my-account/orders/` empty | audit |
| `18FX-0`, `18KH-0` | 4.11 Order detail | `/my-account/view-order/{id}/` | fixture |
| `18NA-0`, `18RL-0` | 4.12 Licence keys | account licence endpoint with key | fixture |
| `18U5-0`, `18YJ-0` | 4.13 Key copied | copied feedback state | fixture |
| `192X-0`, `1973-0` | 4.14 No keys | account licence endpoint empty | audit |
| `199I-0`, `19FY-0` | 4.15 Profile | `/my-account/edit-account/` | audit |

## 5. Articles — 4

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `19IN-0`, `19PO-0` | 5.01 All articles | articles archive/page | audit |
| `19VM-0`, `1A19-0` | 5.02 Windows 11 installation article | article permalink | audit |

## 6. Help and downloads — 20

| Paper IDs | Artboard family | WordPress target/state | Status |
| --- | --- | --- | --- |
| `1A4I-0`, `1A8B-0` | 6.01 How to buy | information page | audit |
| `1AB4-0`, `1AFK-0` | 6.02 FAQ | FAQ page and accordion | audit |
| `1AIJ-0`, `1ANY-0` | 6.03 Customer reviews | reviews page and form | audit |
| `1AQN-0`, `1AUJ-0` | 6.04 Returns and exchanges | information page | audit |
| `1AWS-0`, `1B3M-0` | 6.05 Download programs | downloads landing page | audit |
| `1B86-0`, `1BE5-0` | 6.06 All distributions | distribution archive | audit |
| `1BK4-0`, `1BP4-0` | 6.07 Office distributions | download taxonomy | audit |
| `1BU4-0`, `1BYE-0` | 6.08 Office applications | nested download taxonomy | audit |
| `1C2O-0`, `1C6A-0` | 6.09 Empty distribution search | no-results search state | fixture |
| `1C9W-0`, `1CES-0` | 6.10 Microsoft Project distribution | protected distribution detail | audit |

## 7. Navigation and search — 16

| Paper IDs | Artboard family | UI state | Status |
| --- | --- | --- | --- |
| `1CH6-0`, `1CK2-0` | 7.01 Catalogue menu | desktop dropdown / mobile drawer | audit |
| `1CM0-0`, `1COW-0` | 7.02 Office submenu | expanded category branch | audit |
| `1CQW-0`, `1CTS-0` | 7.03 Windows submenu | expanded category branch | audit |
| `1CV8-0`, `1CY4-0` | 7.04 Help menu | desktop dropdown / mobile drawer | audit |
| `1CZP-0`, `1D2L-0` | 7.05 Search suggestions | expanded search state | audit |
| `1D40-0`, `1D96-0` | 7.06 Search results | `/search/?s=...` / WordPress search | audit |
| `1DC4-0`, `1DFP-0` | 7.07 Empty search results | no-results query | fixture |
| `1DIA-0`, `1DLO-0` | 7.08 Hard 404 | unknown URL, HTTP 404 | implemented |

## 8. Documents — 6

| Paper IDs | Artboard family | WordPress target | Status |
| --- | --- | --- | --- |
| `1DO2-0`, `1DRX-0` | 8.01 User agreement | legal page | audit |
| `1DVS-0`, `1DZM-0` | 8.02 Privacy policy | legal page | audit |
| `1E2G-0`, `1E6B-0` | 8.03 Offer | legal page | audit |

## Completion gate

The redesign is complete only when:

1. every `audit` and `fixture` row is `implemented` or explicitly `not applicable` with a documented reason;
2. all four required viewports (1440×1000, 1280×800, 768×1024, 390×844) have zero horizontal overflow;
3. catalogue, search, cart, checkout, account, downloads, menus and all local state fixtures pass interaction tests;
4. local screenshots are visually reviewed against the exact Paper JSX/computed styles;
5. no external deployment, real payment, or production mutation was used during acceptance.
