# Bimline Milestone 1 (Foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At the end of this milestone, a Bimline `.exe` opens a blue, Revit-style workspace where you
draw layered walls that join cleanly, place doors and windows, edit their types, see plan and 3D
side by side, and save, open and recover projects.

**Architecture:** The model is plain data in `src/model/` (levels, types and elements, with undo),
and pure functions turn it into plan drawing primitives and 3D mesh data. Thin canvas and three.js
renderers draw those, and `src/ui/` wires up the ribbon, panels and tools. esbuild bundles
everything into a single offline HTML file. An Electron
wrapper in `desktop/` turns that file into installers for Windows, macOS and Linux.

**Tech Stack:** JavaScript (ES modules), Node 26 built-in test runner (`node --test`), esbuild
(dev only), three.js r128 and JSZip 3.10.1 (vendored), Electron + electron-builder (desktop apps for
Windows, macOS and Linux, same recipe as Valeria's HIC app), Python 3.12 + Pillow (icon only).

> **Change 2026-12-10 (Valeria):** a bluish app icon, the code on GitHub, and downloads for
> **Windows, Mac and Linux (Ubuntu)**. pywebview + PyInstaller can't make Mac and Linux builds
> from Windows, so the desktop wrapper is **Electron**, built by a GitHub Actions matrix, exactly
> like `C:\Users\valer\HIC\.github\workflows\build-apps.yml`. Task 10 changes accordingly, and
> Task 11 is new.

**Spec:** `docs/superpowers/specs/2026-12-10-bimline-design.md`

### Milestones (one plan each; this is plan 1)
1. **Foundation (this plan):** shell, model, walls and joins, doors and windows, types, plan view,
   tools, 3D, files and autosave, `.exe`.
2. Floors, roofs, stairs.
3. Sections and elevations (hidden line), annotation (dimensions, text, markers).
4. Rooms and areas, schedules, sheets with title blocks and revisions, PDF export.
5. Furniture and fixtures library.

## Global Constraints

- Project root: `C:\Users\valer\OneDrive\Documents\Bimline`, a new git repo. Every path below is
  relative to it.
- **Never write, move or rebuild anything in `C:\Users\valer\OneDrive\Documents\Draftline CAD`.**
  Reading from it (for example, copying the vendored libraries) is allowed.
- Model units are **metres** (floats). Users type lengths in **millimetres** (`3600` = 3.6 m).
  Displayed lengths are in mm.
- Every element has a stable id (`crypto.randomUUID()`) and a category that maps to an IFC class:
  `wall→IfcWall`, `door→IfcDoor`, `window→IfcWindow`, `level→IfcBuildingStorey`.
- Colours: File tab and primary `#2878B0`, title and tab rows `#D8D8D8`, ribbon and panels
  `#F4F4F4`, active tool and hover `#D8ECF4` with a `#2878B0` border, selected elements
  `#2878B0`, canvases white `#FFFFFF` with black linework.
- No Revit, Autodesk or Hestia logos, icons or artwork. The app name is "Bimline".
- Works offline. No network calls at runtime.
- All UI text is in English.
- Shortcuts are single keys: `V` Modify/select, `W` Wall, `D` Door, `N` Window, `M` Move,
  `Delete`, `Esc`, `Ctrl+Z`, `Ctrl+Y`, `Ctrl+S`, `Ctrl+O`.

## Review Focus

1. **A click on the same point twice while drawing walls** (zero-length or under 10 mm): no wall is
   created and the chain continues. *Test in Task 7.*
2. **A door or window wider than its wall, or dropped near a wall end:** it is clamped to fit
   inside the wall. If it can't fit at all, it is refused with a status message. It never sticks
   out past the wall. *Test in Task 5.*
3. **Walls meant to join whose ends are a hair apart (≤ 1 mm), or collinear walls meeting end to
   end:** they join as one clean wall, with no gap, spike or crash. *Test in Task 4.*
4. **A very sharp L corner (under 15°):** the mitre is capped at 3× the wall width and the joint
   falls back to a butt, so no long spike appears. *Test in Task 4.*
5. **Opening a corrupt or foreign file, or a newer-version file:** a clear message appears, and the
   open project is left untouched. *Test in Task 10.*

---

### Task 1: Repo, build and blue workspace shell

**Files:**
- Create: `package.json`, `.gitignore`, `build.mjs`, `src/index.html`, `src/styles.css`,
  `src/app.js`, `src/ui/ribbon.js`, `vendor/three.min.js`, `vendor/jszip.min.js`,
  `tests/build.test.js`, `README.md`
- Copy the spec and this plan into `docs/superpowers/specs/` and `docs/superpowers/plans/`.

**Interfaces:**
- Produces: `npm run build` → `App/Bimline.html` (single offline file). `npm test` →
  `node --test tests/`. `src/ui/ribbon.js` exports
  `createRibbon(root: HTMLElement, tabs: RibbonTab[], onCommand: (id: string) => void)`, where
  `RibbonTab = {id, label, groups: [{label, buttons: [{id, label, icon, key?}]}]}`.
- Layout DOM ids, used by later tasks: `#ribbon`, `#properties`, `#browser`, `#view-plan`,
  `#view-3d`, `#status`.

- [ ] **Step 1:** In the project root, run `git init` and create `package.json`
  (`"type": "module"`; scripts `build: node build.mjs` and `test: node --test tests/`;
  devDependency `esbuild`). Run `npm install`. Add a `.gitignore` for `node_modules/`, `build/`
  and `*.exe`.
- [ ] **Step 2:** Copy `three.js_r128_three.min.js` and `jszip_3.10.1_jszip.min.js` from
  `Documents\Draftline CAD\App\lib\` into `vendor/` as `three.min.js` and `jszip.min.js`. This is
  a read-only copy; nothing in Draftline changes.
- [ ] **Step 3: Write the failing test** `tests/build.test.js`:

```js
test('build makes one offline html with the blue palette', () => {
  execSync('node build.mjs');
  const html = readFileSync('App/Bimline.html', 'utf8');
  assert.match(html, /<title>Bimline<\/title>/);
  assert.match(html, /#2878B0/i);
  assert.doesNotMatch(html, /<script[^>]+src=/);   // everything inlined
  assert.doesNotMatch(html, /<link[^>]+href=/);
  assert.match(html, /REVISION="128"|REVISION:"128"|"128"/); // three r128 inside
});
```

- [ ] **Step 4: Run** `npm test`. Expected: FAIL (`build.mjs` is missing).
- [ ] **Step 5:** Implement `build.mjs`. It bundles `src/app.js` with esbuild (`bundle: true`,
  `format: 'iife'`, `minify: true`), then writes `App/Bimline.html` from `src/index.html`,
  replacing the `<!--STYLES-->`, `<!--VENDOR-->` and `<!--APP-->` markers with inline
  `<style>` and `<script>` tags. Vendor scripts go first, so `globalThis.THREE` and
  `globalThis.JSZip` exist.
- [ ] **Step 6:** Write `src/styles.css`, with the Global Constraints colours as CSS variables
  (`--blue`, `--bar`, `--panel`, `--active`). Write the `src/index.html` grid: title bar on top
  (app name "Bimline" and the project name), a ribbon under it, a left column with
  `#properties` above `#browser`, and a main area with `#view-plan` and `#view-3d` side by side,
  with `#status` at the bottom. Write `src/ui/ribbon.js`. Tabs: **File** (blue tab), plus
  **Architecture** (Modify V, Wall W, Door D, Window N, Level) and **View** (Plan, 3D, Side by
  side). The active tab and active tool use `--active` with a `--blue` border.
- [ ] **Step 7: Run** `npm test`. Expected: PASS. Then open `App/Bimline.html` in Edge and check
  by eye: a grey title row, a white-grey ribbon, a blue File tab and two empty view panes.
- [ ] **Step 8: Commit** with the message `feat: bimline shell, build and blue workspace`.

### Task 2: Geometry helpers and the model core with undo

**Files:**
- Create: `src/model/geom.js`, `src/model/model.js`, `tests/geom.test.js`, `tests/model.test.js`

**Interfaces:**
- Produces from `geom.js`:
  - `add`, `sub`, `scale`, `dot`, `cross`, `len`, `norm` and `perp(v)` (left normal `{x:-v.y, y:v.x}`).
  - `lineIntersect(p, d, q, e) → {x,y} | null` (null when parallel).
  - `projectOnSegment(p, a, b) → {t, point, dist}`.
  - `polygonArea(pts) → number` (absolute value).
  - `near(a, b, tol = 0.001) → boolean`.
- Produces from `model.js`: `class Model`:
  - Collections: `levels`, `types` and `elements` (`Map<id, object>`).
  - `addLevel({name, elevation, height})`, `addType(t)`, `duplicateType(id, name)`,
    `updateType(id, patch)`, `addElement(el)`, `updateElement(id, patch)`, `removeElement(id)`.
    Removing a wall also removes the doors and windows whose `hostId` is that wall.
  - `get(id)`, `byCategory(cat, levelId?)`.
  - `transaction(label, fn)`: one undo step.
  - `undo()`, `redo()`, `canUndo`, `canRedo`.
  - `on('change', cb) → unsubscribe`. `cb` receives `{ids: Set<string>}`.
  - `static IFC_CLASS`.
  - `new Model()` contains "Ground Floor" (elevation 0, height 2.7) and "Level 2"
    (elevation 2.7, height 2.7).

- [ ] **Step 1: Write the failing tests.**
  - `geom.test.js`:
    - `lineIntersect({x:0,y:0},{x:1,y:0},{x:2,y:-1},{x:0,y:1})` equals `{x:2,y:0}`.
    - Parallel lines give `null`.
    - `polygonArea` of the unit square is `1`.
    - `projectOnSegment({x:1,y:1},{x:0,y:0},{x:2,y:0})` gives `{t:0.5, dist:1}`.
  - `model.test.js`:
    - A new model has 2 levels.
    - `addElement` inside a `transaction`, followed by `undo()`, removes it; `redo()` brings it back.
    - Removing a wall removes its hosted door.
    - `duplicateType` gives a new id and a deep copy (editing the copy's layers leaves the
      original unchanged).
    - A change event fires once per transaction.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (modules not found).
- [ ] **Step 3:** Implement `geom.js` and `model.js`. Undo stores before and after snapshots of the
  touched entries per transaction (`structuredClone`), not the whole model.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `feat: geometry helpers and model core with undo`.

### Task 3: Starter types and type editing

**Files:**
- Create: `src/model/types.js`, `tests/types.test.js`

**Interfaces:**
- Consumes: `Model.addType`, `Model.updateType`.
- Produces: `addStarterTypes(model) → {wall: id, door: id, window: id}`, which returns the default
  type of each category. It also produces `wallWidth(type) → number`.
- Type shapes:
  - Wall type: `{category:'wall', name, layers:[{name, material, thickness, function}]}`.
    Layers are ordered **exterior → interior**, and `function` is one of
    `'structure'|'finish'|'insulation'|'air'`.
  - Door type: `{category:'door', name, width, height, frame, panel:'single'|'double'|'sliding'}`.
  - Window type: `{category:'window', name, width, height, sill, frame, panes}`.
- Starter library (exact values, in metres). The **default** of each category is listed first.

| Wall type | Layers (exterior → interior) |
|---|---|
| Brick veneer 250 | Brick 0.110 finish · Cavity 0.040 air · Timber frame 0.090 structure · Plasterboard 0.010 finish |
| Double brick 280 | Brick 0.110 finish · Cavity 0.050 air · Brick 0.110 structure · Plaster 0.010 finish |
| Weatherboard 120 | Weatherboard 0.020 finish · Timber frame 0.090 structure · Plasterboard 0.010 finish |
| Internal stud 90 | Plasterboard 0.010 finish · Timber stud 0.070 structure · Plasterboard 0.010 finish |
| Internal brick 130 | Plaster 0.010 finish · Brick 0.110 structure · Plaster 0.010 finish |

| Door type | width × height, frame, panel |
|---|---|
| Single 820 | 0.820 × 2.040, 0.030, single |
| Single 920 | 0.920 × 2.040, 0.030, single |
| Double 1640 | 1.640 × 2.040, 0.030, double |
| Sliding 2400 | 2.400 × 2.100, 0.040, sliding |

| Window type | width × height, sill, frame, panes |
|---|---|
| 1800 × 1200 | 1.800 × 1.200, sill 0.900, 0.050, 2 |
| 1200 × 1200 | 1.200 × 1.200, sill 0.900, 0.050, 2 |
| 600 × 600 | 0.600 × 0.600, sill 1.500, 0.050, 1 |

- [ ] **Step 1: Write the failing tests.**
  - `wallWidth` of "Brick veneer 250" is `0.25` (within 1e-9) and of "Double brick 280" is `0.28`.
  - `addStarterTypes` adds 5 wall, 4 door and 3 window types.
  - After `updateType(veneerId, {layers: [...]})` that changes the frame to 0.070, any wall of that
    type reports the new width through `wallWidth(model.get(wall.typeId))`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `types.js`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `feat: Australian starter wall, door and window types`.

### Task 4: Wall geometry with layer-by-layer joins

**Files:**
- Create: `src/model/walls.js`, `tests/walls.test.js`

**Interfaces:**
- Consumes: `geom.js`, `Model`, `wallWidth`.
- Wall element: `{category:'wall', typeId, levelId, a:{x,y}, b:{x,y},
  locationLine:'centre'|'exterior'|'interior', height: 2.7}`. Walking `a → b`, the **exterior is on
  the left** (`perp(b−a)`).
- Produces: `wallGeometry(model, levelId) → Map<wallId, {layers: [{fn, material, quads: Point[][]}],
  outline: Point[], axis: {a, b, dir, normal}}>`. Each quad is 4 points, counter-clockwise.
  Openings are cut in Task 5, so here each layer has exactly one quad.

**Join rules** (tolerance 0.001 m):
- **L:** exactly two wall ends meet. Orient both walls away from the joint point J, giving A′ and
  B′. The mitre line passes through `P = A′.leftFace ∩ B′.rightFace` and
  `Q = A′.rightFace ∩ B′.leftFace`. Every layer boundary line of each wall ends on line PQ.
  - If the walls are collinear (the intersection is null), join them as a plain butt at J.
  - If `|P − J|` or `|Q − J|` is more than 3 × the larger wall width (a very sharp angle), fall back
    to a butt: the first-created wall runs to J plus half the other wall's width, and the other
    wall stops at its face.
- **T:** a wall end lies on another wall's segment (not at its ends). The stem's layers stop at the
  through-wall's **near core face**: the boundary you reach after skipping the through-wall's
  near-side layers whose `function` is `'finish'`. Those near-side finish layers are split, leaving
  a gap between the stem's outer faces. This way the stem's plasterboard runs into the through
  wall's finish.
- **X / three or more ends at one point:** the most collinear pair is treated as one through-wall,
  and every other wall joins it as a T.
- Walls that cross in the middle of both are not joined in milestone 1.

- [ ] **Step 1: Write the failing tests.** Use 250 mm "Brick veneer 250" walls with centre location
  lines.
  - `L joins with no gap or overlap`: a chain A (5,0)→(0,0), B (0,0)→(0,4), with the exterior
    outside the L. The sum of `polygonArea` over every quad of both walls is `2.25` (±1e-6). Both
    outlines contain the shared mitre points (−0.125, −0.125) and (0.125, 0.125) as vertices.
  - `layer boundaries meet layer boundaries at an L`: on the same chain, the cavity layer quads of A
    and B share an edge on the mitre line (two shared points within 1e-6).
  - `T stem stops at near core face`: through-wall (0,0)→(6,0), whose exterior is +y, so its layers
    run from y = +0.125 (brick) to −0.125 (plasterboard). Stem (3,0)→(3,−4) on the interior side.
    Every stem quad ends at y = −0.115 (the frame/plasterboard boundary). The through-wall's
    plasterboard layer is two quads with a gap from x = 2.875 to x = 3.125.
  - `ends 1 mm apart still join` *(Review Focus 3)*: B starts at (0.0008, 0). Total area as in the
    first test (±1e-4).
  - `collinear walls butt cleanly` *(Review Focus 3)*: (0,0)→(3,0) and (3,0)→(6,0). Total area is
    `6 × 0.25` and nothing throws.
  - `sharp corner is capped` *(Review Focus 4)*: A (0,0)→(5,0), B (0,0)→(5,0.5) (about 5.7°).
    Every outline vertex of each wall lies within 0.125 (+1e-6) of that wall's own axis line, and
    none projects to `t < −0.75` along its own axis.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `wallGeometry` using the rules above. Find the joints first, then trim
  each layer boundary line, then build the quads.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `feat: layered wall geometry with L, T and X joins`.

### Task 5: Doors and windows hosted in walls

**Files:**
- Create: `src/model/openings.js`, `tests/openings.test.js`
- Modify: `src/model/walls.js` (cut openings out of the layer quads)

**Interfaces:**
- Elements:
  - Door: `{category:'door', typeId, hostId, offset, flipHand:false, flipFacing:false}`.
  - Window: `{category:'window', typeId, hostId, offset, sill, flipFacing:false}`.
  - `offset` is the distance in metres from the wall's `a` to the opening centre.
- Produces:
  - `placeOpening(model, wallId, typeId, offsetWanted) → {offset} | {error:'too-wide'}`. It clamps
    the offset so the opening stays inside the wall's clear length (the joined length minus 0.05 m
    at each end).
  - `openingFrame(model, openingId, geom) → {centre, dir, normal, width, depth}`.
  - `wallGeometry` now splits each layer quad around every opening, so a layer can have several
    quads.

- [ ] **Step 1: Write the failing tests.**
  - On a 5 m wall, a 0.820 door placed at offset 2.5 cuts every layer, leaving two quads with a
    0.820 gap (±1e-6) centred at 2.5.
  - `clamps near the end` *(Review Focus 2)*: a wanted offset of 0.1 becomes `0.05 + 0.41 = 0.46`.
  - `refuses too wide` *(Review Focus 2)*: the 2.400 sliding door on a 2.0 m wall gives
    `{error:'too-wide'}` and no element is added.
  - Undo after placing removes the door, and the wall's layers are back to one quad each.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `openings.js` and the quad splitting in `walls.js`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** with the message `feat: hosted doors and windows cut walls`.

### Task 6: Plan view (primitives and renderer)

**Files:**
- Create: `src/views/plan-primitives.js`, `src/views/plan-view.js`, `tests/plan.test.js`

**Interfaces:**
- Consumes: `wallGeometry`, `openingFrame`.
- Produces:
  - `planPrimitives(model, levelId, {cutHeight = 1.2, selection = new Set()}) → Prim[]`.
    `Prim` is one of:
    - `{kind:'poly', pts, weight:'cut'|'thin', fill:'brick'|'insulation'|'none', id, selected}`
    - `{kind:'line', a, b, weight, id, selected}`
    - `{kind:'arc', c, r, a0, a1, weight, id, selected}`
  - `class PlanView(canvas, model)` with `setLevel(id)`, `zoomExtents()`, `screenToWorld(px)`,
    `worldToScreen(p)`, `pixelSize()` (metres per pixel) and `render(prims, preview?)`.
- Drawing rules:
  - A wall's outline edges are `cut`. Its inner layer boundaries are `thin`. Brick layers are
    hatched at 45° every 2 mm at print scale. Insulation uses a zigzag.
  - A single door draws a thin leaf line (length = width) from the hinge, perpendicular to the wall
    on the `flipFacing` side, plus a 90° arc. A double door draws two half-width leaves. A sliding
    door draws two thin overlapping panels.
  - A window draws frame lines at both wall faces and two glazing lines 10 mm apart, centred in the
    wall.
  - On screen, `cut` is 2 px and `thin` is 1 px, in black (selected items are `#2878B0`). Mouse
    wheel zooms at the cursor, middle-drag pans, and `F` zooms to extents.

- [ ] **Step 1: Write the failing tests.**
  - One wall and one 820 door: the primitives include exactly one `arc` with `r = 0.82`, and the
    door's leaf `line` has length 0.82.
  - An 1800 window gives 2 glazing lines, each 1.8 long.
  - Walls on Level 2 are absent from Ground Floor primitives.
  - A selected wall's prims have `selected: true`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `planPrimitives`, and `PlanView` on a 2D canvas that is resized to the
  device pixel ratio.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Run `npm run build`, open the page, load a test
  house from the console (`window.bimline.demo()`), and check by eye that the corners are clean and
  the door swings are correct.
- [ ] **Step 5: Commit** with the message `feat: plan view with layered walls, doors and windows`.

### Task 7: Snapping and drawing tools

**Files:**
- Create: `src/views/snap.js`, `src/tools/wall-tool.js`, `src/tools/opening-tool.js`,
  `src/tools/select-tool.js`, `tests/snap.test.js`, `tests/tools.test.js`
- Modify: `src/app.js` (keyboard shortcuts and ribbon commands → tools)

**Interfaces:**
- Produces:
  - `snap(p, {model, levelId, from?, pixelSize, tolPx = 10}) → {point, kind, ref?}`. `kind` is one
    of `'endpoint'|'midpoint'|'face'|'centre'|'ortho'|'angle'|'none'`. Priority: endpoint >
    midpoint > face/centre > ortho (multiples of 90°) > angle (multiples of 15°, within 3°).
  - Tool interface `{down(p, mods), move(p, mods), key(k, mods), typed(mm), preview() → Prim[],
    cancel()}`. `createWallTool(model, ctx)`, `createOpeningTool(model, ctx, 'door'|'window')` and
    `createSelectTool(model, ctx)` all implement it.
  - `ctx = {levelId, lastType: {wall, door, window}, status(msg), selection:Set}`.
- Behaviour:
  - The **wall tool** starts on the first click. Each later click adds one wall (one transaction)
    and continues the chain. `Esc` ends the chain. Typing digits and then Enter draws a wall of that
    many mm along the current mouse direction.
  - The **opening tool** previews on the hovered wall and places with `placeOpening`. `Space` flips
    the facing, `Shift+Space` flips the hand, and a refusal shows "Too wide for this wall".
  - The **select tool** does click-pick (openings before walls), `Ctrl`-click to add, box select
    and `Delete`. `M` then two clicks moves the selection. Endpoints of other walls that touch a
    moved endpoint move with it.

- [ ] **Step 1: Write the failing tests.**
  - `snap` near (5.004, 0.003) with a wall ending at (5,0) gives `{kind:'endpoint', point:{x:5,y:0}}`.
  - With `from:{x:0,y:0}` and the pointer at (3, 0.05) and nothing else near, `snap` gives
    `ortho (3,0)`.
  - Wall tool: clicking (0,0), (4,0), (4,3) then `Esc` creates 2 walls, and `undo()` once leaves 1.
  - `zero-length click is ignored` *(Review Focus 1)*: clicking (0,0), (0.005,0), (4,0) creates 1
    wall, from (0,0) to (4,0).
  - Typing `3600`, Enter after the first click at (0,0), with the mouse at (10, 0.2), creates a
    wall ending at (3.6, 0). The direction snaps to 0°, because 1.1° is within the 3° angle snap.
  - Moving a wall corner moves the joined neighbour's endpoint too.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `snap.js` and the three tools, and wire up the shortcuts in `app.js`.
  The status bar shows the active tool's hint, and the snap kind appears as a small glyph at the
  cursor.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Build, then draw a 12 × 8 m house by hand, add 3
  doors and 4 windows, and undo/redo through it all.
- [ ] **Step 5: Commit** with the message `feat: snapping, wall chain, door/window and select tools`.

### Task 8: Properties, project browser and type editor

**Files:**
- Create: `src/ui/properties.js`, `src/ui/browser.js`, `src/ui/type-editor.js`,
  `src/ui/property-rows.js`, `tests/properties.test.js`

**Interfaces:**
- Produces:
  - `propertyRows(model, selection) → [{key, label, value, kind:'number'|'text'|'select'|'bool',
    unit?, options?, mixed?}]`. When several elements of one category are selected, values that
    differ show `mixed: true`.
  - `applyProperty(model, selection, key, value)` runs one transaction. Numbers are entered in mm
    and stored in metres.
  - `browserTree(model) → [{id, label, kind, children}]`, with Views (a plan per level, and 3D)
    and Types (Walls, Doors, Windows).
- UI:
  - The Properties panel has a type dropdown at the top, then instance rows, then an **Edit
    Type…** button.
  - The type editor offers Duplicate…, Rename, and for walls a layer table (add, remove, move up
    and down, material, thickness in mm, function) with a live layer-strip preview. Changes apply
    to the type straight away, so every instance updates.
  - Double-clicking a plan in the browser opens it.

- [ ] **Step 1: Write the failing tests.**
  - Selecting one wall gives rows including `type`, `locationLine` and `height` (value `2700`,
    unit `mm`).
  - `applyProperty(height, 3000)` stores `3.0`, and `undo` restores `2.7`.
  - Two walls with different heights give `mixed: true`.
  - Changing the type of a selected window to "600 × 600" keeps its offset.
  - `browserTree` lists "Ground Floor" and "Level 2" under Floor Plans.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the pure functions, then the three panels (DOM only, with no logic
  beyond calling them).
- [ ] **Step 4: Run** `npm test`. Expected: PASS. In the built app, duplicate "Brick veneer 250"
  as "Brick veneer 230", change the frame to 70 mm, and check that the walls update in plan and 3D.
- [ ] **Step 5: Commit** with the message `feat: properties, project browser and type editor`.

### Task 9: 3D view

**Files:**
- Create: `src/views/mesh-data.js`, `src/views/view3d.js`, `tests/mesh.test.js`

**Interfaces:**
- Consumes: `wallGeometry` and `openingFrame`, plus the level elevations.
- Produces:
  - `meshData(model) → [{id, category, positions: Float32Array, indices: Uint32Array,
    color: '#RRGGBB'}]`.
    - Walls are their layer quads extruded from the level elevation to elevation + height. Above
      each opening there is a lintel box, from the opening's top to the wall top. Below each window
      there is a sill box, from the floor to the sill.
    - Doors and windows get a simple frame and panel (doors) or frame and glass (windows, colour
      `#9EC9E8`, 40% opacity).
  - `class View3D(container, model)` with `render(selection)` and `zoomExtents()`. It uses a
    three.js r128 scene, with orbit on left-drag, pan on middle-drag, zoom on the wheel, a white
    background and soft grey ambient and directional light. Selected meshes are `#2878B0`.
- Plan and 3D both update on `model.on('change')`, debounced to one animation frame.

- [ ] **Step 1: Write the failing tests.**
  - A lone 5 m, 250 mm wall (0,0)→(5,0) on Ground Floor gives a bounding box of x 0..5,
    y −0.125..0.125, z 0..2.7.
  - A window gives a sill box whose top is at z = 0.9, and a lintel whose bottom is at z = 2.1.
  - Walls on Level 2 start at z = 2.7.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `meshData` and `View3D`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. In the built app, plan and 3D sit side by side.
  Drawing a wall in plan appears in 3D within a frame, and selecting in either view highlights blue
  in both.
- [ ] **Step 5: Commit** with the message `feat: live 3D view`.

### Task 10: Save, open, autosave, recovery and the desktop app

**Files:**
- Create: `src/model/file.js`, `src/ui/file-menu.js`, `src/ui/host.js`, `tests/file.test.js`,
  `tools/make_icon.py`, `desktop/package.json`, `desktop/main.js`, `desktop/preload.js`,
  `desktop/build/icon.png`, `desktop/build/icon.ico`

**Interfaces:**
- Produces:
  - `serialize(model) → {format:'bimline', version:1, levels, types, elements}`.
  - `deserialize(obj) → Model`, which throws `BimlineFileError(message)` for anything else.
  - `saveZip(model) → Promise<Uint8Array>` (a `.bimline` zip holding `model.json`).
  - `openZip(bytes) → Promise<Model>`.
  - `src/ui/host.js` exports `host`, which uses `window.bimlineHost` (Electron preload) when it is
    there, and otherwise browser fallbacks (file input, download link, `localStorage`):
    - `host.openFile() → Promise<{name, bytes: Uint8Array} | null>`
    - `host.saveFile(bytes, suggestedName, path?) → Promise<path | null>`
    - `host.autosaveWrite(text)`
    - `host.autosaveRead() → Promise<{text, mtime} | null>`
    - `host.autosaveClear()`
  - `desktop/preload.js` exposes `window.bimlineHost` through `contextBridge`, with the same five
    methods as IPC calls handled in `desktop/main.js`. Autosave is written to
    `app.getPath('userData')/autosave.json`. File dialogs use the filter
    `Bimline project (*.bimline)`.
- Behaviour:
  - The File menu has New, Open… (Ctrl+O), Save (Ctrl+S) and Save As….
  - Autosave runs 30 s after the last change and on window blur. On start, if the autosave is newer
    than the last save, a blue "Recover unsaved project" banner appears.
  - On a failed open, the status shows `Could not open <name>: <reason>` and the current project
    stays.
- Icon: `tools/make_icon.py` (Pillow) draws an **original bluish icon**: a rounded square with a
  vertical gradient from `#2878B0` to `#5AA9E0`, a white bold "B", and a thin white plan-line motif
  (an L-shaped wall with a door swing). It is saved as `desktop/build/icon.png` (1024 px) and
  `desktop/build/icon.ico` (16–256 px).

- [ ] **Step 1: Write the failing tests.**
  - A round trip of a model with walls, doors, windows and a duplicated type through
    `saveZip`/`openZip` gives an equal `serialize` output.
  - `rejects foreign file` *(Review Focus 5)*: `openZip` of random bytes rejects with a
    `BimlineFileError`.
  - `rejects newer version` *(Review Focus 5)*: `deserialize({format:'bimline', version:2, …})`
    throws with the message "This project was made with a newer version of Bimline."
  - `a failed open leaves the project untouched`: after the rejection, the app's current model
    still has its walls (test the `openInto(app, bytes)` helper in `file-menu.js`).
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `file.js`, `host.js` and `file-menu.js`.
- [ ] **Step 4:** Run `python tools/make_icon.py`. Expected: both icon files exist, and the PNG is
  1024×1024. Look at it.
- [ ] **Step 5:** Write `desktop/` following HIC's `desktop/` layout:
  - The `package.json` has `"main": "main.js"`, the script `"page": "cd .. && npm run build &&
    node -e \"require('fs').cpSync('App/Bimline.html','desktop/app/index.html')\""` and
    devDependencies `electron` and `electron-builder`.
  - Its `build` config: `appId: com.bimline.app`, `productName: Bimline`, `files: [main.js,
    preload.js, app/**]`, win `nsis`, mac `dmg`, linux `AppImage` + `deb` (category `Graphics`),
    `icon: build/icon.png`, and `fileAssociations` for `.bimline`.
  - `main.js` opens a 1400×900 window (minimum 1000×700) with the title "Bimline". It has no menu
    bar, `contextIsolation: true` and a preload, and loads `app/index.html`.
- [ ] **Step 6: Run** `npm test`. Expected: PASS. Run `cd desktop && npm install && npm run page &&
  npx electron-builder --win --publish never`. Expected: `desktop/dist/Bimline Setup *.exe`
  exists.
- [ ] **Step 6b: Manual check.** Install and run the `.exe`. Check that it shows the blue icon in
  the taskbar. Draw a house, save it, reopen it, end the process from Task Manager, then restart.
  The recovery banner appears and restores the house.
- [ ] **Step 7: Commit** with the message `feat: bimline files, autosave and recovery, desktop app
  and icon`.

### Task 11: GitHub repo and Windows, Mac and Linux downloads

**Files:**
- Create: `.github/workflows/build-apps.yml`, `LICENSE`, and the `README.md` download section

**Interfaces:**
- Consumes: `desktop/` from Task 10.
- Produces: a GitHub repository `Sisyphus22/bimline`, and a release `v0.1.0` with
  `Bimline-Setup-0.1.0.exe`, `Bimline-0.1.0.dmg` (Apple Silicon and Intel), `Bimline-0.1.0.AppImage`
  and `bimline_0.1.0_amd64.deb`.

- [ ] **Step 1:** Write `build-apps.yml`, copied from HIC's workflow with these changes:
  - The name is "Build Bimline apps".
  - Node version 22.
  - `working-directory: desktop`, and the build command is `npm run page && npx electron-builder
    ${{ matrix.target }} --publish never`.
  - Uploads include `dist/*.exe`, `dist/*.dmg`, `dist/*.AppImage` and `dist/*.deb`.
  - The page build runs `npm ci` in the repo root first, so esbuild exists.
- [ ] **Step 2:** Write `README.md`: what Bimline is, a screenshot, download links to
  `releases/latest`, and install notes for each system. Include the macOS "unidentified developer
  → right-click → Open" note (the app is unsigned), and the Ubuntu
  `sudo apt install ./bimline_*.deb` or `chmod +x Bimline-*.AppImage` steps. Write `LICENSE` in
  the same "© 2026 Valeria · All rights reserved" style as HIC.
- [ ] **Step 3: Ask Valeria** whether the repo should be **public** (like HIC) or **private**
  before creating it. Then run `gh repo create Sisyphus22/bimline --<visibility> --source . --push`.
  Expected: the repo exists and `main` + `m1-foundation` are pushed.
- [ ] **Step 4:** Tag and release: `git tag v0.1.0 && git push origin v0.1.0` and
  `gh release create v0.1.0 --title "Bimline 0.1.0" --notes-file docs/release-0.1.0.md`.
  Expected: the Actions run "Build Bimline apps" goes green on all 3 systems, and the release shows
  4 files.
- [ ] **Step 5: Commit** with the message `ci: build Windows, macOS and Linux apps on release`
  (before Step 3's push).

## Spec coverage (milestone 1)

| Spec item | Task |
|---|---|
| Levels | 2 |
| Walls, types, layers, joins | 3, 4 |
| Doors, windows | 5 |
| Fast drawing (single keys, snapping, typed lengths, side-by-side, undo) | 1, 6, 7, 9 |
| Plan per level, 3D | 6, 9 |
| Type editing with live update | 3, 8 |
| Save, open, autosave, recovery | 10 |
| Desktop app for Windows, Mac and Linux; bluish icon; on GitHub; Draftline untouched | 1, 10, 11 |
| Blue Revit-style look, original branding | 1, 10 |
| IFC readiness (ids, classes, metres) | 2 |
| Floors, roofs, stairs, sections, elevations, annotation, rooms, schedules, sheets, PDF, furniture library | Milestones 2–5 |
