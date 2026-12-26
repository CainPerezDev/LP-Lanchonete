import { EXTRAS, INGREDIENTES, LANCHES, type Quantidades } from '../config/loja'
import { precoLanche } from './lanche'

export type Item =
  | { uid: string; tipo: 'lanche'; produtoId: string; quantidades: Quantidades; qtd: number; obs: string }
  | { uid: string; tipo: 'extra'; produtoId: string; qtd: number }

export const QTD_MAX = 20
export const lancheDe = (id: string) => LANCHES.find((l) => l.id === id)
export const extraDe = (id: string) => EXTRAS.find((e) => e.id === id)
export const nomeItem = (i: Item) => (i.tipo === 'lanche' ? lancheDe(i.produtoId) : extraDe(i.produtoId))?.nome ?? ''

export function precoUnitario(i: Item) {
  if (i.tipo === 'extra') return extraDe(i.produtoId)?.preco ?? 0
  const l = lancheDe(i.produtoId)
  return l ? precoLanche(l, i.quantidades) : 0
}
export const subtotal = (itens: Item[]) => itens.reduce((s, i) => s + precoUnitario(i) * i.qtd, 0)

/** O texto vem do navegador do cliente: pode estar velho ou quebrado. */
export function lerCarrinho(texto: string | null): Item[] {
  let dados: unknown
  try { dados = JSON.parse(texto ?? '[]') } catch { return [] }
  if (!Array.isArray(dados)) return []
  const itens: Item[] = []
  for (const d of dados) {
    if (!d || typeof d !== 'object' || typeof d.uid !== 'string') continue
    if (!Number.isInteger(d.qtd) || d.qtd < 1 || d.qtd > QTD_MAX) continue
    if (d.tipo === 'extra' && extraDe(d.produtoId)) {
      itens.push({ uid: d.uid, tipo: 'extra', produtoId: d.produtoId, qtd: d.qtd })
    } else if (d.tipo === 'lanche' && lancheDe(d.produtoId)) {
      const quantidades: Quantidades = {}
      for (const i of INGREDIENTES) {
        const n = d.quantidades?.[i.id]
        if (Number.isInteger(n) && n > 0) quantidades[i.id] = Math.min(n, i.max)
      }
      itens.push({ uid: d.uid, tipo: 'lanche', produtoId: d.produtoId, quantidades, qtd: d.qtd, obs: typeof d.obs === 'string' ? d.obs.slice(0, 140) : '' })
    }
  }
  return itens
}
