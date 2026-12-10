# Hestia → Bimline: what to add

Hestia was looked at on 10 Dec 2026, ribbon by ribbon, plus its File menu, Project Browser and status
bar. Only its **features** are listed here. Bimline copies none of its artwork, icons, names or code.

✅ in Bimline 0.1 · 🔜 already in the Bimline plan · ➕ new, found in Hestia ·
⚪ the button is there in Hestia but greyed out even in a floor plan (it looks unfinished there too)

## What Hestia has, by area

| Area | Hestia | Bimline |
|---|---|---|
| **Walls, doors, windows** | Wall, Door, Window, wall types | ✅ |
| **Levels** | Levels, Grid | ✅ levels · ➕ grids |
| **Floors, roofs, ceilings** | Floor, Roof, Ceiling, roof plans, ceiling plans | 🔜 floors and roofs · ➕ ceilings, roof plans, ceiling plans |
| **Circulation** | Stair, Railing, Ramp | 🔜 stairs · ➕ railings, ramps |
| **Columns and components** | Column, Component, Library, Component Creator | 🔜 library · ➕ columns, component creator |
| **Openings** | By Face, Shaft, Wall, Vertical, Dormer | ➕ |
| **Rooms** | Room, Area Plans | 🔜 rooms with areas · ➕ area plans |
| **Views** | 3D, Section, Elevation, Callout, Drafting, Legends, Visibility/Graphics, View Templates, Filters, Hidden Line, scale and detail level | ✅ plan and 3D · 🔜 sections, elevations · ➕ the rest |
| **Annotation** | Aligned, angular and **auto** dimensions, detail line, filled region, revision cloud, text, Tag by Category, Tag All, Wall Type Codes, North Arrow | 🔜 annotation · ➕ auto dimensions, Tag All, wall type codes, revision cloud |
| **Schedules and sheets** | Schedules, Sheet, Add View, Publish Sheets, title block | 🔜 |
| **Import** | Import CAD, Manage CAD, Import Survey, Import IFC, Import PDF / Image ⚪ | ➕ |
| **Export** | DXF (editable layers), PDF (all sheets), Publish (one file per sheet), IFC, glTF for rendering in Blender | 🔜 PDF · ➕ DXF, IFC, glTF |
| **Furniture** | Import furniture, My blocks, Place furniture | 🔜 furniture library (with your 3D models) |
| **Site** | Toposurface, Edit Terrain, Subregion, Building Pad, Property Line, Lot table, Cut and Fill + map, Contour Label ⚪, Spot Elevation ⚪ | ➕ |
| **Massing** | Mass, Floors/Walls/Roof from mass ⚪ | ➕ |
| **Structure** | Beam, structural wall, column and floor, Truss, Brace, Beam System, foundations (isolated, wall, slab), Connection, Rebar | ➕ |
| **Render** | Render, Render Gallery | ➕ |
| **Manage** | Materials, Object Styles, Location, Phases ⚪, Select by ID ⚪, Macro Manager ⚪ | ➕ materials, location · later: the rest |
| **Collaborate** | Share link, join a session, participants, synchronise, session history, worksets | ➕ needs a server: a decision for later |
| **Steel, Precast, Systems (MEP), Analyze** | Bolts, welds, panels, ducts, pipes, conduits, energy… ⚪ almost all greyed out | later, once the rest is solid |
| **Options** | Language, light/dark theme, add-ins | ➕ |
| **Drawing aids** | Snap, Ortho, Polar with an angle step, Gravity, "Model has no warnings" checker | ✅ snap, ortho, angles · ➕ warnings checker |

## Proposed order

Each stage ends as a new downloadable version, like 0.1.

1. **Stage 2 – Building shell:** floors, roofs (plus a roof plan), ceilings, stairs, railings, ramps, columns, grids, openings.
2. **Stage 3 – Drawings:** sections, elevations, callouts, roof and ceiling plans, visibility settings, hidden line, view scale.
3. **Stage 4 – Documentation:** dimensions (including auto), text, tags (including Tag All and wall type codes), detail lines, filled regions, rooms and areas, schedules, sheets, PDF and Publish.
4. **Stage 5 – Library:** furniture and fixtures from your 3D models, My blocks, a component creator, materials.
5. **Stage 6 – Exchange:** DXF and IFC in and out, CAD and PDF underlays, survey import, glTF export.
6. **Stage 7 – Site:** terrain, building pads, property lines, lot table, cut and fill.
7. **Stage 8 – Structure:** beams, structural columns, walls and floors, trusses, foundations.
8. **Stage 9 – Render:** realistic renders and a gallery.
9. **Later, by your choice:** live collaboration, steel, precast, MEP systems, energy analysis, macros.
