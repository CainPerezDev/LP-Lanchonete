import QRCode from 'qrcode'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { LOJA, type Lanche } from '../config/loja'
import { lancheDe, nomeItem, precoUnitario, QTD_MAX, subtotal, type Item } from '../domain/carrinho'
import { lerReais, reais } from '../domain/dinheiro'
import { diferencas } from '../domain/lanche'
import { erroTroco, linkWhatsApp, mensagemPedido, novoCodigo, totalPedido, valorFrete, type Entrega, type Pagamento } from '../domain/pedido'
import { gerarPix } from '../domain/pix'
import type { Miniaturas } from '../three/Palco'
import { CampoCep, Contador, Janela } from './pecas'
import type { Cep } from './useCep'

interface Props {
  itens: Item[]; fotos: Miniaturas; cep: Cep
  onQtd: (uid: string, n: number) => void; onEditar: (l: Lanche, i: Extract<Item, { tipo: 'lanche' }>) => void
  onFechar: () => void; onConcluir: () => void
}
type Tela = 'itens' | 'dados' | 'pix' | 'enviado'
const TITULO: Record<Tela, string> = { itens: 'Seu pedido', dados: 'Entrega e pagamento', pix: 'Pague com Pix', enviado: 'Falta enviar no WhatsApp' }

export function Pedido({ itens, fotos, cep, onQtd, onEditar, onFechar, onConcluir }: Props) {
  const [tela, setTela] = useState<Tela>('itens')
  const [codigo] = useState(novoCodigo)
  const [nome, setNome] = useState('')
  const [modo, setModo] = useState<'entrega' | 'retirada'>('entrega')
  const [numero, setNumero] = useState('')
  const [complemento, setComplemento] = useState('')
  const [pagamento, setPagamento] = useState<Pagamento>('pix')
  const [troco, setTroco] = useState('')
  const [erro, setErro] = useState('')
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => { titulo.current?.focus(); titulo.current?.closest('.pedido-corpo')?.scrollTo(0, 0) }, [tela])

  useEffect(() => setErro(''), [cep.frete])

  const entrega: Entrega = modo === 'retirada' ? { tipo: 'retirada' } : {
    tipo: 'entrega', cep: cep.cep, frete: cep.frete ?? { tipo: 'combinar' },
    endereco: [`${cep.rua}, ${numero}`, complemento, cep.bairro].filter((x) => x.trim()).join(', '),
  }
  const semValor = modo === 'entrega' && cep.frete?.tipo === 'combinar'
  const pago: Pagamento = semValor && pagamento === 'pix' ? 'dinheiro' : pagamento
  const total = totalPedido(itens, entrega)
  const trocoPara = pago === 'dinheiro' && troco.trim() ? lerReais(troco) : null
  const link = linkWhatsApp(mensagemPedido({ codigo, itens, nome: nome.trim(), entrega, pagamento: pago, trocoPara }))

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const falha = modo === 'entrega' && !cep.frete ? 'Informe o CEP para calcular a entrega.'
      : modo === 'entrega' && cep.frete?.tipo === 'fora' ? 'Esse endereço está fora da área de entrega. Escolha retirar na loja.'
      : pago === 'dinheiro' && troco.trim() && trocoPara === null ? 'Escreva o valor do troco só com números, como 50 ou 50,00.'
      : erroTroco(trocoPara, total)
    setErro(falha ?? '')
    if (falha) return
    if (pago === 'pix') return setTela('pix')
    window.open(link, '_blank', 'noopener'); setTela('enviado')
  }

  return (
    <Janela className="pedido" rotulo="Seu pedido" onFechar={onFechar}>
      <div className="pedido-topo">
        {tela !== 'itens' && <button className="link" onClick={() => setTela(tela === 'dados' ? 'itens' : 'dados')}>Voltar</button>}
        <h2 ref={titulo} tabIndex={-1}>{TITULO[tela]}</h2>
        <button className="fechar" aria-label="Fechar pedido" onClick={onFechar}>×</button>
      </div>
      {!itens.length ? (
        <div className="pedido-corpo vazio"><p>Ainda não tem nada aqui. Escolha um lanche e monte do seu jeito.</p><button className="botao botao-erva botao-grande" onClick={onFechar}>Ver cardápio</button></div>
      ) : tela === 'itens' ? (
        <>
          <ul className="pedido-corpo itens">{itens.map((i) => {
            const l = i.tipo === 'lanche' ? lancheDe(i.produtoId) : undefined
            const d = l && i.tipo === 'lanche' ? diferencas(l, i.quantidades) : null
            return (
              <li key={i.uid}>
                {fotos[i.produtoId] ? <img src={fotos[i.produtoId]} alt="" width={72} height={72} /> : <span />}
                <div>
                  <h3>{nomeItem(i)}</h3>
                  {d?.sem.map((s) => <p key={s}>Sem {s}</p>)}{d?.mais.map((s) => <p key={s}>+ {s}</p>)}
                  {i.tipo === 'lanche' && i.obs && <p>“{i.obs}”</p>}
                  {l && i.tipo === 'lanche' && <button className="link" aria-label={`Editar ${l.nome}`} onClick={() => onEditar(l, i)}>Editar</button>}
                </div>
                <div className="itens-fim"><strong>{reais(precoUnitario(i) * i.qtd)}</strong><Contador nome={nomeItem(i)} valor={i.qtd} max={QTD_MAX} onMudar={(n) => onQtd(i.uid, n)} /></div>
              </li>
            )
          })}</ul>
          <div className="pedido-pe"><Linha nome="Subtotal" valor={reais(subtotal(itens))} forte /><button className="botao botao-ketchup botao-grande" onClick={() => setTela('dados')}>Continuar</button></div>
        </>
      ) : tela === 'dados' ? (
        <form className="pedido-form" onSubmit={enviar}>
          <div className="pedido-corpo">
            <div className="campo"><label htmlFor="nome">Seu nome</label><input id="nome" required maxLength={60} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
            <Opcoes legenda="Como você quer receber?" nome="modo" valor={modo} onMudar={(v) => { setModo(v); setErro('') }}
              opcoes={[['entrega', 'Entregar'], ['retirada', 'Retirar na loja']]} />
            {modo === 'entrega' ? (
              <>
                <CampoCep cep={cep} id="cep-pedido" />
                {!cep.frete && !cep.buscando && <button type="button" className="link" onClick={cep.semCep}>Não sei meu CEP</button>}
                {cep.frete && cep.frete.tipo !== 'fora' && (
                  <div className="endereco">
                    <div className="campo largo"><label htmlFor="rua">Rua</label><input id="rua" required maxLength={90} value={cep.rua} onChange={(e) => cep.setRua(e.target.value)} /></div>
                    <div className="campo"><label htmlFor="num">Número</label><input id="num" required maxLength={10} value={numero} onChange={(e) => setNumero(e.target.value)} /></div>
                    <div className="campo"><label htmlFor="comp">Complemento (opcional)</label><input id="comp" maxLength={60} value={complemento} onChange={(e) => setComplemento(e.target.value)} /></div>
                    <div className="campo largo"><label htmlFor="bairro">Bairro e cidade</label><input id="bairro" required maxLength={80} value={cep.bairro} onChange={(e) => cep.setBairro(e.target.value)} /></div>
                  </div>
                )}
              </>
            ) : <p className="dica">{LOJA.endereco}. {LOJA.horario}.</p>}
            <Opcoes legenda="Como você quer pagar?" nome="pag" valor={pago} onMudar={(v) => { setPagamento(v); setErro('') }}
              opcoes={[['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['cartao', 'Cartão']]} desligada={semValor ? 'pix' : undefined} />
            {semValor && <p className="dica">O Pix precisa do valor exato. Com o frete a combinar, escolha dinheiro ou cartão e acerte com a loja no WhatsApp.</p>}
            {pago === 'dinheiro' && <div className="campo"><label htmlFor="troco">Troco para quanto? (opcional)</label><input id="troco" inputMode="decimal" placeholder="Ex.: 50" value={troco} onChange={(e) => setTroco(e.target.value)} /></div>}
            {pago === 'cartao' && <p className="dica">A maquininha vai {modo === 'entrega' ? 'com o entregador' : 'estar no balcão'}.</p>}
          </div>
          <div className="pedido-pe">
            <Linha nome="Subtotal" valor={reais(subtotal(itens))} />
            {modo === 'entrega' && <Linha nome="Entrega" valor={!cep.frete || cep.frete.tipo === 'fora' ? 'informe o CEP' : semValor ? 'a combinar' : valorFrete(entrega) ? reais(valorFrete(entrega)) : 'grátis'} />}
            <Linha nome="Total" valor={reais(total)} forte />
            {erro && <p className="erro" role="alert">{erro}</p>}
            <button className="botao botao-ketchup botao-grande">{pago === 'pix' ? 'Gerar QR Code do Pix' : 'Enviar pedido no WhatsApp'}</button>
          </div>
        </form>
      ) : tela === 'pix' ? <Pix codigo={codigo} total={total} link={link} onConcluir={onConcluir} /> : (
        <div className="pedido-corpo fim">
          <p>O pedido {codigo} já está escrito na conversa. Toque em enviar por lá para a loja receber.</p>
          <a className="botao botao-erva botao-grande" href={link} target="_blank" rel="noopener">Abrir o WhatsApp de novo</a>
          <button className="link" onClick={onConcluir}>Já enviei, começar outro pedido</button>
        </div>
      )}
    </Janela>
  )
}

function Pix({ codigo, total, link, onConcluir }: { codigo: string; total: number; link: string; onConcluir: () => void }) {
  const texto = useMemo(() => gerarPix({ ...LOJA.pix, centavos: total, txid: codigo }), [total, codigo])
  const [qr, setQr] = useState('')
  const [copia, setCopia] = useState<'' | 'ok' | 'falhou'>('')
  useEffect(() => {
    let vivo = true
    setCopia('')
    QRCode.toDataURL(texto, { width: 560, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0c2219', light: '#ffffff' } }).then((u) => { if (vivo) setQr(u) })
    return () => { vivo = false }
  }, [texto])
  const copiar = () => navigator.clipboard.writeText(texto).then(() => setCopia('ok'), () => setCopia('falhou'))
  return (
    <div className="pedido-corpo fim">
      {LOJA.demonstracao && <p className="demo">Demonstração: a chave é fictícia, então este QR não recebe pagamento.</p>}
      <p className="total-pix">{reais(total)}</p>
      {qr && <img className="qr" src={qr} alt={`QR Code do Pix no valor de ${reais(total)}`} width={280} height={280} />}
      <p>Abra o app do banco e leia o código, ou use o Pix copia e cola.</p>
      <div className="copia"><input readOnly aria-label="Pix copia e cola" value={texto} onFocus={(e) => e.target.select()} /><button className="botao botao-erva" onClick={copiar}>{copia === 'ok' ? 'Copiado' : 'Copiar'}</button></div>
      {copia === 'falhou' && <p className="erro" role="status">Não deu para copiar. Selecione o código e copie.</p>}
      <p>Pagou? Mande o comprovante para a loja começar o preparo.</p>
      <a className="botao botao-ketchup botao-grande" href={link} target="_blank" rel="noopener">Enviar comprovante no WhatsApp</a>
      <button className="link" onClick={onConcluir}>Já enviei, começar outro pedido</button>
    </div>
  )
}

const Linha = ({ nome, valor, forte }: { nome: string; valor: string; forte?: boolean }) => <p className={forte ? 'linha forte' : 'linha'}><span>{nome}</span><span>{valor}</span></p>

function Opcoes<T extends string>({ legenda, nome, valor, opcoes, desligada, onMudar }: { legenda: string; nome: string; valor: T; opcoes: [T, string][]; desligada?: T; onMudar: (v: T) => void }) {
  return (
    <fieldset className="opcoes"><legend>{legenda}</legend>
      <div>{opcoes.map(([v, t]) => <label key={v}><input type="radio" name={nome} checked={valor === v} disabled={desligada === v} onChange={() => onMudar(v)} /><span>{t}</span></label>)}</div>
    </fieldset>
  )
}
