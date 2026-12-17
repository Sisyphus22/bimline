/* eslint-disable max-lines */
// Rótulo do passo de desfazer de cada comando (o texto que o Desfazer/Refazer mostra). Um rótulo por tipo de comando; o `never` do
// fim faz um comando novo sem rótulo não compilar.
import type { Command } from './commands.ts';
import { componentCommandLabel } from './componentCommands.ts';
import type { Lang } from './i18n.ts';
import { furnitureLabel, isFurnitureCommand } from './furniture/commands.ts';
import { isSobreposicaoCommand, sobreposicaoLabel } from './sobreposicaoCommands.ts';

export function labelOf(c: Command, lang: Lang = 'en'): string {
  if (isFurnitureCommand(c)) return furnitureLabel(c, lang);
  if (isSobreposicaoCommand(c)) return sobreposicaoLabel(c, lang);
  switch (c.type) {
    case 'addWall':
      return 'Create wall';
    case 'addCadDrawing':
      return 'Insert CAD';
    case 'updateCadDrawing':
      return 'Edit imported CAD';
    case 'addGeneric':
      return 'Insert imported object';
    case 'updateGeneric':
      return 'Edit imported object';
    case 'addCopyLink':
      return 'Keep linked copies';
    case 'deleteCopyLink':
      return 'Unlink';
    case 'addFloor':
      return 'Create floor';
    case 'upsertFloorType':
      return 'Edit floor type';
    case 'deleteFloorType':
      return 'Delete floor type';
    case 'addSlab':
      return 'Create slab';
    case 'upsertSlabType':
      return 'Edit slab type';
    case 'deleteSlabType':
      return 'Delete slab type';
    case 'addRoof':
      return 'Create roof';
    case 'addCeiling':
      return 'Create ceiling';
    case 'addCeilings':
      return c.ceilings.length === 1 ? 'Create ceiling' : 'Create ceilings by room';
    case 'updateCeiling':
      return 'Change ceiling';
    case 'removeCeiling':
      return 'Delete ceiling';
    case 'upsertCeilingType':
      return 'Edit ceiling type';
    case 'deleteCeilingType':
      return 'Delete ceiling type';
    case 'duplicateCeilingType':
      return 'Duplicate ceiling type';
    case 'addRoom':
      return 'Create room';
    case 'updateRoom':
      return 'Change room';
    case 'removeRoom':
      return 'Delete room';
    case 'upsertRoofType':
      return 'Edit roof type';
    case 'deleteRoofType':
      return 'Delete roof type';
    case 'addStair':
      return 'Create stair';
    case 'upsertStairType':
      return 'Edit stair type';
    case 'deleteStairType':
      return 'Delete stair type';
    case 'addRamp':
      return 'Create ramp';
    case 'upsertRampType':
      return 'Edit ramp type';
    case 'deleteRampType':
      return 'Delete ramp type';
    case 'addOpening':
      return c.opening.kind === 'door' ? 'Insert door' : 'Insert window';
    case 'updateElements':
      return 'Change properties';
    case 'detachOutline':
      return 'Release boundary from walls';
    case 'relinkOutline':
      return 'Re-link boundary to walls';
    case 'detachCeilingRoom':
      return 'Release ceiling from room';
    case 'relinkCeilingRoom':
      return 'Re-link ceiling to room';
    case 'setWallTilt':
      return c.ids.length === 1 ? 'Tilt wall' : 'Tilt walls';
    case 'alignTiltOfChain':
      return 'Follow the chain\'s tilt';
    case 'setOpeningPlane':
      return c.ids.length === 1 ? 'Change opening plane' : 'Change openings plane';
    case 'setWallEnds':
      return 'Adjust wall';
    case 'setJoin':
      return 'Change join';
    case 'transform':
      return c.copy ? 'Copy' : c.transform.kind === 'translate' ? 'Move' : c.transform.kind === 'rotate' ? 'Rotate' : 'Mirror';
    case 'splitWall':
      return 'Split wall';
    case 'deleteElements':
      return 'Delete';
    case 'upsertWallType':
      return 'Edit wall type';
    case 'deleteWallType':
      return 'Delete wall type';
    case 'upsertMullionType':
      return 'Edit mullion type';
    case 'deleteMullionType':
      return 'Delete mullion type';
    case 'upsertCurtainPanelType':
      return 'Edit panel type';
    case 'deleteCurtainPanelType':
      return 'Delete panel type';
    case 'addGridLine':
      return 'Add grid line';
    case 'moveGridLine':
      return 'Move grid line';
    case 'lockGridLine':
      return c.locked ? 'Lock grid line' : 'Unlock grid line';
    case 'removeGridLine':
      return 'Delete grid line';
    case 'removeSegment':
      return 'Remove grid segment';
    case 'restoreSegment':
      return 'Restore grid segment';
    case 'setLineMullion':
      return 'Change line mullion';
    case 'clearLineOverride':
      return 'Reset line to default';
    case 'setCellPanel':
      return 'Change cell panel';
    case 'clearCellOverride':
      return 'Reset cell to default';
    case 'normalizarSobrescritas':
      return 'Normalise curtain overrides';
    case 'setCellOpening':
      return 'Put opening in the cell';
    case 'updateCellOpening':
      return 'Edit cell opening';
    case 'removeCellOpening':
      return 'Remove cell opening';
    case 'setCurtainHost':
      return 'Embed curtain wall in the wall';
    case 'clearCurtainHost':
      return 'Remove curtain wall from host wall';
    case 'upsertMaterial':
      return 'Edit material';
    case 'upsertOpeningType':
      return 'Edit opening type';
    case 'deleteOpeningType': // SUPLEMENTOS:
      return 'Delete opening type';
    case 'deleteMaterial': // SUPLEMENTOS:
      return 'Delete material';
    case 'upsertLevel':
      return 'Edit level';
    case 'deleteLevel':
      return 'Delete level';
    case 'setLevelViewRange':
      return 'Change view range';
    case 'setProjectGraphics':
      return 'Change project graphics';
    case 'upsertLineStyle':
      return 'Edit line style';
    case 'removeLineStyle':
      return 'Delete line style';
    case 'savePenSet':
      return 'Save pen set';
    case 'deletePenSet':
      return 'Delete pen set';
    case 'setLevelGraphics':
      return 'Change view graphics';
    case 'resetLevelGraphics':
      return 'Restore view graphics';
    case 'setLevelDiscipline':
      return 'Change plan discipline';
    case 'setView3D':
      return 'Change the 3D view';
    case 'resetView3D':
      return 'Restore the 3D view';
    case 'setRender':
      return 'Change render settings';
    case 'resetRender':
      return 'Restore render settings';
    case 'setView3dDiscipline':
      return 'Change 3D discipline';
    case 'setViewHidden':
      return 'Hide in view';
    case 'setSectionAnnotations':
      return 'Annotate in section';
    case 'setSectionLevelExtent':
      return 'Create/edit level';
    case 'setSectionLevelHead':
      return 'Move level head';
    case 'setSectionGraphics':
      return 'Change section graphics';
    case 'resetSectionGraphics':
      return 'Restore section graphics';
    case 'setProjectName':
      return 'Rename project';
    case 'setDefaults':
      return 'Project defaults';
    case 'setSettings':
      return 'Project settings';
    case 'setDimensionStyle':
      return 'Dimension style';
    case 'upsertDimensionFamily':
      return 'Dimension type';
    case 'removeDimensionFamily':
      return 'Delete dimension type';
    case 'setDefaultDimensionFamily':
      return 'Default dimension type';
    case 'upsertTagFamily':
      return 'Tag family';
    case 'removeTagFamily':
      return 'Delete tag family';
    case 'setDefaultTagFamily':
      return 'Default tag family';
    case 'setMarks':
      return 'Number marks';
    case 'setDxfLayerStyle':
      return 'Edit DXF layer';
    case 'resetDxfLayers':
      return 'Restore DXF layers';
    case 'toggleOpeningFavorite':
      return 'Favourite opening type';
    case 'addView':
      return 'Create view';
    case 'updateView':
      return 'Change view';
    case 'deleteView':
      return 'Delete view';
    case 'batch':
      return 'Several changes';
    case 'setOpeningHost':
      return 'Change host wall';
    case 'setElementLevel':
      return 'Change level';
    case 'addDimension':
      return 'Create dimension';
    case 'updateDimension':
      return 'Edit dimension';
    case 'removeDimension':
      return 'Delete dimension';
    case 'addRoomSeparator':
      return 'Create separation line';
    case 'removeRoomSeparator':
      return 'Delete separation line';
    case 'updateRoomSeparator':
      return 'Edit separation line';
    case 'addDetailLine':
      return 'Create detail line';
    case 'updateDetailLine':
      return 'Edit detail line';
    case 'removeDetailLine':
      return 'Delete detail line';
    case 'addDetailRegion':
      return 'Create detail region';
    case 'updateDetailRegion':
      return 'Edit detail region';
    case 'removeDetailRegion':
      return 'Delete detail region';
    case 'addTag':
      return 'Create tag';
    case 'updateTag':
      return 'Edit tag';
    case 'removeTag':
      return 'Delete tag';
    case 'addSpot':
      return c.item.kind === 'slope' ? 'Insert spot slope' : 'Insert spot elevation/coordinate';
    case 'updateSpot':
      return 'Edit spot elevation/coordinate';
    case 'removeSpot':
      return 'Delete spot elevation/coordinate';
    case 'addRevisionCloud':
      return 'Create revision cloud';
    case 'updateRevisionCloud':
      return 'Edit revision cloud';
    case 'removeRevisionCloud':
      return 'Delete revision cloud';
    case 'addSymbol':
      return 'Insert symbol';
    case 'updateSymbol':
      return 'Edit symbol';
    case 'removeSymbol':
      return 'Delete symbol';
    case 'addText':
      return 'Create text';
    case 'updateText':
      return 'Edit text';
    case 'removeText':
      return 'Delete text';
    case 'addSheet':
      return 'Create sheet';
    case 'updateSheet':
      return 'Edit sheet';
    case 'removeSheet':
      return 'Delete sheet';
    case 'addViewport':
      return 'Add view to sheet';
    case 'updateViewport':
      return 'Move sheet view';
    case 'removeViewport':
      return 'Delete sheet view';
    case 'setSheetOrder':
      return 'Reorder sheets';
    case 'ensurePluginProjectUid':
      return 'Identify project for plugins';
    case 'setPluginViewOverride':
      return 'Display material override';
    case 'clearPluginViewOverride':
      return 'Remove display override';
    case 'setPluginData': // SUPLEMENTOS:
      return 'Save plugin data';
    case 'deletePluginData': // SUPLEMENTOS:
      return 'Remove plugin data';
    case 'addView3DPoint':
      return 'Save 3D viewpoint';
    case 'updateView3DPoint':
      return 'Edit 3D viewpoint';
    case 'removeView3DPoint':
      return 'Delete 3D viewpoint';
    case 'setView3DPointOrder':
      return 'Reorder 3D viewpoints';
    case 'addGrid':
      return 'Create grid';
    case 'updateGrid':
      return 'Edit grid';
    case 'removeGrid':
      return 'Delete grid';
    case 'addGridType':
      return 'Create grid type';
    case 'updateGridType':
      return 'Edit grid type';
    case 'removeGridType':
      return 'Delete grid type';
    case 'addAreaPlan':
      return 'Create area plan';
    case 'updateAreaPlan':
      return 'Change area plan';
    case 'removeAreaPlan':
      return 'Delete area plan';
    case 'addPlanView':
      return 'Create plan';
    case 'updatePlanView':
      return Object.keys(c.patch).every((k) => k === 'name') ? 'Rename plan' : 'Change plan';
    case 'duplicatePlanView':
      return 'Duplicate plan';
    case 'removePlanView':
      return 'Delete plan';
    case 'addView3d':
      return 'Create 3D view';
    case 'duplicateView3d':
      return 'Duplicate 3D view';
    case 'updateView3d':
      return Object.keys(c.patch).every((k) => k === 'name') ? 'Rename 3D view' : 'Change 3D view';
    case 'removeView3d':
      return 'Delete 3D view';
    case 'setPlanGraphics':
      return 'Change plan graphics';
    case 'resetPlanGraphics':
      return 'Restore plan graphics';
    case 'setDisciplineProfile':
      return 'Change discipline profile';
    case 'setCategoryDiscipline':
      return 'Remap category discipline';
    case 'addProjectDiscipline':
      return 'Create discipline';
    case 'updateProjectDiscipline':
      return 'Edit discipline';
    case 'removeProjectDiscipline':
      return 'Delete discipline';
    case 'addRoomTag':
      return 'Create room tag';
    case 'updateRoomTag':
      return 'Change room tag';
    case 'removeRoomTag':
      return 'Delete room tag';
    case 'setRoomReference':
      return 'Move room reference';
    case 'setRoomLabel':
      return 'Move room label';
    case 'upsertRoomCategory':
      return 'Edit room category';
    case 'removeRoomCategory':
      return 'Delete room category';
    case 'addGuardaCorpo':
      return 'Add railing';
    case 'updateGuardaCorpo':
      return 'Edit railing';
    case 'deleteGuardaCorpo':
      return 'Delete railing';
    case 'upsertTipoGuardaCorpo':
      return 'Edit railing type';
    case 'deleteTipoGuardaCorpo':
      return 'Delete railing type';
    case 'upsertPerfilNorma':
      return 'Edit code profile';
    case 'deletePerfilNorma':
      return 'Delete code profile';
    case 'setNormaGuardaCorpo':
      return 'Choose project code';
    case 'addTerrain':
      return 'Add terrain';
    case 'updateTerrain':
      return 'Edit terrain';
    case 'upsertTerrainType':
      return 'Edit terrain type';
    case 'removeTerrainType':
      return 'Delete terrain type';
    case 'editTerrainFontes':
      return 'Edit terrain points and contours';
    case 'addTerrainRegion':
      return 'Add terrain region';
    case 'updateTerrainRegion':
      return 'Edit terrain region';
    case 'setTerrainRegionContorno':
      return 'Edit terrain region boundary';
    case 'addLot':
      return 'Add lot';
    case 'updateLot':
      return 'Edit lot';
    case 'setLotContorno':
      return 'Edit lot boundary';
    case 'setLocalizacao':
      return 'Set project location';
    case 'addMass':
      return 'Add mass';
    case 'updateMass':
      return 'Edit mass';
    case 'setMassSecoes':
      return 'Edit mass sections';
    case 'setMassArranjo':
      return 'Edit mass arrangement';
    case 'upsertColorScheme':
      return 'Edit colour scheme';
    case 'removeColorScheme':
      return 'Delete colour scheme';
    case 'addColumn':
      return 'Create column';
    case 'upsertColumnType':
      return 'Edit column type';
    case 'deleteColumnType':
      return 'Delete column type';
    case 'addBeam':
      return 'Create beam';
    case 'upsertBeamType':
      return 'Edit beam type';
    case 'deleteBeamType':
      return 'Delete beam type';
    case 'addFooting':
      return 'Create footing';
    case 'upsertFootingType':
      return 'Edit footing type';
    case 'deleteFootingType':
      return 'Delete footing type';
    case 'upsertTextFamily':
      return 'Edit text type';
    case 'removeTextFamily':
      return 'Delete text type';
    case 'setDefaultTextFamily':
      return 'Set default text type';
    case 'upsertSpotFamily':
      return 'Edit spot dimension type';
    case 'removeSpotFamily':
      return 'Delete spot dimension type';
    case 'setDefaultSpotFamily':
      return 'Set default spot dimension type';
    case 'upsertTerrainTextFamily':
      return 'Edit terrain text type';
    case 'removeTerrainTextFamily':
      return 'Delete terrain text type';
    case 'upsertLotFamily':
      return 'Edit lot type';
    case 'removeLotFamily':
      return 'Delete lot type';
    case 'upsertRevisionCloudFamily':
      return 'Edit revision cloud type';
    case 'removeRevisionCloudFamily':
      return 'Delete revision cloud type';
    case 'setDefaultRevisionCloudFamily':
      return 'Set default cloud type';
    case 'upsertNorthArrowFamily':
      return 'Edit north arrow type';
    case 'removeNorthArrowFamily':
      return 'Delete north arrow type';
    case 'setDefaultNorthArrowFamily':
      return 'Set default north arrow type';
    case 'addComponent':
    case 'updateComponent':
    case 'upsertFamily':
    case 'deleteFamily':
    case 'upsertComponentGroup':
    case 'deleteComponentGroup':
    case 'moveComponentGroup':
    case 'rotateComponentGroup':
      return componentCommandLabel(c);
    case 'setFacePaint':
      return 'Paint face';
    case 'removeFacePaint':
      return 'Remove face paint';
    default: {
      const _nunca: never = c;
      return _nunca;
    }
  }
}
