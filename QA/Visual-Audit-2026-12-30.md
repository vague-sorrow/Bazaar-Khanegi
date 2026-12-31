# Visual audit — 2026-12-30

## Scope
- Reviewed the 17 existing public/account/editor routes (`/`, `/account/`, `/account/profile/`, `/browse/`, `/categories/`, `/edit/`, `/inbox/`, `/listing/`, `/login/`, `/maker/`, `/makers/`, `/mine/`, `/publish/`, `/request/`, `/requests/`, `/saved/`, `/support/`) and not-found/access states.
- Tested representative guest and signed-in states, both buyer and seller workflows, search/filters, listing wizard, product/maker detail and request review.
- Captured 25 measured states at each of 320, 390, 768 and 1440 CSS pixels. Extra captures show registration, wizard stages 2 and 3, open dropdown and request review at each width.
- Used isolated browser contexts and demo data; did not modify the user's browser storage.

## Changes
- Shared searchable selection control used for the remaining support, saved, request and listing-editor selections. Joined focus outline, consistent selected/hover states, keyboard interaction and equal field-label alignment.
- Harmonized the categories directory, maker storefront, listing detail, account/profile and saved surfaces, authentication, support, conversations, my listings, requests and review panels with the approved editorial palette and visual hierarchy.
- Improved responsive spacing, action alignment, request identity/status and empty/authentication/not-found states; retained approved main-page imagery and product-card geometry.
- Reused existing components and routes rather than adding duplicate or unnecessary pages; no additional mandatory v1 route was identified. The prototype remains local-first, with no added production backend, payment, live support delivery or external service.

## Verification
| Check | Result |
|---|---|
| Static build / TypeScript | Passed |
| Domain tests (`npm run test`) | 52/52 passed |
| Targeted editorial/keyboard/geometry regression tests | 7/7 passed |
| Full browser suite, final application build | 116/117 passed in 3.8 minutes; remaining test navigated via hard reload before the save transaction committed |
| Corrected test waits for the saved-state accessible name before navigation (no app change); repeated under two workers | 5/5 passed |
| Measured visual states | 100/100 |
| Captures | 120 PNGs |
| Horizontal overflow, broken completed images, browser/response errors, enabled native selects, undersized controls flagged by the audit | 0 flagged states |

The full suite and a targeted retry together cover all 117 unique browser scenarios. The full suite was not rerun after the test-only synchronization fix. All findings are scoped to the measured routes, states, widths and Chrome environment; this is not certification on every browser, device or assistive technology.

## Reproduce
- `npm run build`
- `npm run test`
- `npm run e2e -- --workers=2 --output=test-results/editorial-final-verified`
- `npm run e2e -- --workers=2 --grep "editorial product cards share borderless" --repeat-each=5 --output=test-results/editorial-save-recheck`
- `node QA/visual-audit-20261230.mjs verified 320 390 768 1440`

Final visual evidence: `test-results/visual-audit-20261230/verified/` (including `audit.json`).
Local preview verified at `http://127.0.0.1:52481/`. No GitHub push or production deployment was performed.

## Latest release-gate visual review — 2026-12-30

The frozen final application was rechecked at 320, 390, 768 and 1440 CSS px using isolated synthetic sample accounts. The audit measured 100 states and produced 120 captures. Zero states flagged horizontal overflow, broken completed images, browser/response errors, enabled native selects or undersized controls according to the audit's measured criteria. A separate focused open-control audit captured 60 states (browse, city selector, saved filter, create/edit category and details, request and support, owner detail and management), with no horizontal overflow or page errors. Representative screenshots were visually inspected, including wrapped option labels inside highlighted rows, floating dropdowns, current inbox presentation, seller links, account/profile, requests and support disclosures.

This section records the most recent release gate; earlier results and local previews above describe prior rounds, not the current release. The production build, final 150/150 browser tests and 52/52 domain suite are documented in [Release verification](Release-Verification-2026-12-30.md). The README contains the renewed 40 demo screenshots plus cover. To reproduce, build and run the two QA audit scripts in the publication checkout; their raw image evidence is generated into ignored test-results folders.
