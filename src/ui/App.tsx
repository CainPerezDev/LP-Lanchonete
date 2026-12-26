import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lanche, Quantidades } from '../config/loja'
import { lerCarrinho, QTD_MAX, type Item } from '../domain/carrinho'
import type { Miniaturas, Palco } from '../three/Palco'
import { Montador } from './Montador'
import { Pagina } from './Pagina'
import { Pedido } from './Pedido'
import { retratarSite } from './retratar'
import { useCep } from './useCep'

const CHAVE = 'chapa-dourada:pedido:v1'
const ler = () => { try { return lerCarrinho(localStorage.getItem(CHAVE)) } catch { return [] } }
const uid = () => Math.random().toString(36).slice(2)

export function App({ palco }: { palco: Palco | null }) {
  const lugar = useRef<HTMLDivElement>(null)
  const [fase, setFase] = useState<'carregando' | 'abrindo' | 'pagina'>(palco ? 'carregando' : 'pagina')
  const [progresso, setProgresso] = useState(0)
  const [fotos, setFotos] = useState<Miniaturas>({})
  const [itens, setItens] = useState<Item[]>(ler)
  const [montando, setMontando] = useState<{ lanche: Lanche; item?: Extract<Item, { tipo: 'lanche' }> } | null>(null)
  const [pedidoAberto, setPedidoAberto] = useState(false)
  const [aviso, setAviso] = useState('')
  const entrou = useRef(!palco)
  const cep = useCep()

  const entrar = useCallback((queda: boolean) => {
    if (entrou.current) return
    entrou.current = true
    scrollTo(0, 0); palco?.entrarNaPagina(queda); setFase('pagina')
  }, [palco])

  useEffect(() => {
    if (!palco) return
    palco.montarEm(lugar.current!)
    palco.gerarMiniaturas(setProgresso).then(async (f) => {
      setFotos(f)
      if (entrou.current) return
      if (palco.calmo) return entrar(false)
      
      const retrato = palco.prepararAbertura(retratarSite)
      setFase('abrindo')
      // Aparelho lento ou aba em segundo plano: a página abre mesmo se a animação não terminar.
      const terminou = await Promise.race([palco.abrirCardapio().then(() => true), new Promise<boolean>((ok) => setTimeout(() => ok(false), 5600))])
      if (entrou.current) return
      if (terminou) {
        // O retrato é idêntico ao último quadro do cardápio e se dissolve na página viva.
        retrato.className = 'retrato'; retrato.setAttribute('aria-hidden', 'true'); document.body.append(retrato)
        setTimeout(() => retrato.classList.add('some'), 60); setTimeout(() => retrato.remove(), 700)
      }
      entrar(!terminou)
    }).catch((e) => { console.error(e); entrar(false) })
  }, [palco, entrar])

  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(itens)) } catch { /* navegação privada */ } }, [itens])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 2600); return () => clearTimeout(t) }, [aviso])
  useEffect(() => {
    if (fase === 'pagina') return
    // Segura a rolagem sem esconder a barra: se ela sumisse, a página mudaria de largura no fim da abertura.
    const segura = (e: Event) => e.preventDefault()
    addEventListener('wheel', segura, { passive: false }); addEventListener('touchmove', segura, { passive: false })
    return () => { removeEventListener('wheel', segura); removeEventListener('touchmove', segura) }
  }, [fase])

  const mudarQtd = (id: string, qtd: number) =>
    setItens((l) => qtd < 1 ? l.filter((i) => i.uid !== id) : l.map((i) => i.uid === id ? { ...i, qtd: Math.min(QTD_MAX, qtd) } : i))
  const somarExtra = (produtoId: string, delta: number) => setItens((l) => {
    const atual = l.find((i) => i.tipo === 'extra' && i.produtoId === produtoId)
    if (!atual) return delta > 0 ? [...l, { uid: uid(), tipo: 'extra', produtoId, qtd: 1 }] : l
    const qtd = Math.min(QTD_MAX, atual.qtd + delta)
    return qtd < 1 ? l.filter((i) => i !== atual) : l.map((i) => (i === atual ? { ...i, qtd } : i))
  })
  const guardarLanche = (lanche: Lanche, quantidades: Quantidades, qtd: number, obs: string, id?: string) => {
    const novo: Item = { uid: id ?? uid(), tipo: 'lanche', produtoId: lanche.id, quantidades, qtd, obs }
    setItens((l) => (id ? l.map((i) => (i.uid === id ? novo : i)) : [...l, novo]))
    setAviso(id ? `${lanche.nome} atualizado` : `${lanche.nome} no pedido`)
  }
  const fecharMontador = () => { if (montando?.item) setPedidoAberto(true); setMontando(null) }

  return (
    <>
      <div ref={lugar} className={`palco palco-${fase}`} aria-hidden="true" />
      {fase !== 'pagina' && (
        <div className="abertura">
          <p role="status">{fase === 'carregando' ? `Esquentando a chapa: ${Math.round(progresso * 100)}%` : ''}</p>
          <button className="botao botao-papel" onClick={() => entrar(true)}>Pular abertura</button>
        </div>
      )}
      <div inert={fase !== 'pagina'}>
        <Pagina palco={palco} fotos={fotos} itens={itens} cep={cep}
          onMontar={(lanche) => setMontando({ lanche })} onExtra={somarExtra} onPedido={() => setPedidoAberto(true)}
          onAdicionar={(l) => guardarLanche(l, { ...l.receita }, 1, '')} />
      </div>
      {montando && (
        <Montador key={montando.item?.uid ?? montando.lanche.id} palco={palco} casa={lugar} fotos={fotos} lanche={montando.lanche} item={montando.item}
          onFechar={fecharMontador}
          onGuardar={(q, n, obs) => { guardarLanche(montando.lanche, q, n, obs, montando.item?.uid); fecharMontador() }} />
      )}
      {pedidoAberto && (
        <Pedido itens={itens} fotos={fotos} cep={cep} onQtd={mudarQtd} onFechar={() => setPedidoAberto(false)}
          onEditar={(lanche, item) => { setPedidoAberto(false); setMontando({ lanche, item }) }}
          onConcluir={() => { setItens([]); setPedidoAberto(false) }} />
      )}
      <div className="aviso" role="status" data-visivel={!!aviso}>{aviso}</div>
    </>
  )
}
