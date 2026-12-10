<div align="center">

<img src="docs/bimline/icon.png" alt="Bimline" width="96" height="96">

# Bimline

**A BIM app for architecture, in English, with Revit-style ribbons.**
Model the building once and get plans, 3D, sections, elevations, schedules and sheets from the same model.

**[Download the latest version →](https://github.com/Sisyphus22/bimline/releases/latest)**

<img src="docs/bimline/3d.png" alt="A small building modelled in Bimline, shown in 3D" width="820">

</div>

## Download

| Your computer | File to download |
|---|---|
| Windows 10 / 11 | `Bimline_…_x64-setup.exe` |
| Ubuntu / Debian | `Bimline_…_amd64.deb` |
| Fedora / openSUSE | `Bimline-…x86_64.rpm` |
| Any other Linux | `Bimline_…_amd64.AppImage` |
| Mac (experimental, not yet tested on a real Mac) | `Bimline_…_universal.dmg` |

**Windows:** run the `.exe`. The app is not code-signed yet, so if Windows SmartScreen says
"Windows protected your PC", click **More info → Run anyway**.

**Mac:** open the `.dmg`, drag Bimline into Applications, then the first time **right-click Bimline → Open**.

## What it does

- **Walls that behave like real walls:** wall types made of layers (function, material, thickness and priority),
  clean L, T and X junctions resolved layer by layer, curved walls, walls by rectangle, top profiles, sweeps and bands.
- **Doors and windows** hosted in walls, with a large catalogue of door and window types.
- **Floors, slabs, roofs and ceilings**, stairs, ramps, railings, columns, beams, footings, rooms and areas.
- **Views from one model:** floor plans, roof and ceiling plans, 3D, sections, elevations and schedules.
- **Documentation:** dimensions (including automatic dimensions), tags, text, detail lines, revision clouds, sheets and PDF.
- **Massing & site:** conceptual masses, toposurface, building pads, property lines and cut-and-fill.
- **Furniture and components:** a library of parametric furniture plus a component creator.
- **Open formats:** IFC, DXF, PDF and CSV export; IFC, DXF, glTF, OBJ, FBX, COLLADA and SketchUp import.

## Concrete and Steel

Like in Revit, these tools work on structural elements you have placed. **Concrete** has Concrete Column, Concrete
Beam, Footing and Structural Slab, plus **Rebar** (bars and ties/stirrups in columns and beams, a mesh in footings).
**Steel** has Steel Column and Steel Beam, plus **Connection** and **Connection Automation**, which add a base plate
with anchor bolts under steel columns. Rebar, plates and bolts are real 3D elements and export to IFC.

## AI Assistant (the AI tab)

Bimline can work with the AI you already use. Open **AI → AI Settings**, choose **Claude, ChatGPT, Gemini,
Ollama** (free, runs on your own computer) or any OpenAI-compatible service, and paste your own key.
Then **Ask AI** for a change, for example *"add a 4 x 5 m bedroom with a door and a window"*, or click
**Explain Model**.

The AI only **proposes**. Bimline tries the change on a copy of the project, shows what would be created,
changed or deleted, and nothing happens until you click **Apply**. One Undo takes it back. Your key stays on
your computer and is sent only to the service it belongs to. What the AI can do today: walls, rooms,
doors, windows, room labels, moving, rotating, deleting, wall heights and renaming rooms.

## The ribbons

The tabs follow the Revit layout: **Architecture, Structure, Concrete, Steel, Systems, Insert, Annotate,
Analyze, Massing & Site, Collaborate, View, Manage, Add-Ins, AI and Modify**.

Tools with coloured icons work. Tools that are **greyed out** are placeholders for things that are not
built yet (for example most of Systems/MEP, Steel and Concrete detailing). Hover over a greyed-out tool
and it says it is planned for a later version.

<img src="docs/bimline/ribbons.png" alt="All Bimline ribbon tabs" width="820">

## For developers

- `npm ci`, then `npm run build` builds the web app into `apps/web/dist`.
- `npm run dev` runs it locally.
- `npm run typecheck` checks the TypeScript.
- The desktop app is in `desktop/` (Tauri). Pushing a tag like `v0.3.0` builds the Windows, Linux and
  macOS installers on GitHub Actions and attaches them to a release.

## Credits and licence

Bimline is built on **[Hestia](https://github.com/engdennylsonsantos-cloud/Hestia)** by Dennylson Santos and
contributors, an open-source BIM project released under the MIT licence. Bimline adds its own name, logo,
colours and icon style, an English interface and the Revit-style ribbon layout.
Bimline is not affiliated with or endorsed by the Hestia project.

The code is under the MIT licence: see [LICENSE](LICENSE). Third-party components and their licences are
listed in [NOTICE](NOTICE). Some of the inherited technical documents in `docs/` are still in Portuguese.

"Revit" is a trademark of Autodesk, Inc. Bimline is not affiliated with Autodesk.
