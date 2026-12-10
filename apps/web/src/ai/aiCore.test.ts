import { describe, expect, it } from 'vitest';
import { PluginIdIssuer, ProjectStore, applyPluginBatch, createEmptyProject, rehearsePluginBatch } from '@hestia/model';
import { convertActions, parseAiReply, projectSummary } from './aiCore.ts';

const PID = 'AI Assistant';

function setup() {
  const store = new ProjectStore(createEmptyProject('en'));
  const issuer = new PluginIdIssuer();
  const levelId = store.project.levels[0]!.id;
  const env = () => ({ project: store.project, levelId, newId: (prefix: string) => issuer.issue(PID, prefix) });
  const opts = (commands: unknown[]) => ({ pluginId: PID, label: 'AI', commands, isIssuedId: (id: string) => issuer.has(PID, id) });
  return { store, env, opts, levelId };
}

describe('AI Assistant: reply parsing', () => {
  it('reads plain JSON, fenced JSON and JSON with words around it', () => {
    expect(parseAiReply('{"reply":"hi","actions":[]}')).toEqual({ reply: 'hi', actions: [] });
    expect(parseAiReply('Sure!\n```json\n{"reply":"ok","actions":[{"type":"wall"}]}\n```').actions).toHaveLength(1);
    expect(parseAiReply('Here: {"reply":"x","actions":[]} done').reply).toBe('x');
    expect(parseAiReply('just words')).toEqual({ reply: 'just words', actions: [] });
  });
});

describe('AI Assistant: actions become valid editor commands', () => {
  it('a room with a door and a window passes the dry run and applies as one step', () => {
    const { store, env, opts } = setup();
    const conv = convertActions([
      { type: 'room', ref: 'r1', x: 0, y: 0, width: 4, depth: 5, name: 'Bedroom' },
      { type: 'door', room: 'r1', side: 'bottom' },
      { type: 'window', room: 'r1', side: 'top', at: 2 },
    ], env());
    expect(conv.skipped).toEqual([]);
    expect(conv.commands).toHaveLength(7);
    const r = rehearsePluginBatch(store, opts(conv.commands));
    expect(r.errors).toEqual([]);
    expect(r).toMatchObject({ ok: true, created: 7 });
    const v = store.version;
    expect(applyPluginBatch(store, opts(conv.commands)).ok).toBe(true);
    expect(Object.values(store.project.elements).filter((e) => e.kind === 'wall')).toHaveLength(4);
    expect(Object.values(store.project.elements).some((e) => e.kind === 'room' && (e as { name: string }).name === 'Bedroom')).toBe(true);
    store.undo();
    expect(store.version).not.toBe(v + 1);
    expect(Object.keys(store.project.elements)).toHaveLength(0);
  });

  it('edits existing walls (height, move) and the summary lists them', () => {
    const { store, env, opts, levelId } = setup();
    const add = convertActions([{ type: 'wall', from: [0, 0], to: [6, 0] }], env());
    expect(applyPluginBatch(store, opts(add.commands)).ok).toBe(true);
    const id = Object.keys(store.project.elements)[0]!;
    expect(projectSummary(store.project, levelId)).toContain(id);
    const edit = convertActions([{ type: 'setHeight', ids: [id], height: 3.2 }, { type: 'move', ids: [id], dx: 1, dy: 0 }], env());
    expect(rehearsePluginBatch(store, opts(edit.commands))).toMatchObject({ ok: true, changed: 1 });
  });

  it('skips impossible or unknown actions instead of failing', () => {
    const { env } = setup();
    const conv = convertActions([
      { type: 'room', x: 0, y: 0, width: 0, depth: 3 },
      { type: 'door', wall: 'nope' },
      { type: 'delete', ids: ['nope'] },
      { type: 'launchRocket' },
      'garbage',
    ], env());
    expect(conv.commands).toEqual([]);
    expect(conv.skipped).toHaveLength(4);
  });
});
