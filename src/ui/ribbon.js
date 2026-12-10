// The ribbon: a row of tabs (File is the blue one) over groups of large buttons.
// RibbonTab = {id, label, groups: [{label, buttons: [{id, label, icon, key?}]}]}

export function createRibbon(root, tabs, onCommand) {
  root.innerHTML = '';
  const tabRow = el('div', 'ribbon-tabs');
  const body = el('div', 'ribbon-body');
  root.append(tabRow, body);

  const fileBtn = el('button', 'ribbon-tab file', 'File');
  fileBtn.addEventListener('click', () => onCommand('file-menu'));
  tabRow.append(fileBtn);

  let current = null;
  const tabButtons = new Map();
  for (const tab of tabs) {
    const b = el('button', 'ribbon-tab', tab.label);
    b.addEventListener('click', () => show(tab.id));
    tabRow.append(b);
    tabButtons.set(tab.id, b);
  }

  const commandButtons = new Map();
  function show(id) {
    current = tabs.find((t) => t.id === id) ?? tabs[0];
    for (const [tid, b] of tabButtons) b.classList.toggle('active', tid === current.id);
    body.innerHTML = '';
    for (const g of current.groups) {
      const group = el('div', 'ribbon-group');
      const buttons = el('div', 'buttons');
      for (const btn of g.buttons) {
        const b = el('button', 'ribbon-btn');
        b.title = btn.key ? `${btn.label} (${btn.key})` : btn.label;
        b.dataset.command = btn.id;
        const icon = el('span', 'icon');
        icon.innerHTML = btn.icon ?? '';
        b.append(icon, el('span', '', btn.label));
        if (btn.key) b.append(el('span', 'key', btn.key));
        b.addEventListener('click', () => onCommand(btn.id));
        buttons.append(b);
        commandButtons.set(btn.id, b);
      }
      group.append(buttons, el('div', 'label', g.label));
      body.append(group);
    }
    setActive(activeId);
  }

  let activeId = null;
  function setActive(id) {
    activeId = id;
    for (const b of body.querySelectorAll('.ribbon-btn')) b.classList.toggle('active', b.dataset.command === id);
  }

  show(tabs[0]?.id);
  return { show, setActive };
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
