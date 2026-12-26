import { LOJA } from '../config/loja'

export interface Ponto { lat: number; lng: number }
export type Frete =
  | { tipo: 'entrega'; km: number; centavos: number }
  | { tipo: 'fora'; km: number }
  | { tipo: 'combinar' }
export interface EnderecoCep { rua: string; bairro: string; cidade: string; uf: string; coordenadas?: Ponto }

export function calcularFrete(km: number): Frete {
  const f = LOJA.frete
  if (km > f.maximoKm) return { tipo: 'fora', km }
  return { tipo: 'entrega', km, centavos: Math.max(0, Math.ceil(km) - f.gratisAteKm) * f.porKmCentavos }
}

export function distanciaKm(a: Ponto, b: Ponto) {
  const r = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Linha reta vezes um fator, porque a rua nunca é reta. Arredonda para 0,1 km. */
export function freteDoCep(e: EnderecoCep): Frete {
  if (!e.coordenadas) return { tipo: 'combinar' }
  return calcularFrete(Math.round(distanciaKm(LOJA.coordenadas, e.coordenadas) * LOJA.frete.fatorRuas * 10) / 10)
}

/** Alguns CEPs trazem o número junto da rua; ele tem campo próprio. */
const semNumero = (rua?: string) => (rua ?? '').replace(/,\s*\d+\s*$/, '')

const pegar = (url: string) => fetch(url, { signal: AbortSignal.timeout(4500) })

/** null = CEP não existe. Lança erro se nenhum serviço respondeu. */
export async function buscarCep(cep: string): Promise<EnderecoCep | null> {
  const n = cep.replace(/\D/g, '')
  // Serviço gratuito que falha de vez em quando: vale tentar duas vezes antes de desistir das coordenadas.
  // A BrasilAPI não serve de reserva: em Dourados ela devolve o centro da cidade para qualquer CEP.
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const r = await pegar(`https://cep.awesomeapi.com.br/json/${n}`)
      if (r.status === 400 || r.status === 404) break
      if (!r.ok) continue
      const d = await r.json()
      const lat = Number(d.lat), lng = Number(d.lng)
      if (d.lat && d.lng && Number.isFinite(lat) && Number.isFinite(lng))
        return { rua: semNumero(d.address), bairro: d.district ?? '', cidade: d.city, uf: d.state, coordenadas: { lat, lng } }
      break
    } catch { /* tenta de novo */ }
  }
  const r = await pegar(`https://viacep.com.br/ws/${n}/json/`)
  if (!r.ok) throw new Error('Consulta de CEP indisponível')
  const d = await r.json()
  if (d.erro) return null
  return { rua: d.logradouro ?? '', bairro: d.bairro ?? '', cidade: d.localidade, uf: d.uf }
}
