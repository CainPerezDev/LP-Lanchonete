import { useEffect, useRef, useState, type RefObject } from 'react'
import { INGREDIENTES, type IngredienteId, type Lanche, type Quantidades } from '../config/loja'
import { QTD_MAX, type Item } from '../domain/carrinho'
import { reais } from '../domain/dinheiro'
import { montarCamadas, precoLanche } from '../domain/lanche'
import type { Miniaturas, Palco } from '../three/Palco'
import { Contador, Janela } from './pecas'

interface Props {
  palco: Palco | null; casa: RefObject<HTMLDivElement | null>; fotos: Miniaturas; lanche: Lanche
  item?: Extract<Item, { tipo: 'lanche' }>
  onFechar: () => void; onGuardar: (q: Quantidades, qtd: number, obs: string) => void
}

export function Montador({ palco, casa, fotos, lanche, item, onFechar, onGuardar }: Props) {
  const [q, setQ] = useState<Quantidades>({ ...(item?.quantidades ?? lanche.receita) })
  const [qtd, setQtd] = useState(item?.qtd ?? 1)
  const [obs, setObs] = useState(item?.obs ?? '')
  const area = useRef<HTMLDivElement>(null), ponto = useRef<{ x: number; y: number } | null>(null), atual = useRef(q)

  useEffect(() => {
    if (!palco) return
    palco.montarEm(area.current!); palco.entrarNoMontador(atual.current)
    return () => { palco.sairDoMontador(); if (casa.current) palco.montarEm(casa.current) }
  }, [palco, casa])

  // Lê sempre a montagem mais recente: toques rápidos não podem se perder.
  const trocar = (novo: Quantidades) => { atual.current = novo; setQ(novo); palco?.mudarLanche(novo) }
  const mudar = (id: IngredienteId, n: number) => trocar({ ...atual.current, [id]: n })
  const vazio = INGREDIENTES.every((i) => !q[i.id])
  const mudou = INGREDIENTES.some((i) => (q[i.id] ?? 0) !== (lanche.receita[i.id] ?? 0))
  const soltar = () => { ponto.current = null; palco?.soltar() }

  return (
    <Janela className="montador" rotulo={`Montar ${lanche.nome}`} onFechar={onFechar}>
      <div className="montador-palco" ref={area}
        onPointerDown={(e) => { ponto.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { const p = ponto.current; if (!p) return; palco?.arrastar(e.clientX - p.x, e.clientY - p.y); ponto.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={soltar} onPointerCancel={soltar}>
        {!palco && <div className="pilha" aria-hidden="true">{montarCamadas(q).reverse().map((c) => <i key={c.chave} data-tipo={c.tipo} />)}</div>}
        {palco && <p className="dica-giro">Arraste para girar</p>}
      </div>
      <button className="fechar" aria-label="Fechar sem salvar" onClick={onFechar}>×</button>
      <div className="montador-painel">
        <div className="montador-rolagem">
          <h2>{lanche.nome}</h2>
          <p>Tire ou ponha o que quiser. Só o que você acrescenta muda o preço.</p>
          <ul>{INGREDIENTES.map((i) => {
            const n = q[i.id] ?? 0, extra = n >= (lanche.receita[i.id] ?? 0)
            return (
              <li key={i.id} data-fora={!n}>
                {fotos[`ingrediente:${i.id}`] ? <img src={fotos[`ingrediente:${i.id}`]} alt="" width={56} height={56} /> : <span />}
                <div><h3>{i.nome}</h3><p>{extra ? `+ ${reais(i.preco)}` : 'Já incluso'}</p></div>
                <Contador nome={i.nome} valor={n} max={i.max} onMudar={(v) => mudar(i.id, v)} />
              </li>
            )
          })}</ul>
          {mudou && <button className="link" onClick={() => trocar({ ...lanche.receita })}>Voltar à receita original</button>}
          <div className="campo">
            <label htmlFor="obs">Observação para a cozinha</label>
            <input id="obs" maxLength={140} placeholder="Ex.: carne bem passada" value={obs} onChange={(e) => setObs(e.target.value)} />
          </div>
        </div>
        <div className="montador-pe">
          {vazio && <p className="erro" role="status">Deixe pelo menos um ingrediente no pão.</p>}
          <Contador nome={lanche.nome} min={1} max={QTD_MAX} valor={qtd} onMudar={setQtd} />
          <button className="botao botao-ketchup botao-grande" disabled={vazio} onClick={() => onGuardar(q, qtd, obs.trim())}>
            {item ? 'Salvar' : 'Adicionar'} <span>{reais(precoLanche(lanche, q) * qtd)}</span>
          </button>
        </div>
      </div>
    </Janela>
  )
}
