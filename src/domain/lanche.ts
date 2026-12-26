import { INGREDIENTES, type IngredienteId, type Lanche, type Quantidades } from '../config/loja'

export type CamadaTipo = IngredienteId | 'paoBase' | 'paoTopo'
export interface Camada { chave: string; tipo: CamadaTipo }

/** Ordem de baixo para cima. A chave identifica a mesma peça entre uma montagem e outra. */
export function montarCamadas(q: Quantidades): Camada[] {
  const camadas: Camada[] = [{ chave: 'paoBase-0', tipo: 'paoBase' }]
  const por = (tipo: IngredienteId, i: number) => {
    if (i < (q[tipo] ?? 0)) camadas.push({ chave: `${tipo}-${i}`, tipo })
  }
  const todos = (tipo: IngredienteId) => { for (let i = 0; i < (q[tipo] ?? 0); i++) por(tipo, i) }
  todos('molho'); todos('alface'); todos('tomate')
  const pares = Math.max(q.carne ?? 0, q.frango ?? 0, q.queijo ?? 0)
  for (let i = 0; i < pares; i++) { por('carne', i); por('frango', i); por('queijo', i) }
  todos('bacon'); todos('ovo'); todos('cebola'); todos('picles'); todos('palha')
  camadas.push({ chave: 'paoTopo-0', tipo: 'paoTopo' })
  return camadas
}

export const precoLanche = (l: Lanche, q: Quantidades) =>
  INGREDIENTES.reduce((s, i) => s + Math.max(0, (q[i.id] ?? 0) - (l.receita[i.id] ?? 0)) * i.preco, l.preco)

export function diferencas(l: Lanche, q: Quantidades) {
  const sem: string[] = [], mais: string[] = []
  for (const i of INGREDIENTES) {
    const base = l.receita[i.id] ?? 0, atual = q[i.id] ?? 0
    if (atual > base) mais.push(`${atual - base}x ${i.nome}`)
    else if (base > 0 && atual === 0) sem.push(i.nome)
    else if (atual < base) sem.push(`${base - atual}x ${i.nome}`)
  }
  return { sem, mais }
}
