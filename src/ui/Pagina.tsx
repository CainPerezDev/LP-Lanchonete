import { useEffect, useRef, useState } from 'react'
import { EXTRAS, INGREDIENTES, LANCHES, LOJA, type Lanche } from '../config/loja'
import { QTD_MAX, subtotal, type Item } from '../domain/carrinho'
import { reais } from '../domain/dinheiro'
import { montarCamadas } from '../domain/lanche'
import type { Miniaturas, Palco } from '../three/Palco'
import { CampoCep, Contador } from './pecas'
import type { Cep } from './useCep'

const destaque = LANCHES.find((l) => l.destaque) ?? LANCHES[0]
const PAES: Record<string, [string, string]> = {
  paoTopo: ['Pão brioche', 'Assado todo dia, macio por dentro e com gergelim por cima.'],
  paoBase: ['Base tostada', 'Selada na manteiga, para segurar o molho até a última mordida.'],
}
/** De cima para baixo, na ordem em que a câmera desce. */
const CAMADAS = montarCamadas(LANCHES[0].receita).reverse().map(({ chave, tipo }) => {
  const i = INGREDIENTES.find((x) => x.id === tipo)
  const [nome, frase] = i ? [i.nome, i.frase] : PAES[tipo]
  return { chave, nome, frase }
})
const degrau = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

interface Props {
  palco: Palco | null; fotos: Miniaturas; itens: Item[]; cep: Cep
  onMontar: (l: Lanche) => void; onAdicionar: (l: Lanche) => void
  onExtra: (id: string, delta: number) => void; onPedido: () => void
}

export function Pagina({ palco, fotos, itens, cep, onMontar, onAdicionar, onExtra, onPedido }: Props) {
  const camadas = useRef<HTMLElement>(null), cardapio = useRef<HTMLElement>(null), heroi = useRef<HTMLDivElement>(null)
  const [ativa, setAtiva] = useState(-1)

  useEffect(() => {
    if (!palco) return
    let ultima = -1
    palco.aoRolar = () => {
      const vh = innerHeight, r = camadas.current!.getBoundingClientRect()
      const p = -r.top / (r.height - vh), n = CAMADAS.length
      const aberto = degrau(p, -0.06, 0.1) * (1 - degrau(p, 0.9, 1))
      const passo = Math.min(n - 1, Math.max(0, ((p - 0.1) / 0.78) * n - 0.5)), base = Math.floor(passo)
      const indice = n - 1 - (base + degrau(passo - base, 0.2, 0.8))
      const agora = p > 0.05 && p < 0.92 ? Math.round(n - 1 - indice) : -1
      if (agora !== ultima) { ultima = agora; setAtiva(agora) }
      const largo = innerWidth >= 900, L = document.documentElement.clientWidth, topo = 76
      const texto = heroi.current!, legendas = [...camadas.current!.querySelectorAll<HTMLElement>('li')]
      const medir = (el: Element) => { const b = el.getBoundingClientRect(); return { topo: b.top + scrollY, base: b.bottom + scrollY } }
      let inicio, meio, corte = null
      if (largo) {
        const x1 = texto.getBoundingClientRect().right + 16, x2 = legendas[0].offsetLeft + legendas[0].offsetWidth + 16
        inicio = { x: x1, y: topo, l: L - x1 - 12, a: vh - topo - 24 }
        meio = { x: x2, y: topo, l: L - x2 - 12, a: vh - topo - 24 }
      } else {
        const y1 = medir(texto.querySelector('p')!).base + 6, fim = medir(texto.querySelector('button')!).topo - 14
        const legenda = Math.min(...legendas.map((e) => e.offsetTop)) - 12
        // sobe junto com a página até o texto sumir
        inicio = { x: 8, y: y1 - Math.min(scrollY, vh * 0.2), l: L - 16, a: fim - y1 }
        meio = { x: 8, y: topo, l: L - 16, a: legenda - topo }
        if (aberto > 0) corte = Math.round(vh + 200 + (legenda - vh - 200) * aberto)
      }
      // No celular o texto do início passa pela frente do lanche ao subir, então some antes.
      texto.style.opacity = largo ? '' : String(1 - degrau(scrollY, vh * 0.02, vh * 0.16))
      const m = (a: number, b: number) => a + (b - a) * aberto
      return {
        visivel: cardapio.current!.getBoundingClientRect().top > 0, explosao: aberto, indice, foco: aberto, corte,
        area: { x: m(inicio.x, meio.x), y: m(inicio.y, meio.y), l: m(inicio.l, meio.l), a: m(inicio.a, meio.a) },
      }
    }
  }, [palco])

  const nItens = itens.reduce((s, i) => s + i.qtd, 0)
  const foto = (id: string, tam: number) => fotos[id] ? <img src={fotos[id]} alt="" width={tam} height={tam} /> : <span className="sem-foto" />

  return (
    <>
      <header className="topo">
        <a href="#inicio" className="marca">{LOJA.nome}</a>
        <nav aria-label="Principal"><a href="#cardapio">Cardápio</a><a href="#entrega">Entrega</a></nav>
        <button className="botao botao-mostarda" onClick={onPedido}>
          {nItens ? <>Ver pedido <span className="so-largo">{reais(subtotal(itens))}</span> <b className="bolha" aria-label={`${nItens} itens`}>{nItens}</b></> : 'Ver pedido'}
        </button>
      </header>
      <main>
        <section id="inicio" className="heroi">
          <div ref={heroi}>
            <h1>O lanche é seu.<br />Monte camada por camada.</h1>
            <p>Tire a cebola, dobre o bacon e veja o lanche mudar na sua frente. A gente faz na chapa e entrega em {LOJA.cidade}.</p>
            <button className="botao botao-mostarda botao-grande" onClick={() => onMontar(destaque)}>Montar meu lanche</button>
          </div>
        </section>

        <section className={palco ? 'camadas' : 'camadas camadas-lista'} ref={camadas} aria-label="O que vai no Chapa Dourada">
          <ol>{CAMADAS.map((c, i) => (
            <li key={c.chave} data-ativa={i === ativa} data-antes={i < ativa}><h2>{c.nome}</h2><p>{c.frase}</p></li>
          ))}</ol>
        </section>

        <section id="cardapio" className="cardapio" ref={cardapio}>
          <article className="destaque">
            <div className="destaque-foto">{foto(destaque.id, 640)}</div>
            <div>
              <h2>{destaque.nome}</h2>
              <p>{destaque.descricao}</p>
              <p className="preco">{reais(destaque.preco)}</p>
              <div className="acoes">
                <button className="botao botao-erva botao-grande" onClick={() => onMontar(destaque)}>Montar em 3D</button>
                <button className="botao botao-linha botao-grande" onClick={() => onAdicionar(destaque)}>Pedir assim</button>
              </div>
            </div>
          </article>

          <div className="miolo">
            <h2>Lanches</h2>
            <ul className="lanches">{LANCHES.filter((l) => l !== destaque).map((l) => (
              <li key={l.id}>
                {foto(l.id, 300)}
                <h3>{l.nome}</h3>
                <p>{l.descricao}</p>
                <p className="preco">{reais(l.preco)}</p>
                <div className="acoes">
                  <button className="botao botao-erva" aria-label={`Montar ${l.nome} em 3D`} onClick={() => onMontar(l)}>Montar em 3D</button>
                  <button className="botao botao-linha" aria-label={`Pedir ${l.nome} assim`} onClick={() => onAdicionar(l)}>Pedir assim</button>
                </div>
              </li>
            ))}</ul>

            <h2>Para acompanhar</h2>
            <ul className="extras">{EXTRAS.map((e) => (
              <li key={e.id}>
                {foto(e.id, 110)}
                <div><h3>{e.nome}</h3><p>{e.descricao}</p><p className="preco">{reais(e.preco)}</p></div>
                <Contador nome={e.nome} max={QTD_MAX} valor={itens.find((i) => i.tipo === 'extra' && i.produtoId === e.id)?.qtd ?? 0}
                  onMudar={(n) => onExtra(e.id, n - (itens.find((i) => i.tipo === 'extra' && i.produtoId === e.id)?.qtd ?? 0))} />
              </li>
            ))}</ul>
          </div>
        </section>

        <section id="entrega" className="entrega">
          <div className="miolo">
            <div>
              <h2>Quanto fica a entrega?</h2>
              <p>Grátis até {LOJA.frete.gratisAteKm} km. Depois, {reais(LOJA.frete.porKmCentavos)} por km, até {LOJA.frete.maximoKm} km da loja.</p>
              <CampoCep cep={cep} id="cep-pagina" />
              <p className="nota">A distância é estimada. O CEP é consultado em serviços públicos de endereço.</p>
            </div>
            <dl>
              <dt>Onde estamos</dt><dd>{LOJA.endereco}, {LOJA.cidade}-{LOJA.uf}</dd>
              <dt>Quando abrimos</dt><dd>{LOJA.horario}</dd>
              <dt>WhatsApp</dt><dd>{LOJA.whatsappVisivel}</dd>
              <dt>Como pagar</dt><dd>Pix na hora, dinheiro ou cartão na entrega</dd>
            </dl>
          </div>
        </section>
      </main>
      <footer className="rodape">
        <p className="marca">{LOJA.nome}</p>
        {LOJA.demonstracao && <p>Site de demonstração. A loja, o endereço, o telefone, a chave Pix e os preços são fictícios.</p>}
      </footer>
    </>
  )
}
