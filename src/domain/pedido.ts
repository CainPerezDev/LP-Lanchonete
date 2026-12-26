import { LOJA } from '../config/loja'
import { lancheDe, nomeItem, precoUnitario, subtotal, type Item } from './carrinho'
import { reais } from './dinheiro'
import type { Frete } from './frete'
import { diferencas } from './lanche'

export type Pagamento = 'pix' | 'dinheiro' | 'cartao'
export type Entrega = { tipo: 'retirada' } | { tipo: 'entrega'; endereco: string; cep: string; frete: Frete }
export interface Pedido { codigo: string; itens: Item[]; nome: string; entrega: Entrega; pagamento: Pagamento; trocoPara: number | null }

export const valorFrete = (e: Entrega) => (e.tipo === 'entrega' && e.frete.tipo === 'entrega' ? e.frete.centavos : 0)
export const totalPedido = (itens: Item[], e: Entrega) => subtotal(itens) + valorFrete(e)
export const erroTroco = (troco: number | null, total: number) =>
  troco !== null && troco < total ? `O valor precisa cobrir o total de ${reais(total)}.` : null
export const novoCodigo = () => 'CD' + String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0')

export function mensagemPedido(p: Pedido) {
  const total = totalPedido(p.itens, p.entrega)
  const combinar = p.entrega.tipo === 'entrega' && p.entrega.frete.tipo === 'combinar'
  const linhas = [`*Pedido ${p.codigo}* | ${LOJA.nome}`, `Cliente: ${p.nome}`, '']
  for (const i of p.itens) {
    linhas.push(`*${i.qtd}x ${nomeItem(i)}*: ${reais(precoUnitario(i) * i.qtd)}`)
    const l = i.tipo === 'lanche' && lancheDe(i.produtoId)
    if (i.tipo === 'lanche' && l) {
      const d = diferencas(l, i.quantidades)
      d.sem.forEach((s) => linhas.push(`   sem ${s}`))
      d.mais.forEach((s) => linhas.push(`   + ${s}`))
      if (i.obs) linhas.push(`   Obs.: ${i.obs}`)
    }
  }
  linhas.push('', `Subtotal: ${reais(subtotal(p.itens))}`)
  if (p.entrega.tipo === 'retirada') linhas.push('Retirada no local')
  else {
    linhas.push(`Entrega: ${combinar ? 'a combinar' : valorFrete(p.entrega) ? reais(valorFrete(p.entrega)) : 'grátis'}`)
    linhas.push(`Endereço: ${p.entrega.endereco}${p.entrega.cep ? ` (CEP ${p.entrega.cep})` : ''}`)
  }
  linhas.push(`*Total: ${reais(total)}${combinar ? ' + entrega' : ''}*`, '')
  if (p.pagamento === 'pix') linhas.push('Pagamento: Pix. Vou enviar o comprovante aqui.')
  if (p.pagamento === 'cartao') linhas.push(`Pagamento: cartão na ${p.entrega.tipo}`)
  if (p.pagamento === 'dinheiro') linhas.push(`Pagamento: dinheiro, ${p.trocoPara ? `troco para ${reais(p.trocoPara)}` : 'sem troco'}`)
  return linhas.join('\n')
}

export const linkWhatsApp = (texto: string) => `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}`
