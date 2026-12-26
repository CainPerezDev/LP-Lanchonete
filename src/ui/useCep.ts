import { useRef, useState } from 'react'
import { buscarCep, freteDoCep, type Frete } from '../domain/frete'

/** CEP e endereço compartilhados entre a calculadora da página e o fechamento do pedido. */
export function useCep() {
  const [cep, setCep] = useState('')
  const [rua, setRua] = useState('')
  const [bairro, setBairro] = useState('')
  const [frete, setFrete] = useState<Frete | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState('')
  const vez = useRef(0)

  const buscar = async (texto: string) => {
    if (texto.replace(/\D/g, '').length !== 8) { setErro('O CEP tem 8 números.'); return }
    const minha = ++vez.current
    setBuscando(true); setErro('')
    try {
      const e = await buscarCep(texto)
      if (minha !== vez.current) return
      if (!e) setErro('Esse CEP não existe. Confira os números.')
      else {
        setRua(e.rua); setBairro([e.bairro, e.cidade].filter(Boolean).join(', ')); setFrete(freteDoCep(e))
      }
    } catch {
      if (minha !== vez.current) return
      setFrete({ tipo: 'combinar' })
      setErro('A consulta de CEP está fora do ar. Escreva o endereço e a loja combina o frete com você.')
    } finally { if (minha === vez.current) setBuscando(false) }
  }
  const mudar = (texto: string) => {
    const n = texto.replace(/\D/g, '').slice(0, 8), f = n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n
    if (f === cep) return
    vez.current++
    setCep(f); setFrete(null); setErro(''); setBuscando(false)
    if (n.length === 8) void buscar(f)
  }
  const semCep = () => { vez.current++; setCep(''); setErro(''); setBuscando(false); setFrete({ tipo: 'combinar' }) }
  return { cep, rua, bairro, frete, buscando, erro, mudar, buscar: () => buscar(cep), semCep, setRua, setBairro }
}
export type Cep = ReturnType<typeof useCep>
