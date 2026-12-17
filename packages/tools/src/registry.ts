import type { SketchTarget } from '@hestia/geom';
import type { Tool, ToolEnv } from './types.ts';
import { t as translate, TOOL_LABEL_EN, type DictKey, type Lang } from './i18n.ts';
import { PerimeterTool } from './perimeterTool.ts';
import { WallTool } from './wallTool.ts';
import { OpeningTool } from './openingTool.ts';
import { CurtainOpeningTool } from './curtainOpeningTool.ts';
import { CurtainGridLineTool } from './curtainGridLineTool.ts';
import { SelectTool } from './selectTool.ts';
import { MirrorTool, MoveTool, RotateTool } from './transformTools.ts';
import { SectionAlignTool } from './sectionEditTools.ts';
import { SectionMoveTool } from './sectionMoveTool.ts';
import { ArrayTool } from './arrayTool.ts';
import { OffsetTool } from './offsetTool.ts';
import { AlignTool } from './alignTool.ts';
import { MeasureTool } from './trimAlign.ts';
import { TrimTool } from './trimTool.ts';
import { JoinTool } from './joinTool.ts';
import { SplitTool } from './splitTool.ts';
import { SectionTool } from './sectionTool.ts';
import { RehostTool } from './rehostTool.ts';
import { FloorTool } from './floorTool.ts';
import { SlabTool } from './slabTool.ts';
import { CeilingTool } from './ceilingTool.ts';
import { SlopeTool } from './slabSlopeTool.ts';
import { ParallelTool } from './parallelTool.ts';
import { RoofTool } from './roofTool.ts';
import { RoofExtrusionTool } from './roofExtrusionTool.ts';
import { RoofArrowTool } from './roofArrowTool.ts';
import { AttachRoofTool, DetachRoofTool } from './attachRoofTool.ts';
import { StairTool } from './stairTool.ts';
import { StairRunTool } from './stairRunTool.ts';
import { RampTool } from './rampTool.ts';
import { GuardaCorpoTool } from './guardaCorpoTool.ts';
import { DimensionTool } from './dimensionTool.ts';
import { AngularDimensionTool } from './angularDimensionTool.ts';
import { LinearDimensionTool } from './linearDimensionTool.ts';
import { CurveDimensionTool } from './curveDimensionTool.ts';
import { SpotSlopeTool } from './spotSlopeTool.ts';
import { TextTool } from './textTool.ts';
import { RoomTool } from './roomTool.ts';
import { RoomSeparatorTool } from './roomSeparatorTool.ts';
import { DetailLineTool } from './detailLineTool.ts';
import { DetailRegionTool } from './detailRegionTool.ts';
import { TagTool } from './tagTool.ts';
import { DefineNorthTool, NorthArrowTool, RevisionCloudTool, SpotCoordinateTool, SpotElevationTool } from './annotationExtraTools.ts';
import { GridTool } from './gridTool.ts';
import { LevelTool } from './levelTool.ts';
import { PasteTool } from './pasteTool.ts';
import { TerrainTool } from './terrainTool.ts';
import { TerrainEditTool } from './terrainEditTool.ts';
import { TerrainLabelTool, TerrainSpotTool } from './terrainLabelTool.ts';
import { TerrainRegionTool } from './terrainRegionTool.ts';
import { LotTool } from './lotTool.ts';
import { ColumnTool } from './columnTool.ts';
import { BeamTool } from './beamTool.ts';
import { FootingTool } from './footingTool.ts';
import { MassTool } from './massTool.ts';
import { ComponentTool } from './componentTool.ts';
import { FurnitureTool } from './furnitureTool.ts';

export type ToolId = 'select' | 'wall' | 'component' | 'furniture' | 'floor' | 'slab' | 'ceiling' | 'slope' | 'door' | 'window' | 'curtainDoor' | 'curtainWindow' | 'curtainGridLine' | 'move' | 'copy' | 'rotate' | 'mirror' | 'array' | 'offset' | 'parallel' | 'trim' | 'align' | 'joins' | 'split' | 'measure' | 'level' | 'section' | 'rehost' | 'roof' | 'roofarrow' | 'roofextrusion' | 'attachroof' | 'detachroof' | 'stair' | 'stairrun' | 'ramp' | 'railing' | 'dimension' | 'linearDimension' | 'angularDimension' | 'radialDimension' | 'diameterDimension' | 'arcLengthDimension' | 'spotElevation' | 'spotCoordinate' | 'spotSlope' | 'northArrow' | 'defineNorth' | 'revisionCloud' | 'grid' | 'text' | 'room' | 'roomsep' | 'detailLine' | 'filledRegion' | 'tag' | 'perimeter' | 'paste' | 'column' | 'beam' | 'footing' | 'mass' | 'plugin' | 'terrain' | 'terrainEdit' | 'terrainLabel' | 'terrainSpot' | 'terrainRegion' | 'lot';

export const TOOL_GROUPS: Array<{ title: string; tools: ToolId[] }> = [
  { title: 'Build', tools: ['wall', 'component', 'column', 'beam', 'footing', 'door', 'window', 'curtainDoor', 'curtainWindow', 'curtainGridLine', 'floor', 'slab', 'ceiling', 'roof', 'stair', 'stairrun', 'ramp', 'railing', 'room'] },
  { title: 'Modify', tools: ['move', 'copy', 'rotate', 'mirror', 'array', 'offset', 'parallel', 'trim', 'align', 'joins', 'split', 'rehost', 'slope', 'attachroof', 'detachroof'] },
  { title: 'Annotate', tools: ['level', 'dimension', 'linearDimension', 'angularDimension', 'radialDimension', 'diameterDimension', 'arcLengthDimension', 'spotElevation', 'spotCoordinate', 'spotSlope', 'text', 'detailLine', 'filledRegion', 'revisionCloud', 'tag', 'northArrow'] },
  { title: 'Measure', tools: ['measure'] },
];

/** Chave do título de cada grupo da faixa (PT é o fallback de `TOOL_GROUPS`). */
const GROUP_KEYS: Record<string, DictKey> = {
  Construir: 'tl_grp_build',
  Build: 'tl_grp_build',
  Modify: 'tl_grp_modify',
  Annotate: 'tl_grp_annotate',
  Measure: 'tl_grp_measure',
  Modificar: 'tl_grp_modify',
  Anotar: 'tl_grp_annotate',
  Medir: 'tl_grp_measure',
};

/** Título do grupo no idioma pedido (o título PT desconhecido volta como veio). */
export function toolGroupTitle(title: string, lang: Lang = 'en'): string {
  const key = GROUP_KEYS[title];
  return key ? translate(lang, key) : title;
}

/** Cria a ferramenta. `perimeterTarget` só vale para 'perimeter' (o elemento que o perímetro cria ou edita). */
export function createTool(id: ToolId, env: ToolEnv, perimeterTarget: SketchTarget = 'roof'): Tool {
  switch (id) {
    case 'select':
      return new SelectTool(env);
    case 'furniture':
      return new FurnitureTool(env);
    case 'paste':
      return new PasteTool(env);
    case 'terrain':
      return new TerrainTool(env);
    case 'terrainEdit':
      return new TerrainEditTool(env);
    case 'terrainLabel':
      return new TerrainLabelTool(env);
    case 'terrainSpot':
      return new TerrainSpotTool(env);
    case 'terrainRegion':
      return new TerrainRegionTool(env);
    case 'lot':
      return new LotTool(env);
    case 'plugin': // SUPLEMENTOS: a ferramenta de suplemento é criada pelo app (`PluginTool`, com a ponte do handler); aqui só o reserva.
      return new SelectTool(env);
    case 'perimeter':
      return new PerimeterTool(env, perimeterTarget);
    case 'wall':
      return new WallTool(env);
    case 'component':
      return new ComponentTool(env);
    case 'floor':
      return new FloorTool(env);
    case 'slab':
      return new SlabTool(env);
    case 'ceiling':
      return new CeilingTool(env);
    case 'slope':
      return new SlopeTool(env);
    case 'roof':
      return new RoofTool(env);
    case 'roofarrow':
      return new RoofArrowTool(env);
    case 'roofextrusion':
      return new RoofExtrusionTool(env);
    case 'attachroof':
      return new AttachRoofTool(env);
    case 'detachroof':
      return new DetachRoofTool(env);
    case 'stair':
      return new StairTool(env);
    case 'stairrun':
      return new StairRunTool(env);
    case 'ramp':
      return new RampTool(env);
    case 'railing':
      return new GuardaCorpoTool(env);
    case 'dimension':
      return new DimensionTool(env);
    case 'linearDimension':
      return new LinearDimensionTool(env);
    case 'angularDimension':
      return new AngularDimensionTool(env);
    case 'radialDimension':
    case 'diameterDimension':
    case 'arcLengthDimension':
      return new CurveDimensionTool(env, id);
    case 'grid':
      return new GridTool(env);
    case 'text':
      return new TextTool(env);
    case 'room':
      return new RoomTool(env);
    case 'roomsep':
      return new RoomSeparatorTool(env);
    case 'detailLine':
      return new DetailLineTool(env);
    case 'filledRegion':
      return new DetailRegionTool(env);
    case 'tag':
      return new TagTool(env);
    case 'door':
      return new OpeningTool(env, 'door');
    case 'window':
      return new OpeningTool(env, 'window');
    case 'curtainDoor':
      return new CurtainOpeningTool(env, 'curtainDoor');
    case 'curtainWindow':
      return new CurtainOpeningTool(env, 'curtainWindow');
    case 'curtainGridLine':
      return new CurtainGridLineTool(env);
    case 'move':
      return env.section?.() ? new SectionMoveTool(env) : new MoveTool(env, false);
    case 'copy':
      return env.section?.() ? new SectionMoveTool(env, true) : new MoveTool(env, true);
    case 'rotate':
      return new RotateTool(env);
    case 'mirror':
      return new MirrorTool(env);
    case 'array':
      return new ArrayTool(env);
    case 'offset':
      return new OffsetTool(env);
    case 'parallel':
      return new ParallelTool(env);
    case 'trim':
      return new TrimTool(env);
    case 'align':
      return env.section?.() || env.isSectionView?.() ? new SectionAlignTool(env) : new AlignTool(env);
    case 'joins':
      return new JoinTool(env);
    case 'split':
      return new SplitTool(env);
    case 'measure':
      return new MeasureTool(env);
    case 'level':
      return new LevelTool(env);
    case 'rehost':
      return new RehostTool(env);
    case 'section':
      return new SectionTool(env);
    case 'column':
      return new ColumnTool(env);
    case 'beam':
      return new BeamTool(env);
    case 'footing':
      return new FootingTool(env);
    case 'spotElevation':
      return new SpotElevationTool(env);
    case 'spotCoordinate':
      return new SpotCoordinateTool(env);
    case 'spotSlope':
      return new SpotSlopeTool(env);
    case 'northArrow':
      return new NorthArrowTool(env);
    case 'defineNorth':
      return new DefineNorthTool(env);
    case 'revisionCloud':
      return new RevisionCloudTool(env);
    case 'mass':
      return new MassTool(env);
  }
}

export const TOOL_LABEL: Record<ToolId, string> = {
  select: 'Select',
  paste: 'Paste',
  plugin: 'Add-in',
  furniture: 'Furniture',
  wall: 'Wall',
  component: 'Component',
  floor: 'Floor',
  slab: 'Slab',
  ceiling: 'Ceiling',
  roof: 'Roof',
  slope: 'Slope',
  roofarrow: 'Slope arrow',
  roofextrusion: 'Roof by Extrusion',
  door: 'Port',
  window: 'Window',
  curtainDoor: 'Curtain wall door',
  curtainWindow: 'Curtain wall window',
  curtainGridLine: 'Curtain grid line',
  move: 'Move',
  copy: 'Copy',
  rotate: 'Rotate',
  mirror: 'Mirror',
  array: 'Array',
  offset: 'Offset',
  parallel: 'Parallel wall',
  trim: 'Trim',
  align: 'Align',
  joins: 'Join',
  split: 'Split',
  measure: 'Measure',
  level: 'Level',
  section: 'Section',
  rehost: 'Pick New Host',
  attachroof: 'Attach top',
  detachroof: 'Detach top',
  stair: 'Stair by Sketch',
  stairrun: 'Stair (straight/L/U/spiral)',
  ramp: 'Ramp',
  railing: 'Guarda-corpo',
  dimension: 'Dimension',
  linearDimension: 'Cota linear',
  angularDimension: 'Angular dimension',
  radialDimension: 'Cota radial',
  diameterDimension: 'Cota de diâmetro',
  arcLengthDimension: 'Cota de comprimento de arco',
  spotElevation: 'Spot Elevation',
  spotCoordinate: 'Spot Coordinate',
  spotSlope: 'Spot Slope',
  northArrow: 'North Arrow',
  defineNorth: 'Set north on the plan',
  revisionCloud: 'Revision Cloud',
  grid: 'Grid',
  text: 'Text',
  room: 'Room',
  roomsep: 'Room/area separator',
  detailLine: 'Detail Line',
  filledRegion: 'Filled Region',
  tag: 'Tag',
  perimeter: 'Perimeter',
  terrain: 'Topography',
  terrainEdit: 'Edit terrain',
  terrainLabel: 'Contour label',
  terrainSpot: 'Spot elevation',
  terrainRegion: 'Terrain region',
  lot: 'Property lines',
  column: 'Column',
  beam: 'Beam',
  footing: 'Footing',
  mass: 'Mass',
};

/** Rótulo da ferramenta no idioma pedido (PT de `TOOL_LABEL` é o fallback). */
export function toolLabelLang(id: ToolId, lang: Lang = 'en'): string {
  return lang === 'en' ? (TOOL_LABEL_EN[id] ?? TOOL_LABEL[id]) : TOOL_LABEL[id];
}

