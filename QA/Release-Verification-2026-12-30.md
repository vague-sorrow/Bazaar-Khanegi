# Final release verification — 2026-12-30

The frozen release source was built and tested in an isolated checkout, then the actual public publication checkout was checked using SHA-256 matching application source, assets, scripts and tests. The final approved design is preserved; earlier canceled broad aesthetic revisions are not part of this release.

| Gate | Final result |
|---|---|
| Domain suite | 52/52 passed |
| TypeScript and production static build | Passed; 20 generated pages |
| Complete Chromium browser suite | 150/150 passed (4.8 minutes) |
| Actual public checkout | Production build, 52/52 domain checks and 14/14 targeted browser checks passed |
| Four-width responsive visual review | 100/100 measured states, 120 captures at 320, 390, 768 and 1440 CSS pixels |
| Open controls and form states | 60/60 captures at the same four widths; no horizontal overflow or page errors |
| Measured page/response errors, broken completed images, horizontal overflow, enabled native selects, undersized controls | 0 flagged measured states |
| README gallery | 40 current actual screenshots, 20 desktop and 20 mobile, plus a cover; all 41 local image references resolved |

The checks exercised local sign-in and demo accounts, creation/editing and draft continuation, saved availability and filters, category navigation, request status transitions, selected conversation and conversation overview, seller/store links, shared floating and wrapped options, keyboard controls, account notice, profile uploads at 200% text size and FAQ disclosures and support validation. The final full suite passed in one execution. Two test-only fixture corrections wait for successful demo sign-in before navigation and retry reserved Windows test ports; neither changes application behavior.

## Reproduce

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run e2e
node QA/visual-audit-20261230.mjs release-final 320 390 768 1440
node QA/open-controls-audit-20261230.mjs
```

All test and gallery data are synthetic sample accounts or fresh browser-local test data. This is an interactive static browser-local prototype, not a production authentication, payment, messaging, or support-delivery backend. Results apply to the tested Chrome environment and viewport widths.

[Online experience](https://bazaar-khanegi-production.up.railway.app/) · [Visual audit](Visual-Audit-2026-12-30.md) · [Final update scope](Release-Update-2026-12-30.md) · [Gallery](../README.md#desktop)

---

## Earlier release verification — historical

The public release candidate was built and tested in the publication checkout using the same application source as the local project. The original working directory had a Windows file lock on its previous static output; the fresh publication checkout built successfully without changes to app behavior.

| Gate | Result |
|---|---|
| Domain tests | 52/52 passed |
| TypeScript | Passed |
| Static production build | Passed |
| Complete Chromium browser suite | 117/117 passed (4.2 minutes) |
| Visual audit (320, 390, 768, 1440 CSS pixels) | 100/100 measured states; 120 captures |
| Measured horizontal overflow, page/response errors, broken completed images, enabled native selects or undersized controls | 0 flagged states |
| Repository showcase | 40 fresh screenshots (20 desktop, 20 mobile), plus new cover |

## Scope and reproduction

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run e2e
node QA/visual-audit-20261230.mjs release 320 390 768 1440
```

All browser tests and screenshots used isolated demo contexts, not personal browser data. This release improves the local-first prototype; it does not introduce a production backend, live payments, inter-device messaging or remote authentication. Browser results apply to the tested Chrome environment and measured viewport sizes.

See [Visual audit](Visual-Audit-2026-12-30.md) for the prior round and [gallery](../README.md#desktop) for current screenshots.

