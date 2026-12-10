# Bimline

A fast BIM app for work and study: draw the building, and the plans and 3D follow by themselves.
Change a wall type once and every wall of that type updates, layer by layer.

![Bimline: a floor plan and the live 3D view side by side](docs/screenshot.png)

## Download

**[Get the latest version →](https://github.com/Sisyphus22/bimline/releases/latest)**

| Your computer | File to download |
|---|---|
| Windows 10 / 11 | `Bimline-…-win-x64.exe` |
| Mac with Apple Silicon (M1 and later) | `Bimline-…-mac-arm64.dmg` |
| Mac with Intel | `Bimline-…-mac-x64.dmg` |
| Ubuntu / Debian | `Bimline-…-linux-amd64.deb` |
| Any other Linux | `Bimline-…-linux-x86_64.AppImage` |

### Installing

**Windows** — run the `.exe` and follow the steps. If Windows SmartScreen says "Windows protected
your PC", click **More info → Run anyway** (the app is not code-signed yet).

**macOS** — open the `.dmg` and drag Bimline into Applications. The first time, macOS says the app
is from an *unidentified developer*: **right-click Bimline → Open**, then **Open** again. After that
it opens normally.

**Ubuntu / Debian** — in the folder you downloaded to:

```bash
sudo apt install ./Bimline-*-linux-amd64.deb
```

**Other Linux (AppImage)**:

```bash
chmod +x Bimline-*.AppImage
./Bimline-*.AppImage
```

## Using it

| Key | Does |
|---|---|
| `V` | Modify: click or drag a box to select |
| `W` | Wall: click, click, click… `Esc` ends the chain; type a length in mm and press `Enter` |
| `D` / `N` | Door / Window: click a wall; `Space` flips |
| `M` | Move the selection: base point, then destination |
| `Delete` | Delete the selection |
| `F` | Zoom to fit |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+S` / `Ctrl+O` / `Ctrl+N` | Save / Open / New |

Wheel zooms, middle-drag pans. In 3D, left-drag orbits. Projects save as `.bimline` files; an
autosave brings back unsaved work after a crash.

## For developers

- `npm install`, then `npm run build` makes `App/Bimline.html` (one offline file).
- `npm test` runs the tests.
- `cd desktop && npm install && npm start` runs the desktop app.
- Pushing a `v*` tag builds the Windows, macOS and Linux installers on GitHub Actions and
  attaches them to that release.

© 2026 Valeria · All rights reserved
