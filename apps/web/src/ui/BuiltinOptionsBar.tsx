import { useState, type ReactElement } from 'react';
import { BUILTINS, FIELD_LABEL, FIELD_UNIT, type FieldKey } from '../builtin/catalog.ts';
import { useBuiltin, valuesOf } from '../builtin/runtime.ts';

/** One number box that commits on blur or Enter (so typing "1" on the way to "120" doesn't redraw with 1). */
function Num({ id, k, label, unit }: { id: string; k: FieldKey; label: string; unit: string }): ReactElement {
  const current = useBuiltin((s) => ({ ...BUILTINS[id]!.defaults, ...s.values[id] })[k]);
  const [text, setText] = useState<string | null>(null);
  const commit = (): void => {
    if (text === null) return;
    const v = Number(text.replace(',', '.'));
    if (Number.isFinite(v)) useBuiltin.getState().setValue(id, k, v);
    setText(null);
  };
  return (
    <label>
      {label}
      <input
        className="input"
        style={{ width: 70 }}
        data-testid={`builtin-${k}`}
        value={text ?? String(current)}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); } e.stopPropagation(); }}
      />
      {unit && <span style={{ color: 'var(--fg-soft)' }}>{unit}</span>}
    </label>
  );
}

/** Options bar of a built-in model tool (duct, pipe, truss, rebar...): its sizes, remembered between uses. */
export function BuiltinOptionsBar(): ReactElement | null {
  const id = useBuiltin((s) => s.active);
  const def = id ? BUILTINS[id] : undefined;
  if (!id || !def) return null;
  valuesOf(id);
  return (
    <div className="optbar" role="group" aria-label={`${def.label} options`}>
      <span className="tool-name">{def.label}</span>
      {def.fields.map((k) => <Num key={`${id}-${k}`} id={id} k={k} label={def.labels?.[k] ?? FIELD_LABEL[k]} unit={k === 'h' && def.mode === 'shaft' ? 'mm' : FIELD_UNIT[k]} />)}
      <span style={{ color: 'var(--fg-soft)' }}>{def.hint}</span>
    </div>
  );
}
