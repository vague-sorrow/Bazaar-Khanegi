# Release update — 2026-12-30

This note records the approved UI refinements relative to the preceding release. It is a scope and change record, not a separate statement of final test totals.

## User-facing improvements

- Compact local sign-in and registration, optional expandable sample-account choices with consistent portraits, clear field validation, visible keyboard focus, and an explicit local-data warning. Support uses concise validation and retains locally entered text.
- Saved products use a consistent directory header, normalized search, availability counts and a category picker. Deleted listings retain a non-navigable placeholder in the unfiltered saved view rather than a separate availability filter; users may remove that saved reference.
- Editorial category directory with independent category and subcategory destinations, searchable labels, and collapsible subcategory groups on small screens. Header controls and search align with the underlying content.
- Compact sent/received request summaries and conversation list/thread headers, clear actual counterpart identity, quantity, delivery, time, status and price context. Reciprocal links between the user's requests and conversations use consistent styling and remain distinct from their adjacent panel backgrounds.
- Shared floating searchable controls for listing create/edit, order request, support and saved categories keep associated form fields and content stationary. Long option labels wrap within their selected/hovered row borders; internal search prompts, keyboard focus and viewport placement remain clear. The browsing filter's inline list intentionally stays within its scrollable panel.
- Owner listing action and customization fact are compact. The prior approved editor progression, own-listing management, account dashboard, profile, listing detail sections and support help layout remain in place.

## Verification and scope

The existing domain model, local data isolation, IndexedDB persistence, local sample accounts, listing and request workflows and permission semantics are unchanged by the presentation adjustments. Authentication, messaging, ordering and payment are not a server-backed service; this is a browser-local interactive demonstration. No real personal information or credentials should be entered.

Regression tests cover navigation, field and dropdown geometry at 320/390/768/1440 CSS pixels, keyboard interaction, request cards, saved filters, category links, and local account flows. Complete-domain, complete-browser, build, typecheck, and final visual evidence are recorded in the final release verification rather than repeated here. Earlier QA reports retain their historical results.

## Individually approved final refinements

- Product-card maker names have distinct hover and keyboard link cues, while the product title stays free of underline and navigates independently to the listing.
- Listing detail places the price and maker cards side-by-side only when the information column has room. The cards align in height in that arrangement; at narrow widths they stack. The maker identity and the circular-arrow “دیدن فروشگاه” action are centered, and hover changes the name/arrow and local affordance rather than filling the whole card.
- The existing own-listing management page retains its four counters, card grid, warnings, draft and editing actions; the metrics are slightly more compact, cards do not stretch to match a neighboring warning, edit/pause action dimensions match, and the draft continuation label fits on one line at normal tested sizes.
- The existing profile form keeps its identity fields, upload and removal controls. Photo panel spacing is more compact; the display-name field shares the account row on wide screens, with a stacked layout on narrow screens.
- Recent requests on the existing account dashboard retain their real status semantics and adopt small borderless status chips with a semantic dot. The two existing section links have their own visible hover reaction.
- The FAQ uses its original native disclosures, questions, answers and destinations with a restrained hover/open state, graceful animation where supported, and reduced-motion handling. The local support form, validation and anchored topic selector are preserved.

No changes were made to the underlying data contract, simulated transaction behavior, or public/private access rules in these individually approved refinements.
