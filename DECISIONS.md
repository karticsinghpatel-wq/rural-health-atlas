# Design & Data Decisions

## 1. Data ingestion and verification
- **Source of truth**: All data comes strictly from Appendix A (`data/appendix-a/*.csv`), converted by `scripts/build-data.mjs` into `src/data/states.json`, `src/data/merged_units.json`, and `src/data/national.json`. `Comparitive Satistics.pdf` was consulted only for terminology and official table titles; no numbers were scraped from it.
- **Boundary merges for 2005 & Change views**: Telangana (`INTG`) is merged into Andhra Pradesh (`INAP`), and Ladakh (`INLA`) is merged into Jammu & Kashmir (`INJK`). Both polygons share the combined colour and tooltip explanation on the map, while Ranked Bars show one combined row (`Andhra Pradesh + Telangana` and `Jammu & Kashmir + Ladakh`) so units are not double-counted. The 2025 view displays all 36 states and UTs separately. `INDH` is already combined in Appendix A.
- **Like-for-like national calculations**: Computed only across merged units that have valid numeric values in both 2005 and 2025 (`28` units for PHC doctors, pharmacists, lab technicians, nursing staff; `25` for specialists and radiographers; `27` for Sub Centre and PHC buildings; `26` for CHC buildings). Sums are aggregated before dividing.
- **Codes and special cases**:
  - `NA`, `NAPP`, `-`: Never coerced to zero. Rendered with a grey diagonal hatch pattern (`#C9CED6`) and explicit reason text.
  - `*` (surplus) and Meghalaya 2025 pharmacist shortfall printed as `-24` (Caveat 5): Treated as `0` gap and labeled `Surplus`.
  - Fill rates above `100%` (e.g., Himachal 2005 doctors `131.9%`, Dadra 2025 doctors `141.7%`, Tripura 2005 nurses `219.2%`): Map colour and chair counts cap at `100`, while all labels and rankings display the true calculated rate.
  - When `san` is `0` or missing (e.g., Goa 2025 specialists, Mizoram specialists, Nagaland 2025 radiographers), no fill rate is calculated (`0 san.`).
  - Percentage change with 2005 base `< 10` (e.g., small UTs, Goa CHCs `5 → 1`): Displayed as `X → Y` instead of a percentage, using a dedicated dot-pattern swatch on the Change map and an unranked section below the percentage bars.
  - Shortfall against required norm: Locked to `2025` only (disabling `2005` and `Change` with an inline Caveat 2 notice) because nurse and lab-technician norms increased after 2005. Mapped as `% shortfall against 2025 required norm` (`Surplus` = `0%` gap in teal) so states of varying population sizes compare fairly, alongside raw headcount shortfall in tooltips and the State Panel.

## 2. GeoJSON simplification (`scripts/simplify-map.mjs`)
- Simplified `in.json` (`2,947 KB`) using `mapshaper` (`-explode -simplify weighted 40% keep-shapes -dissolve2 id copy-fields=name,source -o format=geojson gj2008 precision=0.0001`).
- Exploding before `keep-shapes` prevents Lakshadweep (`INLD`) from collapsing from 24 islands down to 1 island; all 24 islands are retained.
- Exporting with `gj2008` preserves clockwise exterior rings and counter-clockwise holes expected by `d3-geo` (verified via `geoArea` on all 36 features).
- Output `src/data/india-states.json` is `241.0 KB` (`< 400 KB`), preserves `INJK` and `INLA` boundaries (`< 0.02%` area variance), and joins 1-to-1 on `properties.id`.
- Display names map `Orissa` → `Odisha` (`INOR`) and `Uttaranchal` → `Uttarakhand` (`INUT`).

## 3. Visual & accessibility choices
- **Editorial aesthetic**: Single-column narrative rhythm leading into a two-column Map + Ranked Bars explorer (`>= 960px`) and full-width State Panel, with thin 1px hairlines, zero gradients, and zero card shadows.
- **Colour & WCAG AA**: Kept `#D1495B` and `#EDA93B` for graphical fills, strokes, and large display numbers, while pairing small text labels with `#A93242` (dark vermilion), `#0C625B` (dark teal), and `#7A4B00` on `#FFF8EA` (for caveat callouts) so every text element meets WCAG AA (>= 4.5:1 contrast).
- **Small UTs & Goa**: Added clickable callout pills directly inside the map container (`Chandigarh`, `Delhi`, `DNH & DD`, `Goa`, `Puducherry`, `Lakshadweep`, `A&N Islands`, `Sikkim`) linked via hover, focus, and click to the map and ranked bars.
- **Motion**: Chair icon transitions use a subtle diagonal stagger only when the user toggles `2005 / 2025`, and all transitions/smooth scrolling are disabled under `prefers-reduced-motion: reduce`.
- **State card PNG**: Generated client-side at `1080×1350` via Canvas 2D after awaiting `document.fonts.ready` and loading `Anek Latin` and `Mukta`.
