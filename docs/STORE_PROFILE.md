# Local store profiles

Use Implementation → Store profile → Import profile JSON. The profile selector reopens imports saved in this browser. An ID identifies one version of an architecture. Use a new ID if revising a previously imported architecture. Baseline runs use the same fields as the editor's layout JSON `runs` records.

```json
{
  "schema": "store-profile",
  "version": 1,
  "id": "example-store",
  "name": "Example Store",
  "architecture": {
    "boundary": [[0, 0], [18, 0], [18, 12], [0, 12]],
    "entrances": [{"x": 0.2, "z": 3}, {"x": 17.8, "z": 9}],
    "obstacles": [{"x": 8, "z": 3, "width": 1, "depth": 1, "height": 2.7, "kind": "structure", "color": "#71808a"}],
    "checkout": {"x": 14, "z": 2},
    "queueAnchor": {"x": 14, "z": 6}
  },
  "baseline": []
}
```

Coordinates are in metres. Use one simple orthogonal floor polygon and two distinct entrance points. The origin is arbitrary. The queue fields are optional. An obstacle's x/z is its centre. The current store profile defines the geometry used by scenarios. Portable layouts imported from another store require a matching store ID. Workbook fixtures and the four sport labels are shared.

**Calibrate L65 from field spans** creates a separately identified profile from the traced L65 baseline. Enter the overall extents corresponding to x=45…476 and y=60…463 in the 501 × 517 px source image. The two axes scale independently. Wall heights, nominal LM and verified catalogue part dimensions retain their own source and units. Calibration fixes global scale; it does not verify individual wall alignment or door dimensions. Existing snapshots belong to their originating profile.

For L65, the user confirmed that the opening at Running is the main entrance from inside Lotte Mall and has higher traffic. The two markers formerly labeled Entry 1 and Entry 2 on the PDF represent one connected access toward the outside of the mall. The two accesses use optional two-point entrance spans, sampled at approximately 0.4 m intervals and filtered to walkable approaches. The traced endpoints and default 75% main entrance share are modeling assumptions. Override the share using observed counts.

## L65 service area

The operator confirmed the staff room, two separate fitting rooms with mirrored outer faces and doors, two staffed cash tills, and two dump bins inside the queue bend. The common queue enters on the left, turns toward the tills, and releases served customers through the right-side checkout exit. Positions, footprints, fitting-room height and queue spacing are modeled estimates based on the annotated references.
