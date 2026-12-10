import { arranjoLinear, type Eixo, type Peca } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { Lista, LinhaCampo } from '../kit/index.ts';
import { executarPeca } from './familiaPecaAviso.ts';
import { FamiliaPecaContorno } from './FamiliaPecaContorno.tsx';
import { FamiliaPecaVazio } from './FamiliaPecaVazio.tsx';
import { PopoverPeca } from './FamiliaPecaPopover.tsx';

/**
 * Grupo "Ações" da peça: arranjo linear (n cópias com passo) sobre um eixo, via `arranjoLinear` do modelo. Como esta é a
 * única peça do painel de propriedades coberta pela ficha, também monta aqui os grupos novos "Sólido" (vazio) e
 * "Contorno poligonal" — `FamiliaPaineis.tsx` não estava na lista de arquivos permitidos.
 */

export function FamiliaPecaArranjo({ peca }: { peca: Peca }): ReactElement {
  const [ancora, setAncora] = useState<DOMRect | null>(null);
  return (
    <>
      <div className="fam-grp"><div className="fam-gh">Solid</div><FamiliaPecaVazio peca={peca} /></div>
      <div className="fam-grp"><div className="fam-gh">Polygon outline</div><FamiliaPecaContorno peca={peca} /></div>
      <div className="fam-row acao">
        <span className="fam-acao-rotulo">Repetition</span>
        <button type="button" className="fam-bt" onClick={(e) => setAncora(e.currentTarget.getBoundingClientRect())}>Linear array…</button>
      </div>
      {ancora !== null && (
        <PopoverPeca ancora={ancora} titulo="Linear array" onFechar={() => setAncora(null)}>
          <FormularioArranjo peca={peca} onFechar={() => setAncora(null)} />
        </PopoverPeca>
      )}
    </>
  );
}

function FormularioArranjo({ peca, onFechar }: { peca: Peca; onFechar: () => void }): ReactElement {
  const [eixo, setEixo] = useState<Eixo>(peca.eixo);
  const [n, setN] = useState('2');
  const [passo, setPasso] = useState('100');
  const [erro, setErro] = useState<string | null>(null);

  const aplicar = (): void => {
    const motivo = executarPeca('Linear array', (f) => arranjoLinear(f, peca.id, eixo, n.trim(), passo.trim()));
    if (motivo !== null) {
      setErro(motivo);
      return;
    }
    onFechar();
  };

  return (
    <>
      <LinhaCampo rotulo="Axis">
        {(id) => (
          <Lista id={id} value={eixo} opcoes={[{ valor: 'x', rotulo: 'X' }, { valor: 'y', rotulo: 'Y' }, { valor: 'z', rotulo: 'Z' }]} onChange={(v) => setEixo(v as Eixo)} />
        )}
      </LinhaCampo>
      <div className="fam-row"><label htmlFor="ar-n">N (formula)</label>
        <input id="ar-n" className="fam-f mono" value={n} onChange={(e) => setN(e.target.value)} />
      </div>
      <div className="fam-row"><label htmlFor="ar-passo">Step</label>
        <input id="ar-passo" className="fam-f mono" value={passo} onChange={(e) => setPasso(e.target.value)} />
      </div>
      <div className="fam-hint">The origin on the axis becomes (current origin) + (i − 1) × (step); the part must not already repeat.</div>
      {erro !== null && <div className="fam-msg erro" role="alert">{erro}</div>}
      <div className="fam-pop-acoes">
        <button type="button" className="fam-bt" onClick={onFechar}>Cancelar</button>
        <button type="button" className="fam-bt pri" onClick={aplicar}>Apply</button>
      </div>
    </>
  );
}
