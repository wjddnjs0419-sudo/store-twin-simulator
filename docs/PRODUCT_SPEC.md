# Product specification

L65 Store Twin supports local layout planning and customer-flow comparison for the historical September 2026 implementation plan.

| Workflow | Entry point | Acceptance check |
|---|---|---|
| Fixture assembly | Fixture Builder | Mount catalogue parts, save reusable templates, and edit store instances. Advanced Settings opens technical inspection and exploded views. |
| Implementation | Store plan | Modify a proposal, save a snapshot, reload it and compare with the source plan |
| Merchandising | Select one proposal row | Choose bay, face and slot, attach catalogue items and export quantities |
| Simulation | Customer flow | Route through the selected layout and play a seeded population |
| Analysis | Scenario comparison | Run matched seeds for a saved reference and proposal, inspect heatmaps and export trial metrics |

The source extraction and the representative 3D and mounting datasets are separate. Architectural coordinates and default queue assumptions need field validation. Full catalogue geometry, physical queue spacing, observed sales input, and visual merchandising asset coverage remain open.

The scenario comparison includes a local observed-turnover worksheet. Enter the period and sport totals in KRW for the selected reference. The worksheet divides those values by modeled commercial LM for that reference and shows the proposal's LM change. Sales values are session-only; forecasts and sales conversions are not derived from the simulation.
