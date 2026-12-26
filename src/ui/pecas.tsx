import { useEffect, useRef, type ReactNode } from 'react'
import { LOJA } from '../config/loja'
import { reais } from '../domain/dinheiro'
import type { Cep } from './useCep'

/** Janela nativa: prende o foco e fecha com Esc sem código extra. */
export function Janela({ className, rotulo, onFechar, children }: { className: string; rotulo: string; onFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal(); document.documentElement.classList.add('travado')
    return () => { d.close(); document.documentElement.classList.remove('travado') }
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={rotulo} onCancel={(e) => { e.preventDefault(); onFechar() }}
      onClick={(e) => { if (e.target === ref.current) onFechar() }}>{children}</dialog>
  )
}

export function Contador({ valor, min = 0, max, nome, onMudar }: { valor: number; min?: number; max: number; nome: string; onMudar: (n: number) => void }) {
  return (
    <div className="contador" role="group" aria-label={nome}>
      <button type="button" aria-label={`Tirar ${nome}`} disabled={valor <= min} onClick={() => onMudar(valor - 1)}>−</button>
      <output>{valor}</output>
      <button type="button" aria-label={`Adicionar ${nome}`} disabled={valor >= max} onClick={() => onMudar(valor + 1)}>+</button>
    </div>
  )
}

export function CampoCep({ cep, id }: { cep: Cep; id: string }) {
  return (
    <div className="campo">
      <label htmlFor={id}>CEP</label>
      <input id={id} inputMode="numeric" autoComplete="postal-code" placeholder="79800-000" value={cep.cep}
        aria-describedby={`${id}-r`} onChange={(e) => cep.mudar(e.target.value)} />
      <div id={`${id}-r`} role="status"><ResultadoFrete cep={cep} /></div>
    </div>
  )
}

const km = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
function ResultadoFrete({ cep }: { cep: Cep }) {
  if (cep.buscando) return <p className="dica">Calculando a distância…</p>
  const f = cep.frete
  return (
    <>
      {cep.erro && <p className="erro">{cep.erro}</p>}
      {f?.tipo === 'entrega' && <p className="frete"><strong>{f.centavos ? `Entrega: ${reais(f.centavos)}` : 'Entrega grátis'}</strong> Cerca de {km(f.km)} km da loja.</p>}
      {f?.tipo === 'fora' && <p className="erro">Fica a cerca de {km(f.km)} km e entregamos até {LOJA.frete.maximoKm} km. Você ainda pode retirar na loja.</p>}
      {f?.tipo === 'combinar' && !cep.erro && <p className="dica">Não deu para medir a distância. A loja combina o frete com você no WhatsApp.</p>}
      {f?.tipo === 'combinar' && cep.cep.length === 9 && <button type="button" className="link" onClick={cep.buscar}>Calcular de novo</button>}
    </>
  )
}
