// Project Browser: views and types. Double-click a plan or 3D view to open it, a type to edit it.
import { browserTree } from './property-rows.js';
import { el } from './properties.js';

const open = new Set(['views', 'plans', 'views-3d', 'types']);

/** handlers: {onPlan(levelId), on3d(), onType(typeId), activeId} */
export function renderBrowser(root, model, handlers) {
  const scroll = root.scrollTop;
  root.replaceChildren();
  const draw = (nodes, depth) => {
    for (const n of nodes) {
      const isGroup = n.kind === 'group';
      const row = el('div', {
        class: `tree-row ${isGroup ? 'group' : 'leaf'}${n.id === handlers.activeId ? ' active' : ''}`,
        style: `padding-left:${6 + depth * 14}px`,
        title: isGroup ? '' : n.kind === 'type' ? 'Double-click to edit the type' : 'Double-click to open',
        onclick: () => { if (isGroup) { open.has(n.id) ? open.delete(n.id) : open.add(n.id); renderBrowser(root, model, handlers); } },
        ondblclick: () => {
          if (n.kind === 'plan') handlers.onPlan(n.id);
          else if (n.kind === '3d') handlers.on3d();
          else if (n.kind === 'type') handlers.onType(n.id);
        },
      }, el('span', { class: 'twisty' }, isGroup ? (open.has(n.id) ? '▾' : '▸') : ''), n.label);
      root.append(row);
      if (isGroup && open.has(n.id)) draw(n.children, depth + 1);
    }
  };
  draw(browserTree(model), 0);
  root.scrollTop = scroll;
}
