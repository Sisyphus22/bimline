// Draws plan primitives on a canvas. World units are metres with y up; the screen has y down.
// Mouse wheel zooms at the cursor, middle-drag pans, F zooms to extents (wired by the app).

const BLUE = '#2878B0';
const INK = '#000000';
const WEIGHT_PX = { cut: 2, thin: 1 };

export class PlanView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 60; // pixels per metre
    this.origin = { x: 0, y: 0 }; // world point at the canvas centre
    this.prims = [];
    this.preview = [];
    this._resize = () => this.resize();
    new ResizeObserver(this._resize).observe(canvas.parentElement);
    this.resize();
    this._wirePanZoom();
  }

  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.canvas.style.width = `${r.width}px`;
    this.canvas.style.height = `${r.height}px`;
    this.draw();
  }

  worldToScreen(p) {
    return { x: this.w / 2 + (p.x - this.origin.x) * this.scale, y: this.h / 2 - (p.y - this.origin.y) * this.scale };
  }

  screenToWorld(px) {
    return { x: this.origin.x + (px.x - this.w / 2) / this.scale, y: this.origin.y - (px.y - this.h / 2) / this.scale };
  }

  /** Metres per screen pixel. */
  pixelSize() { return 1 / this.scale; }

  eventToWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    return this.screenToWorld({ x: e.clientX - r.left, y: e.clientY - r.top });
  }

  zoomExtents(prims = this.prims) {
    const pts = [];
    for (const p of prims) {
      if (p.kind === 'poly') pts.push(...p.pts);
      else if (p.kind === 'line') pts.push(p.a, p.b);
      else if (p.kind === 'arc') pts.push({ x: p.c.x - p.r, y: p.c.y - p.r }, { x: p.c.x + p.r, y: p.c.y + p.r });
    }
    if (!pts.length) { this.origin = { x: 0, y: 0 }; this.scale = 60; this.draw(); return; }
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    this.origin = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    this.scale = Math.min(this.w / Math.max(x1 - x0, 1), this.h / Math.max(y1 - y0, 1)) * 0.8;
    this.draw();
  }

  render(prims, preview = []) {
    this.prims = prims;
    this.preview = preview;
    this.draw();
  }

  draw() {
    const { ctx, dpr } = this;
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.w, this.h);
    this._grid();
    // hatches and fills first, then thin lines, then cut lines on top
    for (const p of this.prims) if (p.kind === 'poly') this._poly(p);
    for (const pass of ['thin', 'cut']) {
      for (const p of this.prims) if (p.kind !== 'poly' && p.weight === pass) this._stroke(p);
    }
    for (const p of this.preview) p.kind === 'poly' ? this._poly(p, true) : this._stroke(p, true);
  }

  _grid() {
    const { ctx } = this;
    const step = this.scale > 40 ? 1 : this.scale > 8 ? 5 : 10;
    const tl = this.screenToWorld({ x: 0, y: 0 }), br = this.screenToWorld({ x: this.w, y: this.h });
    ctx.strokeStyle = '#EEF1F4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(tl.x / step) * step; x <= br.x; x += step) {
      const s = this.worldToScreen({ x, y: 0 }).x;
      ctx.moveTo(Math.round(s) + 0.5, 0); ctx.lineTo(Math.round(s) + 0.5, this.h);
    }
    for (let y = Math.floor(br.y / step) * step; y <= tl.y; y += step) {
      const s = this.worldToScreen({ x: 0, y }).y;
      ctx.moveTo(0, Math.round(s) + 0.5); ctx.lineTo(this.w, Math.round(s) + 0.5);
    }
    ctx.stroke();
  }

  _path(pts) {
    const { ctx } = this;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const s = this.worldToScreen(p);
      i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y);
    });
    ctx.closePath();
  }

  _poly(p, isPreview = false) {
    const { ctx } = this;
    const colour = p.selected || isPreview ? BLUE : INK;
    this._path(p.pts);
    if (p.selected) { ctx.fillStyle = 'rgba(40,120,176,0.12)'; ctx.fill(); }
    if (p.fill === 'brick' || p.fill === 'insulation') {
      ctx.save();
      this._path(p.pts);
      ctx.clip();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      const xs = p.pts.map((q) => this.worldToScreen(q));
      const minX = Math.min(...xs.map((q) => q.x)), maxX = Math.max(...xs.map((q) => q.x));
      const minY = Math.min(...xs.map((q) => q.y)), maxY = Math.max(...xs.map((q) => q.y));
      const gap = p.fill === 'brick' ? Math.max(4, this.scale * 0.03) : Math.max(5, this.scale * 0.04);
      for (let x = minX - (maxY - minY); x < maxX; x += gap) {
        ctx.moveTo(x, maxY); ctx.lineTo(x + (maxY - minY), minY);
      }
      ctx.stroke();
      ctx.restore();
    }
    this._path(p.pts);
    ctx.strokeStyle = colour;
    ctx.lineWidth = isPreview ? 1 : WEIGHT_PX.thin;
    if (isPreview) ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  _stroke(p, isPreview = false) {
    const { ctx } = this;
    ctx.strokeStyle = p.selected || isPreview ? BLUE : INK;
    ctx.lineWidth = WEIGHT_PX[p.weight] ?? 1;
    if (isPreview) ctx.setLineDash([5, 3]);
    ctx.beginPath();
    if (p.kind === 'line') {
      const a = this.worldToScreen(p.a), b = this.worldToScreen(p.b);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    } else if (p.kind === 'arc') {
      const c = this.worldToScreen(p.c);
      // screen y is flipped, so world angles turn the other way
      ctx.arc(c.x, c.y, p.r * this.scale, -p.a1, -p.a0);
    } else if (p.kind === 'marker') {
      const c = this.worldToScreen(p.c);
      ctx.rect(c.x - 4, c.y - 4, 8, 8);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  _wirePanZoom() {
    const c = this.canvas;
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const before = this.eventToWorld(e);
      this.scale = Math.min(5000, Math.max(2, this.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      const after = this.eventToWorld(e);
      this.origin = { x: this.origin.x + before.x - after.x, y: this.origin.y + before.y - after.y };
      this.draw();
    }, { passive: false });
    let pan = null;
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
      pan = { x: e.clientX, y: e.clientY, o: { ...this.origin } };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!pan) return;
      this.origin = { x: pan.o.x - (e.clientX - pan.x) / this.scale, y: pan.o.y + (e.clientY - pan.y) / this.scale };
      this.draw();
    });
    c.addEventListener('pointerup', (e) => { if (e.button === 1) pan = null; });
  }
}
