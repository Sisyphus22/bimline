/**
 * Bimline: isometric icons for the main building tools (32×32), in the ribbon's white / steel-grey / blue / orange
 * palette. Drawn from simple boxes in an isometric view so they read like objects, not symbols.
 * Static markup only (never user data). These override the flat icons with the same names.
 */
const K = 0.62;
type P3 = [number, number, number];

/** Isometric projection: x runs right-down, y runs left-down, z goes up. */
const iso = (ox: number, oy: number) => ([x, y, z]: P3): string =>
  `${(ox + (x - y) * 0.866 * K * 2).toFixed(2)} ${(oy + (x + y) * 0.5 * K * 2 - z * K * 2).toFixed(2)}`;

const poly = (cls: string, pts: string[]): string => `<path class="ic-${cls}" d="M${pts.join('L')}Z"/>`;
const line = (cls: string, a: string, b: string): string => `<path class="ic-${cls}" d="M${a}L${b}"/>`;

/** A box seen from the front-right: top, left-front and right-front faces. */
function box(o: [number, number], x: number, y: number, z: number, w: number, d: number, h: number, top = 's1', left = 's2', right = 's3'): string {
  const P = iso(o[0], o[1]);
  const v = (a: number, b: number, c: number): string => P([a, b, c]);
  return (
    poly(left, [v(x, y + d, z), v(x + w, y + d, z), v(x + w, y + d, z + h), v(x, y + d, z + h)]) +
    poly(right, [v(x + w, y, z), v(x + w, y + d, z), v(x + w, y + d, z + h), v(x + w, y, z + h)]) +
    poly(top, [v(x, y, z + h), v(x + w, y, z + h), v(x + w, y + d, z + h), v(x, y + d, z + h)])
  );
}

/** I-section member along x (steel beam). */
function iBeamX(o: [number, number], x: number, y: number, z: number, len: number, b: number, h: number, t: number): string {
  return box(o, x, y, z, len, b, t) + box(o, x, y + b / 2 - t / 2, z + t, len, t, h - 2 * t) + box(o, x, y, z + h - t, len, b, t);
}

/** I-section column (vertical). */
function iColumn(o: [number, number], x: number, y: number, z: number, b: number, h: number, t: number): string {
  return box(o, x, y, z, t, b, h) + box(o, x + t, y + b / 2 - t / 2, z, b - 2 * t, t, h) + box(o, x + b - t, y, z, t, b, h);
}

const O: [number, number] = [16, 9];

/** Moves and scales a drawing so it fills the 32×32 box (2 px margin), keeping its proportions. */
function fit(svg: string, pad = 2): string {
  const pairs = [...svg.matchAll(/d="([^"]*)"/g)].flatMap((m) => [...m[1]!.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const));
  const circles = [...svg.matchAll(/cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
  const all = [...pairs, ...circles];
  if (!all.length) return svg;
  const xs = all.map((a) => a[0]);
  const ys = all.map((a) => a[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.min((32 - 2 * pad) / (x1 - x0 || 1), (32 - 2 * pad) / (y1 - y0 || 1));
  const tx = (32 - (x1 - x0) * k) / 2 - x0 * k;
  const ty = (32 - (y1 - y0) * k) / 2 - y0 * k;
  const X = (x: number): string => (x * k + tx).toFixed(2);
  const Y = (y: number): string => (y * k + ty).toFixed(2);
  return svg
    .replace(/d="([^"]*)"/g, (_m, d: string) => `d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_q, a: string, b: string) => `${X(Number(a))} ${Y(Number(b))}`)}"`)
    .replace(/cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g, (_m, a: string, b: string) => `cx="${X(Number(a))}" cy="${Y(Number(b))}"`)
    .replace(/ (r|rx|ry)="([\d.]+)"/g, (_m, n: string, v: string) => ` ${n}="${(Number(v) * k).toFixed(2)}"`);
}

const RAW: Record<string, string> = {
  wall: (() => {
    const P = iso(5, 13);
    let s = box([5, 13], 0, 0, 0, 14, 2.4, 9);
    for (let z = 2.25; z < 9; z += 2.25) s += line('ln', P([0, 2.4, z]), P([14, 2.4, z]));
    for (let r = 0; r < 4; r++) {
      const z0 = r * 2.25;
      for (let x = r % 2 ? 1.75 : 3.5; x < 14; x += 3.5) s += line('ln', P([x, 2.4, z0]), P([x, 2.4, z0 + 2.25]));
    }
    return s;
  })(),
  structWall: (() => {
    const P = iso(5, 13);
    let s = box([5, 13], 0, 0, 0, 14, 2.6, 9, 's1', 's3', 's3');
    for (let x = 2; x < 14; x += 3) s += line('ac', P([x, 2.6, 0.8]), P([x, 2.6, 8.2]));
    s += line('ac', P([0.8, 2.6, 2.5]), P([13.2, 2.6, 2.5])) + line('ac', P([0.8, 2.6, 6.5]), P([13.2, 2.6, 6.5]));
    return s;
  })(),
  column: box([16, 4], 0, 0, 0, 9, 9, 2.2, 's1', 's2', 's3') + box([16, 4], 2.5, 2.5, 2.2, 4, 4, 15) ,
  beam: box([16, 6], 0, 0, 0, 3, 3, 13, 's1', 's2', 's3') + iBeamX([16, 6], 3, 0, 10, 13, 3, 3, 0.7),
  beamConcrete: box([16, 6], 0, 0, 0, 4, 4, 13) + box([16, 6], 4, 0, 9, 13, 4, 4),
  steelColumn: box([16, 6], -2, -2, 0, 9, 9, 1.2, 's3', 's2', 's3') + iColumn([16, 6], 0, 0, 1.2, 5, 16, 1),
  floor: box([16, 11], 0, 0, 0, 13, 11, 1.6, 'bl', 's2', 's3'),
  slab: box([16, 10], 0, 0, 0, 13, 11, 2.6, 's1', 's2', 's3') + (() => { const P = iso(16, 10); return line('ln', P([2, 2, 2.6]), P([11, 2, 2.6])) + line('ln', P([2, 5.5, 2.6]), P([11, 5.5, 2.6])) + line('ln', P([2, 9, 2.6]), P([11, 9, 2.6])); })(),
  ceiling: (() => {
    const P = iso(16, 7);
    let s = box([16, 7], 0, 0, 8, 13, 11, 1, 'bl', 's2', 's3');
    for (let x = 3.25; x < 13; x += 3.25) s += line('ln', P([x, 0, 9]), P([x, 11, 9]));
    for (let y = 3.67; y < 11; y += 3.67) s += line('ln', P([0, y, 9]), P([13, y, 9]));
    return s + line('ln ic-ds', P([6.5, 5.5, 0]), P([6.5, 5.5, 8]));
  })(),
  roof: (() => {
    const P = iso(13, 11);
    const v = (a: number, b: number, c: number): string => P([a, b, c]);
    return (
      poly('s2', [v(0, 10, 0), v(12, 10, 0), v(12, 10, 4), v(0, 10, 4)]) +
      poly('s3', [v(12, 0, 0), v(12, 10, 0), v(12, 10, 4), v(12, 5, 8), v(12, 0, 4)]) +
      poly('bl', [v(-1, 5, 8), v(13, 5, 8), v(13, 10.8, 3.4), v(-1, 10.8, 3.4)]) +
      poly('s1', [v(-1, -0.8, 3.4), v(13, -0.8, 3.4), v(13, 5, 8), v(-1, 5, 8)])
    );
  })(),
  footing: box([16, 12], 0, 0, 0, 11, 11, 3.5, 's1', 's2', 's3') + box([16, 12], 3.5, 3.5, 3.5, 4, 4, 8),
  isolated: box([16, 12], 0, 0, 0, 11, 11, 3.5, 's1', 's2', 's3') + box([16, 12], 3.5, 3.5, 3.5, 4, 4, 8),
  stair: (() => {
    let s = '';
    for (let i = 0; i < 5; i++) s += box([16, 5], i * 2.6, 0, 0, 2.6, 7, (5 - i) * 2.2);
    return s;
  })(),
  ramp: (() => {
    const P = iso(16, 12);
    const v = (a: number, b: number, c: number): string => P([a, b, c]);
    return poly('s2', [v(0, 7, 0), v(13, 7, 0), v(0, 7, 6)]) + poly('s3', [v(13, 0, 0), v(13, 7, 0), v(13, 7, 0)]) + poly('s1', [v(0, 0, 6), v(13, 0, 0), v(13, 7, 0), v(0, 7, 6)]) + line('ac', v(3, 3.5, 4.6), v(10, 3.5, 1.4));
  })(),
  railing: (() => {
    const P = iso(6, 14);
    let s = box([6, 14], 0, 0, 0, 14, 1, 1, 's1', 's2', 's3');
    for (let x = 0; x <= 14; x += 3.5) s += line('ln2', P([x, 0.5, 1]), P([x, 0.5, 9]));
    return s + box([6, 14], -0.4, 0, 9, 14.8, 1, 1, 'bl', 's2', 's3');
  })(),
  // ---- steel and concrete
  connection: iColumn(O, 0, 0, 0, 5, 18, 1) + iBeamX(O, 5.2, 0.5, 11, 10, 4, 4, 0.8) + box(O, 5, 0, 10.2, 0.6, 5, 5.6, 'bl', 'bl', 'bl'),
  rebar: (() => {
    const P = iso(16, 5);
    let s = '';
    const c: Array<[number, number]> = [[0, 0], [7, 0], [7, 7], [0, 7]];
    for (let z = 1; z <= 17; z += 4) s += `<path class="ic-ac" d="M${c.map(([x, y]) => P([x, y, z])).join('L')}Z"/>`;
    for (const [x, y] of c) s += line('ln2', P([x, y, 0]), P([x, y, 18]));
    return s;
  })(),
  plate: (() => {
    const P = iso(16, 12);
    let s = box([16, 12], 0, 0, 0, 12, 10, 1.2, 'bl', 's2', 's3');
    for (const [x, y] of [[2, 2], [10, 2], [2, 8], [10, 8]] as Array<[number, number]>) {
      const [cx, cy] = P([x, y, 1.2]).split(' ').map(Number);
      s += `<ellipse class="ic-s3" cx="${cx}" cy="${cy}" rx="1.3" ry="0.75"/>`;
    }
    return s;
  })(),
  bolts: box([16, 5], 0, 0, 13, 6, 6, 3, 's1', 's2', 's3') + box([16, 5], 1.8, 1.8, 0, 2.4, 2.4, 13, 's1', 's2', 's3') + (() => { const P = iso(16, 5); let s = ''; for (let z = 1.5; z < 11; z += 1.6) s += line('ln', P([1.8, 4.2, z]), P([4.2, 4.2, z + 0.8])); return s; })(),
  welds: box([16, 12], 0, 0, 0, 14, 8, 1.5, 's1', 's2', 's3') + box([16, 12], 6, 0, 1.5, 1.5, 8, 10, 's1', 's2', 's3') + (() => {
    const P = iso(16, 12);
    let s = '';
    for (let y = 0.5; y < 8; y += 1.5) {
      const [cx, cy] = P([5.6, y, 1.9]).split(' ').map(Number);
      s += `<circle class="ic-fa" cx="${cx}" cy="${cy}" r="0.95"/>`;
    }
    return s;
  })(),
  truss: (() => {
    const P = iso(5, 14);
    const v = (a: number, c: number): string => P([a, 0, c]);
    return box([5, 14], 0, 0, 0, 16, 1, 1) + box([5, 14], 0, 0, 7, 16, 1, 1) + ['M' + v(0, 1) + 'L' + v(4, 7) + 'L' + v(8, 1) + 'L' + v(12, 7) + 'L' + v(16, 1)].map((d) => `<path class="ic-ln2" d="${d}"/>`).join('');
  })(),
  brace: box([16, 5], 0, 0, 0, 2, 2, 16) + box([16, 5], 12, 0, 0, 2, 2, 16) + (() => { const P = iso(16, 5); return line('ln2', P([2, 1, 1]), P([12, 1, 15])) + line('ln2', P([2, 1, 15]), P([12, 1, 1])); })(),
};

export const ICONES_ISO: Record<string, string> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, fit(v)]));
