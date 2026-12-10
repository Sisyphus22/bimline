# Bimline — design

Date: 2026-12-10 · Status: draft, waiting for Valeria's approval

## 1. What Bimline is, and why

Bimline is Valeria's own **BIM app**, in English, for **work and studies**. It sits next to her
**Draftline CAD** (her 2D CAD app) and does a different job: you model the building, and the
drawings follow from the model.

Why: she likes working in Hestia (a closed-source BIM app by another company) because it is
**fast**. She drew a single-storey house's plan and section quickly, changed wall types, window
types and door types, and the plan, elevation and A3 sheet followed by themselves. Bimline must
give her that speed in an app that is her own. It is an **original app**: its own code, name,
look and icon. It does not copy Hestia's code, artwork, layout or branding.

**The one-line goal:** draw a building fast, and every plan, section, elevation, 3D view and
sheet updates by itself.

## 2. Goals, non-goals, anti-goals

**Goals (version 1)**
- Model a building: levels, walls, doors, windows, floors (slabs), roofs.
- **Types** for walls, doors and windows that are quick to create and edit. Change a type and
  every instance updates.
- **Stairs** between levels: straight, L-shaped and U-shaped, cut correctly in plan.
- **Rooms** with a name, number and area that is calculated from the walls around them, and a
  room tag in plan.
- **Schedules**: door and window schedules (and a room schedule) as tables that update from the
  model and can be placed on sheets.
- **Furniture and fixtures** from a built-in library, with English names and categories that are
  easy to find: kitchen joinery, furniture, bathroom (sanitaryware), lighting, equipment. They
  are placed in plan, show in plan, section and 3D, and work like types (edit one, all update).
- Views made from the model: floor plans per level, sections, elevations, 3D.
- Sheets: A-series sizes (A3 by default), title block, sheet number and name, views placed at a
  scale (1:50, 1:100 …), revisions.
- Export sheets to **PDF**.
- Save and open project files. Autosave and recovery after a crash.
- English throughout.

**Non-goals for version 1** (may come later)
- Structure and steel, MEP and systems, rendering, multi-user sharing.
- IFC import. **IFC export is planned for version 2.** The model must be designed so it can be
  written out as IFC later (see §5).
- DWG/DXF export of views. This is useful later, and Draftline already has DXF code.

**Anti-goals: failures even if every feature works**
- **Slow drawing.** For example, a dialog before every wall, settings to fill in before you can
  start, walls that lag behind the mouse, or views that take seconds to update.
- Drawings that are wrong without anyone noticing: walls that don't join or clean up at corners,
  openings in the wrong place in section, or scales that are not true on the PDF.
- Looking or feeling like a toy. It is for real work.
- Losing work.

## 3. Constraints

- **Draftline CAD is never modified.** It is Valeria's CAD app and stays exactly as it is.
  Bimline may read Draftline's files to copy ideas or code into its own files. It never writes,
  moves or rebuilds anything in the Draftline CAD folder.

- Windows desktop app, installed as an `.exe` with Desktop and Start-menu shortcuts.
- Same technical recipe as Draftline and Strata (Valeria's other apps), so it builds and
  installs the way she already knows (see §4).
- Works offline. No account, no cloud.
- Metric units (mm/m). Australian conventions by default, since she is in Australia.

## 4. Approaches considered

1. **Same recipe as Draftline and Strata (chosen).** One HTML app using three.js for 3D and
   canvas or SVG for 2D, plus a Python `launcher.py` with pywebview (Edge WebView2). PyInstaller
   bundles it into a one-file `.exe` through a `Build exe.ps1`. Sheet, title-block, PDF and font
   code can be taken from Draftline.
   + Fastest to a working app; known build and install path; Hestia itself draws with WebGL2,
     so this technology can be just as quick.
   − Very large models may be slower than in Archicad.
2. **Same recipe, built on an open-source IFC toolkit** (web-ifc / That Open Engine).
   + Archicad and Revit exchange from day one.
   − Slower to build; the whole model has to follow IFC's structure.
3. **Native desktop app** (Rust/Tauri or similar).
   + Best speed with huge models.
   − A new toolchain, much slower to build. Too much for version 1.

**Chosen: 1.** Valeria talked about results, not technology, so the choice of approach is my
call. Option 1 is the quickest route to a fast tool and reuses her own work. IFC export stays
reachable through the model rules in §5.

## 5. How it works (decided)

**One model, many views.** The building is stored once as data: levels and elements, each
element pointing to its type. Every view (plan, section, elevation, 3D, sheet viewport) is
generated from that data. Views never hold their own copy of the geometry.

**Elements in version 1**

| Element | Placed by | Key properties |
|---|---|---|
| Level | name + elevation | height to next level |
| Wall | click-click polyline on a level, chains until Esc | type, base level, top (level + offset or unconnected height), location line (centre / interior / exterior face) |
| Door, Window | click on a wall; hosted, cuts the wall | type, offset along wall, sill height (windows), flip/swing |
| Floor / slab | sketch outline or pick walls | type (thickness, layers), level |
| Roof | sketch outline; hip or gable from edges | type, pitch, overhang |
| Stair | pick base and top level, click start and direction; shape straight / L / U | type (max riser, min going, width, stringer), landings; risers and goings worked out from the level heights; in plan, drawn with a cut line and an up arrow |
| Room | click inside an area enclosed by walls (or draw room separation lines) | name, number; area and perimeter calculated, measured to the internal faces of the walls; a tag in plan showing name, number and m² |
| Furniture / fixture | pick from the Library panel, click to place; Space rotates; snaps to walls | type (size, material, 2D plan symbol + 3D body), level, rotation, offset from floor |

**Library.** One panel with a search box and clear English categories: *Kitchen joinery* (base,
wall and tall cabinets, sink and cooktop bases, pantry), *Furniture* (beds, bedside tables,
chests of drawers, sofas, dining and other tables, chairs, benches, TV units), *Bathroom*
(toilet, basin, vanity, shower screen, bath, mirror, towel rail), *Lighting*, *Equipment*
(fridge, oven, washing machine), and *In project*. Each item has a clean 2D plan symbol at
architectural line weights and a simple 3D body. Sizes are editable, and users can make their
own items by duplicating one.

**Types.** Wall types have layers (material, thickness, function: structure, finish,
insulation). Door and window types have width, height, frame and panel style. A small starter
library ships with the app (common Australian brick-veneer, cavity brick, timber-frame and
internal stud walls; standard door and window sizes). New types are made by duplicating and
editing an existing one in one panel, with a live preview. Instances update straight away.

**Walls join cleanly.** L, T and X junctions clean up automatically, layer by layer, in plan.

**Views**
- Plan per level: a cut plane at a set height. Cut elements are drawn bold with layer hatching.
  Elements below are drawn thin. Door swings and window glazing lines are shown.
- Section and elevation: drawn as a line in plan with a direction. Generated from the 3D model
  with hidden lines removed. Cut elements are hatched.
- 3D: orbit, pan, zoom.
- Every view has a scale and a detail level (coarse or medium).

**Annotation** *(my call: work drawings are not usable without it)*. Linear and aligned
dimensions that snap to walls and openings, plus a quick "dimension this whole wall" chain. Text
and leaders. Level markers in sections and elevations. Section and elevation markers in plan that
link to their views. Annotation sizes follow the view scale, so text prints the same size at
1:50 and 1:100.

**Schedules.** Door, window and room schedules are tables generated from the model. Columns can
be chosen (mark, type, width, height, level, room, area …), and the rows are sorted and counted.
Editing a value in a schedule changes the model, and the other way round. A schedule can be
placed on a sheet like a view.

**Sheets.** Sheet number, name, size, orientation and title-block fields (project, client,
author, date, revision, scale text). Views are dragged on from the project browser and placed at
their own scale. Revisions are a list on the sheet (number, date, description). Several sheets
export as one PDF, with true scale at 100% print.

**Fast drawing rules** (these serve the main goal)
- A tool is one key or one click away; you start drawing right away with the last-used type.
- Snapping to endpoints, midpoints, wall faces and centres, with ortho and angle snaps, and
  typed lengths while drawing (type `3600` Enter).
- Plan and 3D (or plan and sheet) side by side, both updating live.
- Undo and redo for everything.

**Files.** One project file (zip containing JSON: the model, types, views and sheets). Autosave
to `%LOCALAPPDATA%\Bimline`. A "recover unsaved project" option on start.

**Ready for IFC later.** Every element has a stable ID, a category that maps to an IFC class
(wall → IfcWall, door → IfcDoor, and so on) and real-world geometry in metres.

**Look (Valeria's choice: blue, in the style of professional BIM tools like Revit).** A light,
calm interface with **blue as the main colour**. The values come from Revit 2027 on Valeria's
computer, sampled on 2026-12-10:
- **File tab and primary buttons:** steel blue `#2878B0` with white text.
- **Title bar, quick-access bar and tab row:** light grey `#D8D8D8`.
- **Ribbon and panels:** near-white `#F4F4F4`, with panel labels in a grey strip underneath.
- **Active tool and hover:** pale blue `#D8ECF4` with a thin `#2878B0` border.
- Icons are simple, with blue accents. Plan and sheet canvases are white, with black linework.
- Selected elements in views turn blue, as is common in BIM tools.
- A dark option for the interface (not for sheets).

This is a colour scheme only. Bimline has its own name, logo, icons and layout. It does not use
Autodesk's or Revit's logos, icons or artwork, and it does not use Hestia's.

**Where it lives.** `C:\Users\valer\OneDrive\Documents\Bimline`, next to Draftline CAD and
Strata, with the same layout: `bimline.html` (source), `App\`, `launcher.py`, `Build exe.ps1`,
`Install Bimline.ps1`. *(My call, following her existing apps.)*

## 6. Left to the builder

- Internal code structure, and how geometry for wall joins, openings and roofs is computed.
- Hidden-line method for sections and elevations.
- Which Draftline code to reuse as-is and which to rewrite. Draftline is one large file and its
  features are not split into modules.
- The exact starter library contents (within §5).
- Keyboard shortcuts (keep them single keys and discoverable).

## 7. Done looks like (version 1)

Valeria opens Bimline and models a single-storey house with two or three wall types, a few door
and window types, a floor and a hip roof. She furnishes the kitchen, bathroom and bedrooms from
the Library, finding each item by its English name in a second or two. She changes a wall type and a window type and sees
every view update. She adds a stair to Level 2, tags the rooms (with their areas), and adds a section and an
elevation. She puts the plan, the elevation and a door and window schedule on an A3 sheet with a filled-in title block and a revision, and exports a PDF that prints at true scale.
It feels at least as quick as doing the same in Hestia.
