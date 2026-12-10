import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { importIfc } from '@hestia/io';
import { resolveLevelTs } from '@hestia/engine';
import { ModelScene } from '@hestia/render';
import { PluginIdIssuer, ProjectStore, applyPluginBatch, createEmptyProject } from '@hestia/model';
import { extractElementMeshes } from '../plugins/sceneExport.ts';
import { linkCommands } from './linkIfc.ts';

describe('Link IFC', () => {
  it('turns every element of an IFC house into reference geometry in another project', () => {
    const text = readFileSync(new URL('../../../../tests/ifc/fixtures/predio-simples.ifc', import.meta.url), 'utf8');
    const { project: src } = importIfc(text, undefined, undefined, 'en');
    const kinds = Object.values(src.elements).map((e) => e.kind);
    const scene = new ModelScene({ instanciar: false, moveis: { sincrono: true } });
    scene.update(src, src.levels.map((l) => resolveLevelTs(src, l.id)), { edges: false, shadows: false, dark: false });
    const meshes = extractElementMeshes(scene.scene) as unknown as Map<string, { positions: number[]; indices: number[] }>;
    console.log('elements', kinds.length, [...new Set(kinds)], 'meshes', meshes.size);
    const store = new ProjectStore(createEmptyProject('en'));
    const issuer = new PluginIdIssuer();
    const r = linkCommands(src, meshes, 'predio-simples.ifc', store.project, () => issuer.issue('Link IFC', 'lk'));
    expect(r.made).toBeGreaterThan(5);
    const ok = applyPluginBatch(store, { pluginId: 'Link IFC', label: 'x', commands: r.commands, isIssuedId: (id) => issuer.has('Link IFC', id) });
    expect(ok.ok).toBe(true);
  });
});
