import { afterEach, describe, expect, it, vi } from 'vitest'
import { LANCHES, LOJA } from '../config/loja'
import { diferencas, montarCamadas, precoLanche } from './lanche'
import { buscarCep, calcularFrete, distanciaKm } from './frete'
import { crc16, gerarPix } from './pix'
import { erroTroco, mensagemPedido } from './pedido'
import { lerCarrinho, subtotal, type Item } from './carrinho'
import { lerReais, reais } from './dinheiro'

const chapa = LANCHES[0]
const item: Item = { uid: 'a', tipo: 'lanche', produtoId: 'chapa-dourada', quantidades: { ...chapa.receita }, qtd: 1, obs: '' }

describe('lanche', () => {
  it('cobra o preço base sem mudanças', () => expect(precoLanche(chapa, chapa.receita)).toBe(3699))
  it('soma adicional e não desconta retirada', () => {
    expect(precoLanche(chapa, { ...chapa.receita, bacon: 2 })).toBe(4299)
    expect(precoLanche(chapa, { ...chapa.receita, cebola: 0 })).toBe(3699)
    expect(precoLanche(chapa, { ...chapa.receita, cebola: 0, ovo: 1 })).toBe(3999)
  })
  it('lista o que mudou', () => {
    expect(diferencas(chapa, { ...chapa.receita, cebola: 0, bacon: 2 })).toEqual({ sem: ['Cebola roxa'], mais: ['1x Bacon'] })
  })
  it('empilha entre os pães e intercala carne e queijo', () => {
    const c = montarCamadas({ carne: 2, queijo: 2, molho: 1 }).map((x) => x.chave)
    expect(c).toEqual(['paoBase-0', 'molho-0', 'carne-0', 'queijo-0', 'carne-1', 'queijo-1', 'paoTopo-0'])
  })
  it('mantém a chave das camadas que ficam', () => {
    const antes = montarCamadas({ carne: 1, cebola: 1 }).map((x) => x.chave)
    const depois = montarCamadas({ carne: 1 }).map((x) => x.chave)
    expect(depois.every((k) => antes.includes(k))).toBe(true)
  })
})

describe('frete', () => {
  it.each([[0, 0], [3, 0], [3.01, 250], [4, 250], [5.2, 750], [12, 2250]])('%s km', (km, v) =>
    expect(calcularFrete(km)).toEqual({ tipo: 'entrega', km, centavos: v }))
  it('não entrega acima de 12 km', () => expect(calcularFrete(12.1).tipo).toBe('fora'))
  it('mede distância zero e uma conhecida', () => {
    expect(distanciaKm(LOJA.coordenadas, LOJA.coordenadas)).toBe(0)
    expect(distanciaKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.19, 1)
  })
})

describe('CEP', () => {
  afterEach(() => vi.unstubAllGlobals())
  const resp = (ok: boolean, corpo: unknown) => ({ ok, status: ok ? 200 : 404, json: async () => corpo })
  it('usa coordenadas quando existem', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resp(true, { address: 'Rua A, 1700', district: 'Centro', city: 'Dourados', state: 'MS', lat: '-22.2', lng: '-54.8' })))
    expect(await buscarCep('79800-000')).toMatchObject({ rua: 'Rua A', coordenadas: { lat: -22.2, lng: -54.8 } })
  })
  it('tenta de novo quando o serviço falha uma vez', async () => {
    let n = 0
    vi.stubGlobal('fetch', vi.fn(async () => { if (n++ === 0) throw new Error('rede'); return resp(true, { address: 'Rua A', city: 'Dourados', state: 'MS', lat: '-22.2', lng: '-54.8' }) }))
    expect((await buscarCep('79800000'))?.coordenadas).toEqual({ lat: -22.2, lng: -54.8 })
  })
  it('sem coordenadas, usa o segundo serviço só com endereço', async () => {
    vi.stubGlobal('fetch', vi.fn(async (u: string) => u.includes('viacep')
      ? resp(true, { logradouro: 'Rua B', bairro: 'X', localidade: 'Dourados', uf: 'MS' }) : resp(false, {})))
    const r = await buscarCep('79800000')
    expect(r).toMatchObject({ rua: 'Rua B' })
    expect(r && r.coordenadas).toBeUndefined()
  })
  it('diferencia CEP inexistente de serviço fora do ar', async () => {
    vi.stubGlobal('fetch', vi.fn(async (u: string) => u.includes('viacep') ? resp(true, { erro: 'true' }) : resp(false, {})))
    expect(await buscarCep('79999999')).toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('rede') }))
    await expect(buscarCep('79800000')).rejects.toThrow()
  })
})

describe('Pix', () => {
  it('calcula o CRC padrão', () => expect(crc16('123456789')).toBe('29B1'))
  const p = gerarPix({ chave: 'pix@loja.example', nome: 'Açaí & Cia da Conceição Muito Longa', cidade: 'São João da Boa Vista', centavos: 3699, txid: 'CD-12_34' })
  it('leva o valor exato e um CRC válido', () => {
    expect(p).toContain('540536.99')
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)))
  })
  it('é ASCII e tem tamanhos coerentes', () => {
    expect(p).toMatch(/^[\x20-\x7e]+$/)
    const campos: Record<string, string> = {}
    for (let i = 0; i < p.length;) { const n = Number(p.slice(i + 2, i + 4)); campos[p.slice(i, i + 2)] = p.slice(i + 4, i + 4 + n); i += 4 + n }
    expect(campos['59'].length).toBeLessThanOrEqual(25)
    expect(campos['60'].length).toBeLessThanOrEqual(15)
    expect(campos['62']).toBe('0506CD1234')
    expect(campos['63']).toHaveLength(4)
  })
})

describe('pedido', () => {
  it('recusa troco menor que o total', () => {
    expect(erroTroco(3000, 3699)).toMatch(/36,99/)
    expect(erroTroco(5000, 3699)).toBeNull()
    expect(erroTroco(null, 3699)).toBeNull()
  })
  it('escreve o pedido completo', () => {
    const m = mensagemPedido({
      codigo: 'CD1234', itens: [{ ...item, quantidades: { ...chapa.receita, cebola: 0, ovo: 1 }, obs: 'bem passado' }], nome: 'Ana',
      entrega: { tipo: 'entrega', endereco: 'Rua A, 10, Centro', cep: '79800-000', frete: { tipo: 'entrega', km: 5, centavos: 500 } },
      pagamento: 'dinheiro', trocoPara: 5000,
    })
    for (const t of ['CD1234', 'Chapa Dourada', 'sem Cebola roxa', '1x Ovo frito', 'bem passado', 'Rua A, 10', 'R$ 5,00', 'R$ 44,99', 'troco para R$ 50,00'])
      expect(m.replace(/\u00a0/g, ' ')).toContain(t)
  })
  it('deixa claro quando o frete é a combinar', () => {
    const m = mensagemPedido({ codigo: 'X', itens: [item], nome: 'Ana', pagamento: 'cartao', trocoPara: null,
      entrega: { tipo: 'entrega', endereco: 'Rua A', cep: '', frete: { tipo: 'combinar' } } })
    expect(m).toContain('a combinar')
  })
})

describe('carrinho', () => {
  it('soma itens', () => expect(subtotal([{ ...item, qtd: 2 }, { uid: 'b', tipo: 'extra', produtoId: 'cola', qtd: 1 }])).toBe(8088))
  it('ignora dados corrompidos e produtos que saíram', () => {
    expect(lerCarrinho('{oi')).toEqual([])
    expect(lerCarrinho(null)).toEqual([])
    expect(lerCarrinho('{"a":1}')).toEqual([])
    expect(lerCarrinho(JSON.stringify([null, item, { ...item, produtoId: 'sumiu' }, { ...item, qtd: -3 }]))).toEqual([item])
  })
  it('limita quantidades adulteradas', () => {
    const [r] = lerCarrinho(JSON.stringify([{ ...item, quantidades: { bacon: 99, xyz: 2, ovo: -1 } }]))
    expect(r).toMatchObject({ quantidades: { bacon: 2 } })
  })
})

describe('dinheiro', () => {
  it('formata e lê reais', () => {
    expect(reais(3699).replace(/\u00a0/g, ' ')).toBe('R$ 36,99')
    expect(lerReais('50')).toBe(5000)
    expect(lerReais('R$ 1.050,5')).toBe(105050)
    expect(lerReais('abc')).toBeNull()
  })
})
