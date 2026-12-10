/**
 * The built-in model tools: one entry per ribbon button (Systems, Structure, Steel, Concrete). Each entry says how the
 * tool is drawn (mode), what it looks like (look) and which sizes the options bar shows (fields + defaults).
 */
import type { BuiltinLook, BuiltinValues } from './build.ts';

export type BuiltinMode =
  | 'run' | 'point' | 'truss' | 'brace' | 'weld' | 'bolts' | 'areaRebar' | 'pathRebar' | 'shaft' | 'beamSystem' | 'shorten';

export type FieldKey = keyof BuiltinValues;

export interface BuiltinDef {
  id: string;
  label: string;
  icon: string;
  mode: BuiltinMode;
  profile?: 'rect' | 'round';
  shape?: 'box' | 'cyl';
  look: BuiltinLook;
  defaults: BuiltinValues;
  fields: FieldKey[];
  /** Field label overrides (units are added by the bar). */
  labels?: Partial<Record<FieldKey, string>>;
  hint: string;
}

const V = (o: Partial<BuiltinValues>): BuiltinValues => ({ w: 0, h: 0, d: 0, z: 0, count: 1, spacing: 0, ...o });
const sys = (system: string): Array<{ name: string; value: string }> => [{ name: 'System', value: system }];

const RUN_HINT = 'Click points along the route; press Enter to finish. Esc cancels.';
const POINT_HINT = 'Click to place. Space turns it 90°. Esc ends the tool.';

const run = (id: string, label: string, icon: string, profile: 'rect' | 'round', look: BuiltinLook, d: Partial<BuiltinValues>, parallel = false): BuiltinDef => ({
  id, label, icon, mode: 'run', profile, look, defaults: V(d),
  fields: [...(profile === 'rect' ? ['w', 'h'] as FieldKey[] : ['d'] as FieldKey[]), 'z', ...(parallel ? ['count', 'spacing'] as FieldKey[] : [])],
  labels: { z: 'Middle elevation' },
  hint: RUN_HINT,
});

const point = (id: string, label: string, icon: string, shape: 'box' | 'cyl', look: BuiltinLook, d: Partial<BuiltinValues>): BuiltinDef => ({
  id, label, icon, mode: 'point', shape, look, defaults: V(d),
  fields: shape === 'box' ? ['w', 'd', 'h', 'z'] : ['d', 'h', 'z'],
  labels: { z: 'Base elevation', ...(shape === 'box' ? { d: 'Depth' } : {}) },
  hint: POINT_HINT,
});

const DUCT = '#8fb3cc';
const PIPE = '#4f8f57';
const ELEC = '#c08a3e';
const STEEL = '#7b8a90';
const REBAR = '#9c3b2c';

export const BUILTINS: Record<string, BuiltinDef> = Object.fromEntries(([
  // ---- HVAC ----
  run('duct', 'Duct', 'duct', 'rect', { name: 'Duct', color: DUCT, ifc: 'IFCDUCTSEGMENT', predefined: 'RIGIDSEGMENT', props: sys('Supply Air') }, { w: 400, h: 300, z: 2.8 }),
  run('ductPlaceholder', 'Duct Placeholder', 'duct', 'rect', { name: 'Duct Placeholder', color: DUCT, opacity: 0.4, ifc: 'IFCDUCTSEGMENT', props: sys('Supply Air') }, { w: 400, h: 300, z: 2.8 }),
  run('flexDuct', 'Flex Duct', 'flexDuct', 'round', { name: 'Flex Duct', color: '#a9c2d3', ifc: 'IFCDUCTSEGMENT', predefined: 'FLEXIBLESEGMENT', props: sys('Supply Air') }, { d: 250, z: 2.8 }),
  point('ductFitting', 'Duct Fitting', 'ductFitting', 'box', { name: 'Duct Fitting', color: DUCT, ifc: 'IFCDUCTFITTING' }, { w: 450, d: 450, h: 350, z: 2.625 }),
  point('ductAccessory', 'Duct Accessory', 'ductAccessory', 'box', { name: 'Damper', color: '#6f98b5', ifc: 'IFCDAMPER' }, { w: 450, d: 150, h: 350, z: 2.625 }),
  point('airTerminal', 'Air Terminal', 'airTerminal', 'box', { name: 'Air Terminal', color: '#dfe7ee', ifc: 'IFCAIRTERMINAL', predefined: 'DIFFUSER', props: sys('Supply Air') }, { w: 600, d: 600, h: 60, z: 2.94 }),
  run('fabricationPart', 'Fabrication Part', 'duct', 'rect', { name: 'Fabrication Part', color: '#7aa0c0', ifc: 'IFCDUCTSEGMENT' }, { w: 400, h: 300, z: 2.8 }),
  run('multiPointRouting', 'Multi-Point Routing', 'duct', 'rect', { name: 'Fabrication Run', color: '#7aa0c0', ifc: 'IFCDUCTSEGMENT' }, { w: 400, h: 300, z: 2.8 }),
  point('ductworkStiffener', 'Ductwork Stiffener', 'ductAccessory', 'box', { name: 'Ductwork Stiffener', color: STEEL, ifc: 'IFCDISCRETEACCESSORY' }, { w: 40, d: 460, h: 360, z: 2.62 }),
  point('mechEquipment', 'Mechanical Equipment', 'mechEquipment', 'box', { name: 'Mechanical Equipment', color: '#b9c3cc', ifc: 'IFCUNITARYEQUIPMENT', predefined: 'AIRHANDLER' }, { w: 1200, d: 800, h: 1400, z: 0 }),
  point('mechControl', 'Mechanical Control Device', 'device', 'box', { name: 'Thermostat', color: '#f2f2f2', ifc: 'IFCCONTROLLER' }, { w: 90, d: 30, h: 120, z: 1.4 }),
  // ---- Plumbing & piping ----
  run('pipe', 'Pipe', 'pipe', 'round', { name: 'Pipe', color: PIPE, ifc: 'IFCPIPESEGMENT', predefined: 'RIGIDSEGMENT', props: sys('Domestic Cold Water') }, { d: 50, z: 2.6 }),
  run('pipePlaceholder', 'Pipe Placeholder', 'pipe', 'round', { name: 'Pipe Placeholder', color: PIPE, opacity: 0.4, ifc: 'IFCPIPESEGMENT', props: sys('Domestic Cold Water') }, { d: 50, z: 2.6 }),
  run('parallelPipes', 'Parallel Pipes', 'pipe', 'round', { name: 'Pipe', color: PIPE, ifc: 'IFCPIPESEGMENT', props: sys('Domestic Water') }, { d: 50, z: 2.6, count: 3, spacing: 150 }, true),
  point('pipeFitting', 'Pipe Fitting', 'pipeFitting', 'cyl', { name: 'Pipe Fitting', color: PIPE, ifc: 'IFCPIPEFITTING' }, { d: 80, h: 80, z: 2.56 }),
  point('pipeAccessory', 'Pipe Accessory', 'pipeAccessory', 'box', { name: 'Valve', color: '#c94b3b', ifc: 'IFCVALVE' }, { w: 120, d: 80, h: 140, z: 2.53 }),
  run('flexPipe', 'Flex Pipe', 'pipe', 'round', { name: 'Flex Pipe', color: '#6aa36f', ifc: 'IFCPIPESEGMENT', predefined: 'FLEXIBLESEGMENT' }, { d: 32, z: 2.6 }),
  point('plumbingEquipment', 'Plumbing Equipment', 'plumbingEquipment', 'cyl', { name: 'Water Heater', color: '#e9ecef', ifc: 'IFCTANK' }, { d: 600, h: 1500, z: 0 }),
  point('plumbingFixture', 'Plumbing Fixture', 'plumbingFixture', 'box', { name: 'Basin', color: '#f6f8fa', ifc: 'IFCSANITARYTERMINAL', predefined: 'WASHHANDBASIN' }, { w: 550, d: 450, h: 180, z: 0.7 }),
  point('sprinkler', 'Sprinkler', 'sprinkler', 'cyl', { name: 'Sprinkler', color: '#d63b2f', ifc: 'IFCFIRESUPPRESSIONTERMINAL', predefined: 'SPRINKLER', props: sys('Fire Protection') }, { d: 60, h: 80, z: 2.92 }),
  // ---- Electrical ----
  run('wire', 'Wire', 'wire', 'round', { name: 'Wire', color: '#d14b4b', ifc: 'IFCCABLESEGMENT', props: sys('Power') }, { d: 10, z: 2.95 }),
  run('cableTray', 'Cable Tray', 'cableTray', 'rect', { name: 'Cable Tray', color: '#9a9a9a', ifc: 'IFCCABLECARRIERSEGMENT', predefined: 'CABLETRAYSEGMENT' }, { w: 300, h: 100, z: 3.0 }),
  run('conduit', 'Conduit', 'conduit', 'round', { name: 'Conduit', color: ELEC, ifc: 'IFCCABLECARRIERSEGMENT', predefined: 'CONDUITSEGMENT' }, { d: 25, z: 3.0 }),
  run('parallelConduits', 'Parallel Conduits', 'conduit', 'round', { name: 'Conduit', color: ELEC, ifc: 'IFCCABLECARRIERSEGMENT', predefined: 'CONDUITSEGMENT' }, { d: 25, z: 3.0, count: 3, spacing: 75 }, true),
  point('cableTrayFitting', 'Cable Tray Fitting', 'cableTray', 'box', { name: 'Cable Tray Fitting', color: '#9a9a9a', ifc: 'IFCCABLECARRIERFITTING' }, { w: 400, d: 400, h: 100, z: 2.95 }),
  point('conduitFitting', 'Conduit Fitting', 'conduit', 'box', { name: 'Conduit Fitting', color: ELEC, ifc: 'IFCCABLECARRIERFITTING' }, { w: 60, d: 60, h: 60, z: 2.97 }),
  point('electricalEquipment', 'Electrical Equipment', 'electricalEquipment', 'box', { name: 'Distribution Board', color: '#d7dbe0', ifc: 'IFCELECTRICDISTRIBUTIONBOARD' }, { w: 600, d: 200, h: 900, z: 1.0 }),
  point('device', 'Device', 'device', 'box', { name: 'Power Outlet', color: '#f4f4f4', ifc: 'IFCOUTLET', predefined: 'POWEROUTLET' }, { w: 80, d: 25, h: 80, z: 0.3 }),
  // ---- Structure ----
  { id: 'truss', label: 'Truss', icon: 'truss', mode: 'truss', look: { name: 'Truss', color: STEEL, ifc: 'IFCELEMENTASSEMBLY', predefined: 'TRUSS' }, defaults: V({ w: 100, h: 1200, z: 3.0 }), fields: ['w', 'h', 'z'], labels: { w: 'Member size', h: 'Depth', z: 'Bottom chord elevation' }, hint: 'Click the start and the end of the truss.' },
  { id: 'brace', label: 'Brace', icon: 'brace', mode: 'brace', look: { name: 'Brace', color: STEEL, ifc: 'IFCMEMBER', predefined: 'BRACE' }, defaults: V({ w: 100, z: 3.0 }), fields: ['w', 'z'], labels: { w: 'Member size', z: 'Top elevation' }, hint: 'Click the bottom end, then the top end of the brace (in plan).' },
  { id: 'beamSystem', label: 'Beam System', icon: 'beamSystem', mode: 'beamSystem', look: { name: 'Beam System', color: STEEL, ifc: 'IFCBEAM' }, defaults: V({ spacing: 1200 }), fields: ['spacing'], labels: { spacing: 'Beam spacing' }, hint: 'Click two opposite corners of the bay; beams span the short side. Uses the current beam type.' },
  { id: 'shaft', label: 'Shaft', icon: 'shaft', mode: 'shaft', look: { name: 'Shaft Opening', color: '#3aa7c9', opacity: 0.25, ifc: 'IFCOPENINGELEMENT', predefined: 'OPENING' }, defaults: V({ h: 9000 }), fields: ['h'], labels: { h: 'Shaft height' }, hint: 'Click two opposite corners of the shaft. It cuts the floors and slabs it passes through.' },
  { id: 'verticalOpening', label: 'Vertical Opening', icon: 'opening', mode: 'shaft', look: { name: 'Vertical Opening', color: '#3aa7c9', opacity: 0.25, ifc: 'IFCOPENINGELEMENT', predefined: 'OPENING' }, defaults: V({ h: 400 }), fields: ['h'], labels: { h: 'Depth' }, hint: 'Click two opposite corners. It cuts the floor or slab on this level.' },
  run('modelLine', 'Model Line', 'detailLine', 'round', { name: 'Model Line', color: '#2b3946', ifc: 'IFCANNOTATION' }, { d: 6, z: 0 }),
  // ---- Steel fabrication ----
  { id: 'plate', label: 'Plate', icon: 'plate', mode: 'point', shape: 'box', look: { name: 'Steel Plate', color: STEEL, ifc: 'IFCPLATE' }, defaults: V({ w: 300, d: 300, h: 20, z: 0 }), fields: ['w', 'd', 'h', 'z'], labels: { d: 'Length', h: 'Thickness', z: 'Base elevation' }, hint: POINT_HINT },
  { id: 'bolts', label: 'Bolts', icon: 'bolts', mode: 'bolts', look: { name: 'Bolt Group', color: '#3f454b', ifc: 'IFCMECHANICALFASTENER', predefined: 'ANCHORBOLT' }, defaults: V({ d: 20, h: 400, z: -0.38, count: 4, spacing: 200 }), fields: ['d', 'h', 'z', 'count', 'spacing'], labels: { d: 'Bolt diameter', h: 'Bolt length', z: 'Bottom elevation', count: 'Bolts (2, 4 or 6)', spacing: 'Bolt spacing' }, hint: POINT_HINT },
  { id: 'welds', label: 'Welds', icon: 'welds', mode: 'weld', look: { name: 'Weld', color: '#5d4a3a', ifc: 'IFCFASTENER', predefined: 'WELD' }, defaults: V({ d: 8, z: 0.02 }), fields: ['d', 'z'], labels: { d: 'Throat size', z: 'Elevation' }, hint: 'Click the start and the end of the weld.' },
  { id: 'shorten', label: 'Shorten', icon: 'shorten', mode: 'shorten', look: { name: 'Shorten', color: STEEL, ifc: 'IFCBEAM' }, defaults: V({ w: 50 }), fields: ['w'], labels: { w: 'Shorten each end by' }, hint: 'Click a beam to shorten both ends.' },
  // ---- Concrete reinforcement ----
  { id: 'areaRebar', label: 'Area', icon: 'rebar', mode: 'areaRebar', look: { name: 'Area Reinforcement', color: REBAR, ifc: 'IFCREINFORCINGBAR', predefined: 'MAIN' }, defaults: V({ d: 12, spacing: 200, h: 25, count: 2 }), fields: ['d', 'spacing', 'h', 'count'], labels: { d: 'Bar diameter', spacing: 'Bar spacing', h: 'Cover', count: 'Layers (1 or 2)' }, hint: 'Click a floor or slab to fill it with bars both ways.' },
  { id: 'pathRebar', label: 'Path', icon: 'rebar', mode: 'pathRebar', look: { name: 'Path Reinforcement', color: REBAR, ifc: 'IFCREINFORCINGBAR', predefined: 'MAIN' }, defaults: V({ d: 12, spacing: 200, w: 1200, z: -0.04 }), fields: ['d', 'spacing', 'w', 'z'], labels: { d: 'Bar diameter', spacing: 'Bar spacing', w: 'Bar length', z: 'Elevation' }, hint: RUN_HINT },
  { id: 'fabricArea', label: 'Fabric Area', icon: 'rebar', mode: 'areaRebar', look: { name: 'Fabric Area', color: '#8a5a3c', ifc: 'IFCREINFORCINGMESH' }, defaults: V({ d: 6, spacing: 150, h: 25, count: 1 }), fields: ['d', 'spacing', 'h', 'count'], labels: { d: 'Wire diameter', spacing: 'Mesh size', h: 'Cover', count: 'Layers (1 or 2)' }, hint: 'Click a floor or slab to lay welded mesh in it.' },
  { id: 'fabricSheet', label: 'Fabric Sheet', icon: 'rebar', mode: 'areaRebar', look: { name: 'Fabric Sheet', color: '#8a5a3c', ifc: 'IFCREINFORCINGMESH' }, defaults: V({ d: 8, spacing: 200, h: 30, count: 1 }), fields: ['d', 'spacing', 'h', 'count'], labels: { d: 'Wire diameter', spacing: 'Mesh size', h: 'Cover', count: 'Layers (1 or 2)' }, hint: 'Click a floor or slab to lay a fabric sheet in it.' },
] as BuiltinDef[]).map((d) => [d.id, d]));

export const FIELD_LABEL: Record<FieldKey, string> = { w: 'Width', h: 'Height', d: 'Diameter', z: 'Offset', count: 'Count', spacing: 'Spacing' };
/** Unit of each field shown in the bar. */
export const FIELD_UNIT: Record<FieldKey, string> = { w: 'mm', h: 'mm', d: 'mm', z: 'm', count: '', spacing: 'mm' };
